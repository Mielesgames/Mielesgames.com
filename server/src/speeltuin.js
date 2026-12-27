// Friends who play the same .mggame at the same moment see each other walk in it: docs/js/spel-samen.js. One Durable Object
// for every game; its name is the checksum of the game, so nobody needs a code. Nothing is kept.
//
// Everybody who plays that game is in here, but they never hear about each other: only friends of /vrienden do, and the
// server decides who that is. The game itself does not come here, everybody has his own.
//
// From a player: {t: 'hoi', pas, avatar}  {t: 'ga', x, y, d, a, m}  {t: 'zin', n}
// To a player:   {t: 'erbij', wie: {id, name, avatar, x, y, d, a, m}}  {t: 'ga', id, ...}  {t: 'zin', id, n}  {t: 'weg', id}  {t: 'fout', why}
//
//   x, y: the cell in the game. d: direction, 1 or -1. a: angle of a car. m: what he does, POSES in docs/js/spel-samen.js
import { DurableObject } from 'cloudflare:workers';

import { cleanAvatar } from './avatar.js';

const ROOM = 300; // everybody who plays this game now
const FRIENDS = 11; // who you see at the same time
const LINES = 8; // LINES in docs/js/samen.js
const POSES = 6;
const PER_SECOND = 20; // messages, a normal player sends at most 8
const BIGGEST = 400; // cells

const number = (value, low, high) => (Number.isFinite(value) ? Math.min(high, Math.max(low, Math.round(value * 100) / 100)) : null);
const open = ({ id, name, avatar, x, y, d, a, m }) => ({ id, name, avatar, x, y, d, a, m });

export class Speeltuin extends DurableObject {
  rates = new Map();

  async fetch() {
    if (this.ctx.getWebSockets().length >= ROOM) return new Response('Full', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    const id = crypto.randomUUID().slice(0, 8);
    this.ctx.acceptWebSocket(server, [id]); // it can sleep while nobody moves
    server.serializeAttachment({ id, member: null });
    return new Response(null, { status: 101, webSocket: client });
  }

  send(socket, message) {
    try {
      socket.send(JSON.stringify(message));
    } catch {
      // Just gone
    }
  }
  toFriends(me, message) {
    for (const id of me.friends) for (const socket of this.ctx.getWebSockets(id)) this.send(socket, message);
  }

  isTooFast(socket) {
    const second = Math.floor(Date.now() / 1000);
    const rate = this.rates.get(socket);
    const count = rate?.second === second ? rate.count + 1 : 1;
    this.rates.set(socket, { second, count });
    return count > PER_SECOND;
  }

  webSocketMessage(socket, data) {
    if (typeof data !== 'string' || data.length > 1500 || this.isTooFast(socket)) return socket.close(1008, 'Too much');
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      return socket.close(1007, 'Not JSON');
    }
    const me = socket.deserializeAttachment();
    if (!me) return undefined;
    if (message?.t === 'hoi' && !me.member && !me.isBusy) return this.enter(socket, me, message);
    if (!me.member) return undefined;
    if (message?.t === 'ga') {
      const [x, y, a] = [number(message.x, -5, BIGGEST), number(message.y, -5, BIGGEST), number(message.a, -7, 7)];
      if (x === null || y === null) return undefined;
      const now = { x, y, d: message.d < 0 ? -1 : 1, a: a || 0, m: Number.isInteger(message.m) && message.m >= 0 && message.m < POSES ? message.m : 0 };
      socket.serializeAttachment({ ...me, ...now });
      this.toFriends(me, { t: 'ga', id: me.id, ...now });
    } else if (message?.t === 'zin' && Number.isInteger(message.n) && message.n >= 0 && message.n < LINES) {
      this.toFriends(me, { t: 'zin', id: me.id, n: message.n });
    }
    return undefined;
  }

  async enter(socket, me, { pas, avatar }) {
    const clean = cleanAvatar(avatar, true); // only friends get it
    socket.serializeAttachment({ ...me, isBusy: true }); // only once
    let member;
    try {
      member = typeof pas === 'string' && clean ? await this.env.LEDEN.get(this.env.LEDEN.idFromName('leden')).withFriends(pas.slice(0, 100)) : null;
    } catch {
      // Then he plays alone
    }
    if (!socket.deserializeAttachment()) return; // gone already
    if (!member) {
      this.send(socket, { t: 'fout', why: 'login' });
      socket.close(1008, 'Log in first');
      return;
    }
    const mine = { id: me.id, member: member.id, name: member.name, avatar: clean, friends: [], x: 0, y: 0, d: 1, a: 0, m: 0 };
    for (const other of this.ctx.getWebSockets()) {
      const one = other === socket ? null : other.deserializeAttachment();
      if (!one?.member || !Object.hasOwn(member.friends, one.member) || one.friends.length >= FRIENDS || mine.friends.length >= FRIENDS) continue;
      mine.friends.push(one.id);
      other.serializeAttachment({ ...one, friends: [...one.friends, mine.id] });
      this.send(socket, { t: 'erbij', wie: open(one) });
      this.send(other, { t: 'erbij', wie: open(mine) });
    }
    socket.serializeAttachment(mine);
  }

  leave(socket) {
    this.rates.delete(socket);
    const me = socket.deserializeAttachment();
    socket.serializeAttachment(null); // only once
    if (!me?.member) return;
    for (const id of me.friends) {
      for (const other of this.ctx.getWebSockets(id)) {
        const one = other.deserializeAttachment();
        if (one?.member) other.serializeAttachment({ ...one, friends: one.friends.filter((friend) => friend !== me.id) });
      }
    }
    this.toFriends(me, { t: 'weg', id: me.id });
  }
  webSocketClose(socket) {
    this.leave(socket);
  }
  webSocketError(socket) {
    this.leave(socket);
  }
}
