// The server of mielesgames.nl: walking down the street of the homepage together. docs/js/samen.js talks to it.
//
// Everybody who is player 1 at the moment is in a Straat (a Durable Object), 12 at a time. A Straat keeps nothing: no
// names, no addresses. There is no chat either, only the number of one of the lines in docs/js/samen.js.
// Somebody who is logged in can send his token (pas). Then his friends, and only they, get his name: {t: 'naam', id, naam, tekeningen}
// tekeningen: which parts he drew himself, {part: id}. Friends ask /api/vriendtekening for the picture
//
// From a visitor:  {t: 'hoi', avatar, pas}  {t: 'ga', p, h, d, w, b}  {t: 'zin', n}
// From the server: {t: 'welkom', id, wie: [...]}  {t: 'erbij', wie}  {t: 'ga', id, p, h, d, w, b}  {t: 'zin', id, n}  {t: 'weg', id}  {t: 'naam', id, naam}
//
//   p: place, from -1 (left end of the world) to 2 (right end), 0 to 1 is the homepage itself
//   h: how high above the street, in avatar units. d: direction, 1 or -1. w: walking, 1 or 0. b: 0 stands, 1 ducks, 2 slides
import { DurableObject } from 'cloudflare:workers';

import { cleanAvatar, drawingsOf } from './avatar.js';
import { SPELLEN } from './spellen/index.js';

export { Kamer } from './kamer.js';
export { Leden } from './leden.js';
export { Speeltuin } from './speeltuin.js';

const SITES = ['https://mielesgames.nl', 'https://www.mielesgames.nl', 'http://localhost:8765', 'http://localhost:8766'];
const DISCORD = '1585354374543048797'; // the Client ID, public. The secret is at Cloudflare: DISCORD_SECRET
const STREETS = 8;
const ROOM = 12;
const LINES = 8;
const PER_SECOND = 20; // messages, a normal visitor sends at most 8

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return api(request, env, url);
    if (url.pathname === '/figuren') { // for everybody: only avatars of friends who said yes
      const figuren = await members(env).figures();
      return Response.json({ figuren }, { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=300' } });
    }
    if (url.pathname === '/discord/start') return discordStart(request, env, url);
    if (url.pathname === '/discord/terug') return discordBack(env, url);
    const [, isGame, game, code] = url.pathname.match(/^\/(spel)\/([a-z]{1,30})\/([A-Z0-9]{5})$/) || [];
    if (isGame && Object.hasOwn(SPELLEN, game)) { // a room of a multiplayer game: spelkamer.js
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket, please', { status: 426 });
      if (!SITES.includes(request.headers.get('Origin'))) return new Response('Not from this website', { status: 403 });
      return env.KAMER.get(env.KAMER.idFromName(`${game} ${code}`)).fetch(request);
    }
    const [, checksum] = url.pathname.match(/^\/samen\/([0-9a-f]{32})$/) || [];
    if (checksum) { // friends in the same .mggame: speeltuin.js
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket, please', { status: 426 });
      if (!SITES.includes(request.headers.get('Origin'))) return new Response('Not from this website', { status: 403 });
      return env.SPEELTUIN.get(env.SPEELTUIN.idFromName(checksum)).fetch(request);
    }
    if (url.pathname !== '/straat') return new Response('mielesgames: de server doet het. 🐔\n');
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket, please', { status: 426 });
    if (!SITES.includes(request.headers.get('Origin'))) return new Response('Not from this website', { status: 403 });
    // The first street with room, so people find each other
    for (let i = 1; i <= STREETS; i++) {
      const answer = await env.STRAAT.get(env.STRAAT.idFromName(`straat-${i}`)).fetch(request);
      if (answer.status !== 503) return answer;
    }
    return new Response('Full', { status: 503 });
  },
};

// ---------- accounts: leden.js ----------
const members = (env) => env.LEDEN.get(env.LEDEN.idFromName('leden'));
const address = (request) => request.headers.get('CF-Connecting-IP') || 'local'; // only counted for an hour, never kept

async function api(request, env, url) {
  const origin = request.headers.get('Origin');
  if (!SITES.includes(origin)) return new Response('Not from this website', { status: 403 });
  const headers = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store' };
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return new Response('POST, please', { status: 405, headers });
  let input;
  try {
    const data = await request.text();
    input = data.length < ({ '/api/kast': 12000, '/api/prijzen': 12000, '/api/tuin': 12000, '/api/miebux': 60000, '/api/tekening': 110000, '/api/stuur': 300000 }[url.pathname] || 2000) ? JSON.parse(data || '{}') : null;
  } catch {
    // Not JSON
  }
  if (!input || typeof input !== 'object') return Response.json({ error: 'input' }, { status: 400, headers });
  const token = (request.headers.get('Authorization') || '').replace('Bearer ', '').slice(0, 100);
  const { status, body } = await members(env).handle(url.pathname.slice(5), input, token, address(request));
  return Response.json(body, { status, headers });
}

// To Discord and back. We only ask who you are: no e-mail address, no servers
const go = (to) => new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });

async function discordStart(request, env, url) {
  const site = url.searchParams.get('site');
  const ticket = url.searchParams.get('ticket'); // the hash of a secret that stays in the browser of the visitor
  if (!SITES.includes(site) || !/^[0-9a-f]{64}$/.test(ticket)) return new Response('Not from this website', { status: 400 });
  const state = env.DISCORD_SECRET && await members(env).discordStart({ site, ticket }, address(request));
  if (!state) return go(`${site}/vrienden#fout=discord`);
  const query = new URLSearchParams({ client_id: DISCORD, response_type: 'code', scope: 'identify', state, redirect_uri: `${url.origin}/discord/terug` });
  return go(`https://discord.com/oauth2/authorize?${query}`);
}

async function discordBack(env, url) {
  const start = await members(env).discordBack(url.searchParams.get('state'));
  if (!start) return new Response('Dit duurde te lang. Probeer het opnieuw op mielesgames.nl/vrienden\nThis took too long. Try again on mielesgames.nl/vrienden\n', { status: 400 });
  const code = url.searchParams.get('code');
  const discord = env.DISCORD_API || 'https://discord.com'; // another address only in a test
  try {
    if (!code) throw new Error('The visitor said no');
    const token = await fetch(`${discord}/api/v10/oauth2/token`, {
      method: 'POST',
      body: new URLSearchParams({ client_id: DISCORD, client_secret: env.DISCORD_SECRET, grant_type: 'authorization_code', code, redirect_uri: `${url.origin}/discord/terug` }),
    });
    if (!token.ok) throw new Error(`Discord: ${token.status}`);
    const { access_token: access } = await token.json();
    const answer = await fetch(`${discord}/api/v10/users/@me`, { headers: { Authorization: `Bearer ${access}` } });
    if (!answer.ok) throw new Error(`Discord: ${answer.status}`);
    const user = await answer.json();
    const done = await members(env).discordDone({ id: String(user.id), name: String(user.global_name || user.username || '') }, start.ticket);
    return go(`${start.site}/vrienden#code=${done}`);
  } catch (error) {
    console.log(error.message);
    return go(`${start.site}/vrienden#fout=discord`);
  }
}

// ---------- the street ----------
const number = (value, low, high) => (Number.isFinite(value) ? Math.min(high, Math.max(low, Math.round(value * 1000) / 1000)) : null);

// What everybody may know about somebody on the street: not which member it is
const open = ({ id, avatar, p, h, d, w, b }) => ({ id, avatar, p, h, d, w, b });

export class Straat extends DurableObject {
  rates = new Map();

  async fetch() {
    if (this.ctx.getWebSockets().length >= ROOM) return new Response('Full', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server); // it can sleep while nobody moves
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), avatar: null, p: 0.5, h: 0, d: 1, w: 0, b: 0 });
    return new Response(null, { status: 101, webSocket: client });
  }

  tell(message, except) {
    const data = JSON.stringify(message);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === except || !socket.deserializeAttachment()?.avatar) continue;
      try {
        socket.send(data);
      } catch {
        // Just gone
      }
    }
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
    if (!me) return;
    if (message?.t === 'hoi' && !me.avatar) {
      me.avatar = cleanAvatar(message.avatar);
      if (!me.avatar) return socket.close(1008, 'No avatar');
      me.tekeningen = drawingsOf(message.avatar);
      const others = this.ctx.getWebSockets().filter((one) => one !== socket).map((one) => one.deserializeAttachment()).filter((one) => one?.avatar);
      socket.serializeAttachment(me);
      socket.send(JSON.stringify({ t: 'welkom', id: me.id, wie: others.map(open) }));
      this.tell({ t: 'erbij', wie: open(me) }, socket);
      if (typeof message.pas === 'string') return this.introduce(socket, message.pas.slice(0, 100));
    } else if (message?.t === 'ga' && me.avatar) {
      const [p, h] = [number(message.p, -1, 2), number(message.h, 0, 400)];
      if (p === null || h === null) return;
      Object.assign(me, { p, h, d: message.d < 0 ? -1 : 1, w: message.w ? 1 : 0, b: [1, 2].includes(message.b) ? message.b : 0 });
      socket.serializeAttachment(me);
      this.tell({ t: 'ga', id: me.id, p, h, d: me.d, w: me.w, b: me.b }, socket);
    } else if (message?.t === 'zin' && me.avatar && Number.isInteger(message.n) && message.n >= 0 && message.n < LINES) {
      this.tell({ t: 'zin', id: me.id, n: message.n }, socket);
    }
  }

  // Friends see each other's name. Both of them said yes to that on /vrienden
  async introduce(socket, token) {
    let member;
    try {
      member = await members(this.env).withFriends(token);
    } catch {
      return; // then he stays a player with a number
    }
    const me = socket.deserializeAttachment();
    if (!member || !me) return; // not logged in, or gone already
    socket.serializeAttachment({ ...me, member: member.id });
    for (const other of this.ctx.getWebSockets()) {
      const one = other === socket ? null : other.deserializeAttachment();
      if (!one?.member || !Object.hasOwn(member.friends, one.member)) continue;
      try {
        socket.send(JSON.stringify({ t: 'naam', id: one.id, naam: member.friends[one.member], tekeningen: one.tekeningen }));
        other.send(JSON.stringify({ t: 'naam', id: me.id, naam: member.name, tekeningen: me.tekeningen }));
      } catch {
        // Just gone
      }
    }
  }

  leave(socket) {
    this.rates.delete(socket);
    const me = socket.deserializeAttachment();
    if (!me?.avatar) return;
    socket.serializeAttachment(null); // only once
    this.tell({ t: 'weg', id: me.id }, socket);
  }
  webSocketClose(socket) {
    this.leave(socket);
  }
  webSocketError(socket) {
    this.leave(socket);
  }
}
