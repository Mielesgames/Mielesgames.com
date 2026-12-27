// A room of spelkamer.js on Cloudflare: one Durable Object for every game and code. It is only in the memory: when everybody
// is gone, nothing is left
import { DurableObject } from 'cloudflare:workers';

import { SPELLEN } from './spellen/index.js';
import { Spelkamer } from './spelkamer.js';

export class Kamer extends DurableObject {
  room = null;

  async fetch(request) {
    const [, , game] = new URL(request.url).pathname.split('/');
    this.room ||= new Spelkamer(SPELLEN[game], () => { this.room = null; }, (token) => this.env.LEDEN.get(this.env.LEDEN.idFromName('leden')).withFriends(token));
    const { room } = this;
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    server.addEventListener('message', ({ data }) => room.receive(server, data));
    for (const end of ['close', 'error']) server.addEventListener(end, () => room.gone(server));
    room.open(server);
    return new Response(null, { status: 101, webSocket: client });
  }
}
