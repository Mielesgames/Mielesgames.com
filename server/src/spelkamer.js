// One room in which friends play a game together. The room does the people: coming in with a code, the lobby, bots, somebody
// who drops out and comes back. The rules of the game itself are in spellen/<game>.js, and the server is the referee: it keeps
// the secrets and decides. docs/js/kamer.js is the other side. Nothing in here needs Cloudflare, so it also runs in a test.
//
// The rules of a game are one object:
//
//   export default {
//     min: 2, max: 8,           // players, bots count
//     every: 100,               // milliseconds between two calls of tick
//     start(room) {},           // everybody is there: fill room.state and tell what they need to know
//     message(room, player, data) {},   // what a player did. data can be anything: check everything
//     tick(room, dt) {},        // dt in seconds. Move the bots here too
//     left(room, player) {},    // dropped out: player.isAway is true. The game goes on
//     back(room, player) {},    // is here again: send the whole state to this player
//   };
//
//   room.players    [{id, name, avatar, isBot, isAway}]
//   room.state      yours
//   room.time       seconds since the start
//   room.send(player, data)      only this player. Bots and people who are away get nothing
//   room.all(data, except)       everybody
//   room.end(data)               the game is over. data goes to everybody
//
// Friends of /vrienden who are both logged in (pas) also hear which parts the other one drew himself: {t: 'tekeningen', id, tekeningen}
//
// From a player: {t: 'hoi', key, name, avatar, isNew, pas}  {t: 'start', bots: [{name, avatar}]}  {t: 'spel', d}  {t: 'lobby'}
// To a player:   {t: 'welkom', id}  {t: 'spelers', players, host, phase}  {t: 'start', isBack}  {t: 'spel', d}  {t: 'einde', d}  {t: 'fout', why}
import { cleanAvatar, drawingsOf } from './avatar.js';

const PER_SECOND = 20; // messages
const GRACE = 25; // seconds the room waits when everybody is gone, for somebody who reloads the page
const IDLE = 600; // seconds without a message before a room that is not playing closes
const LONGEST = 900; // seconds, no game takes longer

const cleanName = (name) => (typeof name === 'string' ? name.replace(/[^\p{L}\p{N}\p{M} .,'!?_-]/gu, '').trim().slice(0, 20) : '');

export class Spelkamer {
  players = [];
  state = {};
  phase = 'lobby'; // lobby, spel or einde
  time = 0;
  #rules;
  #number = 0;
  #sockets = new Map(); // socket: { player, second, count }
  #keys = new Map(); // the secret of a browser: player
  #timers = {};
  #heard = Date.now();
  #isClosed = false;
  #onClose;
  #whoIs;
  #members = new Map(); // player: { id, friends, tekeningen }. Not in player: that one goes to everybody

  // whoIs(token): the member and his friends, or null
  constructor(rules, onClose = () => {}, whoIs = null) {
    this.#whoIs = whoIs;
    this.#rules = rules;
    this.#onClose = onClose;
    this.#timers.idle = setInterval(() => {
      if (this.phase !== 'spel' && Date.now() - this.#heard > IDLE * 1000) this.close('idle');
    }, 30000);
  }

  // ---------- for the rules ----------
  send(player, data) {
    this.#to(player, { t: 'spel', d: data });
  }
  all(data, except) {
    for (const player of this.players) if (player !== except) this.send(player, data);
  }
  end(data) {
    if (this.phase !== 'spel') return;
    this.phase = 'einde';
    clearInterval(this.#timers.tick);
    this.#toAll({ t: 'einde', d: data });
    this.#tellPlayers();
  }

  // ---------- the connection: a socket has send(text) and close() ----------
  open(socket) {
    if (this.#isClosed) return this.#refuse(socket, 'dicht');
    this.#sockets.set(socket, { player: null, second: 0, count: 0 });
    return undefined;
  }

  receive(socket, text) {
    const link = this.#sockets.get(socket);
    if (!link) return;
    const second = Math.floor(Date.now() / 1000);
    link.count = link.second === second ? link.count + 1 : 1;
    link.second = second;
    if (typeof text !== 'string' || text.length > (link.player ? 6000 : 2000) || link.count > PER_SECOND) {
      this.gone(socket);
      this.#refuse(socket, 'druk');
      return;
    }
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    this.#heard = Date.now();
    const { player } = link;
    if (!player) {
      if (message.t === 'hoi') this.#enter(socket, link, message);
    } else if (message.t === 'spel' && this.phase === 'spel') {
      if (message.d && typeof message.d === 'object') this.#try(() => this.#rules.message?.(this, player, message.d));
    } else if (message.t === 'start' && this.phase === 'lobby' && player === this.#host()) {
      this.#begin(player, message.bots);
    } else if (message.t === 'lobby' && this.phase === 'einde' && player === this.#host()) {
      this.#toLobby();
    }
  }

  gone(socket) {
    const link = this.#sockets.get(socket);
    this.#sockets.delete(socket);
    const player = link?.player;
    if (!player) return this.#sweep();
    if (this.#socketOf(player)) return undefined;
    player.isAway = true;
    if (this.phase === 'spel') this.#try(() => this.#rules.left?.(this, player));
    else this.players = this.players.filter((one) => one !== player);
    this.#tellPlayers();
    if (!this.#host()) {
      clearTimeout(this.#timers.empty);
      this.#timers.empty = setTimeout(() => { if (!this.#host()) this.close('leeg'); }, GRACE * 1000);
    }
    return undefined;
  }

  close(why) {
    if (this.#isClosed) return;
    this.#isClosed = true;
    for (const timer of Object.values(this.#timers)) clearInterval(timer);
    for (const socket of this.#sockets.keys()) this.#refuse(socket, why);
    this.#sockets.clear();
    this.#onClose();
  }

  // ---------- inside ----------
  #try(action) { // a mistake in the rules of a game ends that game, and not the server
    try {
      action();
    } catch (error) {
      console.error(error);
      this.close('stuk');
    }
  }
  #refuse(socket, why) {
    try {
      socket.send(JSON.stringify({ t: 'fout', why }));
      socket.close();
    } catch {
      // Gone already
    }
  }
  #sweep() { // somebody tried a wrong code: that room does not have to stay
    if (!this.players.length && !this.#sockets.size) this.close('leeg');
  }
  #socketOf(player) {
    for (const [socket, link] of this.#sockets) if (link.player === player) return socket;
    return null;
  }
  #to(player, message) {
    if (player.isBot || player.isAway) return;
    try {
      this.#socketOf(player)?.send(JSON.stringify(message));
    } catch {
      // Just gone
    }
  }
  #toAll(message) {
    for (const player of this.players) this.#to(player, message);
  }
  #host() { // who is here the longest
    return this.players.find((player) => !player.isBot && !player.isAway);
  }
  #tellPlayers() {
    this.#toAll({ t: 'spelers', players: this.players, host: this.#host()?.id, phase: this.phase });
  }

  async #introduce(player, pas, avatar) {
    if (!this.#whoIs || typeof pas !== 'string') return;
    let member;
    try {
      member = await this.#whoIs(pas.slice(0, 100));
    } catch {
      return; // then they see the ordinary parts
    }
    if (!member || !this.players.includes(player)) return;
    this.#members.set(player, { id: member.id, friends: member.friends, tekeningen: drawingsOf(avatar) });
    for (const [other, one] of this.#members) {
      if (other === player || !Object.hasOwn(member.friends, one.id) || !this.players.includes(other)) continue;
      this.#to(player, { t: 'tekeningen', id: other.id, tekeningen: one.tekeningen });
      this.#to(other, { t: 'tekeningen', id: player.id, tekeningen: this.#members.get(player).tekeningen });
    }
  }

  #enter(socket, link, { key, name, avatar, isNew, pas }) {
    if (typeof key !== 'string' || !/^[\w-]{8,60}$/.test(key)) return;
    const known = this.#keys.get(key);
    if (known && this.players.includes(known)) { // the same browser: a reload, or the connection was lost
      const old = this.#socketOf(known);
      if (old) {
        this.#sockets.delete(old);
        this.#refuse(old, 'dubbel');
      }
      link.player = known;
      known.isAway = false;
      this.#to(known, { t: 'welkom', id: known.id });
      this.#tellPlayers();
      if (this.phase === 'spel') {
        this.#to(known, { t: 'start', isBack: true });
        this.#try(() => this.#rules.back?.(this, known));
      }
      this.#introduce(known, pas, avatar);
      return;
    }
    const isEmpty = !this.players.length;
    const why = isNew && !isEmpty ? 'bezet' : !isNew && isEmpty ? 'geen' : this.phase !== 'lobby' ? 'bezig' : this.players.length >= this.#rules.max ? 'vol' : null;
    const clean = cleanAvatar(avatar);
    if (why || !clean) {
      this.#sockets.delete(socket);
      this.#refuse(socket, why || 'avatar');
      this.#sweep();
      return;
    }
    this.#number += 1;
    const player = { id: this.#number, name: cleanName(name), // empty: docs/js/kamer.js makes it 'Speler 2' or 'Player 2'
       avatar: clean, isBot: false, isAway: false };
    this.players.push(player);
    this.#keys.set(key, player);
    link.player = player;
    this.#to(player, { t: 'welkom', id: player.id });
    this.#tellPlayers();
    this.#introduce(player, pas, avatar);
  }

  #begin(player, bots) {
    const extra = (Array.isArray(bots) ? bots : []).slice(0, this.#rules.max - this.players.length)
      .map((bot) => ({ name: cleanName(bot?.name) || 'Bot', avatar: cleanAvatar(bot?.avatar) })).filter((bot) => bot.avatar);
    if (this.players.length + extra.length < this.#rules.min) {
      this.#to(player, { t: 'fout', why: 'weinig' });
      return;
    }
    for (const bot of extra) {
      this.#number += 1;
      this.players.push({ id: this.#number, ...bot, isBot: true, isAway: false });
    }
    this.phase = 'spel';
    this.time = 0;
    this.state = {};
    this.#tellPlayers();
    this.#toAll({ t: 'start', isBack: false });
    this.#try(() => this.#rules.start(this));
    let before = Date.now();
    this.#timers.tick = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(0.5, (now - before) / 1000);
      before = now;
      this.time += dt;
      if (this.phase !== 'spel') return;
      this.#try(() => this.#rules.tick?.(this, dt));
      if (this.time > LONGEST) this.end({});
    }, this.#rules.every || 100);
  }

  #toLobby() {
    this.phase = 'lobby';
    this.players = this.players.filter((player) => !player.isBot && !player.isAway);
    this.#tellPlayers();
  }
}
