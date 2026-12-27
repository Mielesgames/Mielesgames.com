// Accounts and friends: one Durable Object with a small SQLite database. docs/js/vriendenlijst.js talks to it, through
// /api/... in index.js.
//
// Two kinds of accounts, and they can be friends with each other: with Discord (only the id and the name are kept), or with a
// nickname and a secret recovery code. Tokens and recovery codes are only kept as a hash. There is no list of members: you
// find somebody with the friend code, and only friends see your name.
//
// A member can be one of the figures on the homepage (table roles). Only the owner chooses who, only for friends, and the
// friend has to say yes: from then on everybody sees that avatar, never the name. The owner is the member whose friend code is
// in EIGENAAR, a secret at Cloudflare. Knowing that code gives you nothing: it only counts when you are logged in as that member.
import { DurableObject } from 'cloudflare:workers';
import { cleanAvatar, cleanDrawing, cleanWardrobe, drawingsOf, withoutDrawings } from './avatar.js';
import { mergePrizes } from './prijzen.js';
import { cleanGarden } from './tuin.js';
import { cleanPurse, mergePurses } from './miebux.js';

const DAY = 86400000;
const SESSION = 180 * DAY;
const MOST_FRIENDS = 100;
const MOST_GIFTS = 20; // games that wait for one member
const MOST_REPORTS = 500;
const REPORT = 90 * DAY; // then it goes away by itself
const REASONS = 4; // WHY in docs/js/melden.js
const MOST_DRAWINGS = 60; // the same as Avatar.drawings.MAX
const ROLES = ['bart', 'max', 'pejoe', 'tomsom']; // the owner is 'mieles'. See docs/js/figuren.js
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32, without I, O, 0 and 1

const random = (length) => [...crypto.getRandomValues(new Uint8Array(length))].map((byte) => LETTERS[byte % 32]).join('');
const groups = (code) => code.match(/.{4}/g).join('-');
const plain = (code) => (typeof code === 'string' ? code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40) : '');
async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
function cleanName(input) {
  const name = typeof input === 'string' ? input.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
  return /^[\p{L}\p{M}\p{N} _.'-]{2,20}$/u.test(name) && /[\p{L}\p{N}]/u.test(name) ? name : null;
}
const answer = (body, status = 200) => ({ status, body });
const wrong = (error, status = 400) => answer({ error }, status);

export class Leden extends DurableObject {
  seen = new Map(); // member: when. Only in memory, for the green light
  counts = new Map(); // what: how often this hour

  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT NOT NULL, code TEXT NOT NULL UNIQUE, recovery TEXT UNIQUE, discord TEXT UNIQUE, made INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, member TEXT NOT NULL, until INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS sessions_member ON sessions (member);
      CREATE TABLE IF NOT EXISTS friends (asker TEXT NOT NULL, other TEXT NOT NULL, isFriend INTEGER NOT NULL, PRIMARY KEY (asker, other));
      CREATE INDEX IF NOT EXISTS friends_other ON friends (other);
      CREATE TABLE IF NOT EXISTS waiting (code TEXT PRIMARY KEY, data TEXT NOT NULL, until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS roles (role TEXT PRIMARY KEY, member TEXT NOT NULL UNIQUE, isYes INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS wardrobes (member TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS prizes (member TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS gardens (member TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS drawings (member TEXT NOT NULL, id TEXT NOT NULL, changed INTEGER NOT NULL, isGone INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (member, id));
      CREATE TABLE IF NOT EXISTS purses (member TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS gifts (id TEXT PRIMARY KEY, sender TEXT NOT NULL, receiver TEXT NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS gifts_receiver ON gifts (receiver);
      CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, kind TEXT NOT NULL, reporter TEXT, about TEXT NOT NULL, item TEXT NOT NULL, name TEXT NOT NULL, why INTEGER NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, UNIQUE (reporter, about, item));
      CREATE TABLE IF NOT EXISTS evidence (report TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (report, id));
      CREATE TABLE IF NOT EXISTS hidden (member TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS blocked (member TEXT PRIMARY KEY, at INTEGER NOT NULL);
    `);
    // Later than the rest: the profile picture
    if (!this.one("SELECT 1 AS yes FROM pragma_table_info('members') WHERE name = 'avatar'")) this.sql.exec('ALTER TABLE members ADD COLUMN avatar TEXT');
  }

  one(query, ...values) {
    return this.sql.exec(query, ...values).toArray()[0];
  }

  // No more than this per hour
  isTooMuch(what, most) {
    const hour = Math.floor(Date.now() / 3600000);
    if (this.hour !== hour) this.counts.clear();
    this.hour = hour;
    const count = (this.counts.get(what) || 0) + 1;
    this.counts.set(what, count);
    return count > most;
  }

  // ---------- something that waits for a moment: a visitor who is at Discord, or who just came back ----------
  async keep(data, minutes) {
    const code = random(32);
    this.sql.exec('DELETE FROM waiting WHERE until < ?', Date.now());
    this.sql.exec('INSERT INTO waiting VALUES (?, ?, ?)', await hash(code), JSON.stringify(data), Date.now() + minutes * 60000);
    return code;
  }
  async take(code) {
    const row = this.one('DELETE FROM waiting WHERE code = ? RETURNING data, until', await hash(String(code)));
    return row && row.until > Date.now() ? JSON.parse(row.data) : null;
  }
  async discordStart(data, ip) {
    return this.isTooMuch(`discord ${ip}`, 30) ? null : this.keep(data, 15);
  }
  async discordBack(state) {
    return this.take(state);
  }
  async discordDone(user, ticket) {
    let member = this.one('SELECT id FROM members WHERE discord = ?', user.id);
    if (!member) member = this.make(cleanName(user.name) || cleanName(user.name.replace(/[^\p{L}\p{N} _.'-]/gu, '').slice(0, 20)) || 'Speler', { discord: user.id });
    return this.keep({ member: member.id, ticket }, 2);
  }

  // ---------- the figures on the homepage ----------
  figures() {
    const rows = this.sql.exec('SELECT r.role, m.avatar FROM roles r JOIN members m ON m.id = r.member WHERE r.isYes = 1 AND m.avatar IS NOT NULL').toArray();
    return Object.fromEntries(rows.map((row) => [row.role, withoutDrawings(JSON.parse(row.avatar))]));
  }
  isOwner(id) {
    const code = plain(this.env.EIGENAAR);
    return code.length === 8 && this.one('SELECT code FROM members WHERE id = ?', id)?.code === code;
  }
  setRole(role, member, isYes) {
    this.sql.exec('DELETE FROM roles WHERE role = ? OR member = ?', role, member);
    if (role) this.sql.exec('INSERT INTO roles VALUES (?, ?, ?)', role, member, isYes ? 1 : 0);
  }

  // ---------- the street: whose token is this, and who are his friends? ----------
  async withFriends(token) {
    const me = this.one('SELECT m.id, m.name FROM sessions s JOIN members m ON m.id = s.member WHERE s.token = ? AND s.until > ?', await hash(token), Date.now());
    if (!me || this.isBlocked(me.id)) return null; // then he is a player without a name
    const friends = this.sql.exec(`SELECT m.id, m.name FROM friends f JOIN members m ON m.id = CASE WHEN f.asker = ?1 THEN f.other ELSE f.asker END
      WHERE (f.asker = ?1 OR f.other = ?1) AND f.isFriend = 1`, me.id).toArray();
    return { ...me, friends: Object.fromEntries(friends.map((one) => [one.id, one.name])) };
  }

  areFriends(a, b) {
    return Boolean(this.one('SELECT 1 AS yes FROM friends WHERE isFriend = 1 AND ((asker = ?1 AND other = ?2) OR (asker = ?2 AND other = ?1))', a, b));
  }

  // ---------- what somebody drew himself, for his friends: docs/js/tekeningen.js ----------
  // Never for others. Not when he is blocked, or does not want it (table hidden). The name of a drawing stays with him
  drawingFor(id, drawing) {
    for (const { member, data } of this.sql.exec('SELECT member, data FROM drawings WHERE id = ? AND isGone = 0 LIMIT 50', drawing).toArray()) {
      if (member !== id && (!this.areFriends(id, member) || this.isBlocked(member) || this.one('SELECT 1 AS yes FROM hidden WHERE member = ?', member))) continue;
      const { kind, body, png, changed, fingers } = JSON.parse(data);
      return { id: drawing, kind, body, png, changed, fingers };
    }
    return null;
  }
  friendDrawing(id, input) {
    if (this.isTooMuch(`vriendtekening ${id}`, 900)) return wrong('slow', 429);
    const drawing = String(input.id);
    const kept = this.isOwner(id) && this.one('SELECT data FROM evidence WHERE id = ?', drawing); // it was reported
    return answer({ drawing: kept ? JSON.parse(kept.data) : this.drawingFor(id, drawing) });
  }

  // ---------- games you send to a friend: docs/js/spel-post.js ----------
  // A .mggame as text, only for the friend who gets it. There is never code in one, and the site checks everything in it when it opens
  gifts(id) {
    return this.sql.exec('SELECT g.id, g.name, g.at, m.name AS "from" FROM gifts g JOIN members m ON m.id = g.sender WHERE g.receiver = ? ORDER BY g.at DESC', id).toArray();
  }
  sendGift(id, input) {
    const to = String(input.to);
    if (this.isBlocked(id)) return wrong('blocked', 403);
    if (!this.areFriends(id, to)) return wrong('friend', 403);
    if (this.isTooMuch(`stuur ${id}`, 40)) return wrong('slow', 429);
    if (typeof input.data !== 'string' || !/^TUdHT[A-Za-z0-9+/]+={0,2}$/.test(input.data)) return wrong('input'); // it begins with MGGM
    const name = (typeof input.name === 'string' ? input.name : '').replace(/\p{Cc}/gu, ' ').trim().slice(0, 60);
    if (name) this.sql.exec('DELETE FROM gifts WHERE sender = ? AND receiver = ? AND name = ?', id, to, name); // a newer one of the same game
    if (this.one('SELECT COUNT(*) AS n FROM gifts WHERE receiver = ?', to).n >= MOST_GIFTS) return wrong('full');
    this.sql.exec('INSERT INTO gifts VALUES (?, ?, ?, ?, ?, ?)', crypto.randomUUID(), id, to, name, Date.now(), input.data);
    return answer({});
  }

  // ---------- reporting something: docs/js/melden.js ----------
  // Only something you can really see: a game that somebody sent you, or somebody who is your friend or wants to be. Only the
  // owner sees the reports. He does not see who sent one, and the one it is about hears nothing until he is blocked: then he
  // can not send games, ask for friends or be seen by name any more
  isBlocked(id) {
    return Boolean(this.one('SELECT 1 AS yes FROM blocked WHERE member = ?', id));
  }
  report(id, input) {
    const why = Number.isInteger(input.why) && input.why >= 0 && input.why < REASONS ? input.why : null;
    if (why === null) return wrong('input');
    if (this.isTooMuch(`melden ${id}`, 20)) return wrong('slow', 429);
    this.sql.exec('DELETE FROM reports WHERE at < ?', Date.now() - REPORT);
    this.forget();
    if (this.one('SELECT COUNT(*) AS n FROM reports').n >= MOST_REPORTS) return wrong('full');
    const key = crypto.randomUUID();
    const save = (about, item, name, data) => this.sql.exec('INSERT OR REPLACE INTO reports VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', key, input.kind, id, about, item, name, why, Date.now(), data);
    const what = String(input.id);
    if (input.kind === 'game') {
      const gift = this.one('SELECT sender, name, data FROM gifts WHERE id = ? AND receiver = ?', what, id);
      if (!gift) return wrong('what', 404);
      save(gift.sender, what, gift.name, gift.data);
      this.sql.exec('DELETE FROM gifts WHERE id = ?', what);
      return answer({});
    }
    if (input.kind !== 'persoon' || !(this.areFriends(id, what) || this.one('SELECT 1 AS yes FROM friends WHERE asker = ? AND other = ?', what, id))) return wrong('what', 404);
    const { name, avatar } = this.one('SELECT name, avatar FROM members WHERE id = ?', what);
    // How it looks now, also when he changes it afterwards. Somebody who is not a friend yet did not see the drawings
    const look = avatar && JSON.parse(avatar);
    const seen = this.areFriends(id, what) ? Object.values(drawingsOf(look)).map((one) => this.drawingFor(id, one)).filter(Boolean) : [];
    save(what, '', name, look ? JSON.stringify(seen.length ? look : withoutDrawings(look)) : '');
    for (const one of seen) this.sql.exec('INSERT OR REPLACE INTO evidence VALUES (?, ?, ?)', key, one.id, JSON.stringify(one));
    this.forget();
    return answer({});
  }
  forget() { // the drawings of reports that are gone
    this.sql.exec('DELETE FROM evidence WHERE report NOT IN (SELECT id FROM reports)');
  }
  reports() {
    return {
      list: this.sql.exec(`SELECT r.id, r.kind, r.name, r.why, r.at, m.name AS who, CASE WHEN r.kind = 'persoon' THEN r.data ELSE '' END AS avatar
        FROM reports r JOIN members m ON m.id = r.about ORDER BY r.at DESC LIMIT 50`).toArray().map((one) => ({ ...one, avatar: one.avatar ? JSON.parse(one.avatar) : null })),
      blocked: this.sql.exec('SELECT m.id, m.name FROM blocked b JOIN members m ON m.id = b.member ORDER BY b.at DESC').toArray(),
    };
  }
  // The owner decides: nothing wrong, or block the one it is about
  judge(me, { id, block }) {
    const about = this.one('SELECT about FROM reports WHERE id = ?', String(id))?.about;
    if (!about) return;
    if (block === true && about !== me) {
      this.sql.exec('INSERT OR IGNORE INTO blocked VALUES (?, ?)', about, Date.now());
      this.sql.exec('DELETE FROM gifts WHERE sender = ?', about);
      this.sql.exec('DELETE FROM roles WHERE member = ?', about);
    }
    this.sql.exec('DELETE FROM reports WHERE id = ?', String(id));
    this.forget();
  }

  // ---------- members ----------
  make(name, { recovery = null, discord = null }) {
    const member = { id: crypto.randomUUID(), name, code: random(8) };
    this.sql.exec('INSERT INTO members (id, name, code, recovery, discord, made) VALUES (?, ?, ?, ?, ?, ?)', member.id, name, member.code, recovery, discord, Date.now());
    return member;
  }
  async login(member) {
    const token = random(40);
    this.sql.exec('DELETE FROM sessions WHERE until < ?', Date.now());
    this.sql.exec('INSERT INTO sessions VALUES (?, ?, ?)', await hash(token), member, Date.now() + SESSION);
    return token;
  }

  overview(id) {
    const picture = (one) => ({ ...one, avatar: one.avatar ? JSON.parse(one.avatar) : null });
    const { name, code, discord, avatar } = this.one('SELECT name, code, discord, avatar FROM members WHERE id = ?', id);
    const isOwner = this.isOwner(id);
    const roleOf = (member) => {
      const row = this.one('SELECT role, isYes FROM roles WHERE member = ?', member);
      return row ? { role: row.role, isYes: row.isYes === 1 } : null;
    };
    const friends = this.sql.exec(`SELECT m.id, m.name, m.avatar FROM friends f JOIN members m ON m.id = CASE WHEN f.asker = ?1 THEN f.other ELSE f.asker END
      WHERE (f.asker = ?1 OR f.other = ?1) AND f.isFriend = 1 ORDER BY m.name COLLATE NOCASE`, id).toArray();
    return {
      name,
      code: groups(code),
      avatar: picture({ avatar }).avatar,
      isDiscord: Boolean(discord),
      isOwner,
      ...(isOwner && { reports: this.reports() }),
      ...(this.isBlocked(id) && { isBlocked: true }),
      isHidden: Boolean(this.one('SELECT 1 AS yes FROM hidden WHERE member = ?', id)),
      role: roleOf(id) || (isOwner ? { role: 'mieles', isYes: false } : null),
      friends: friends.map((one) => ({ ...picture(one), isOnline: Date.now() - (this.seen.get(one.id) || 0) < 150000, ...(isOwner && { role: roleOf(one.id) }) })),
      asked: this.sql.exec('SELECT m.id, m.name, m.avatar FROM friends f JOIN members m ON m.id = f.asker WHERE f.other = ? AND f.isFriend = 0', id).toArray().map(picture).map((one) => ({ ...one, avatar: one.avatar && withoutDrawings(one.avatar) })),
      // waiting: not the name, you only see that when the other says yes
      gifts: this.gifts(id),
      waiting: this.sql.exec('SELECT m.id, m.code FROM friends f JOIN members m ON m.id = f.other WHERE f.asker = ? AND f.isFriend = 0', id).toArray().map((one) => ({ id: one.id, code: groups(one.code) })),
    };
  }
  // All avatars of a member, so they are the same on every device. Only for the member. Without a list this only reads. With
  // a list it is saved, but only when that device had seen the last version: else it gets that one, and tries again
  wardrobe(id, input) {
    const row = this.one('SELECT data, version FROM wardrobes WHERE member = ?', id);
    const kast = row ? { ...JSON.parse(row.data), version: row.version } : null;
    if (!input.list) return answer({ kast });
    if (this.isTooMuch(`kast ${id}`, 200)) return wrong('slow', 429);
    if ((row?.version || 0) !== input.version) return answer({ kast, isSaved: false });
    const clean = cleanWardrobe(input);
    if (!clean) return wrong('avatar');
    const version = input.version + 1;
    this.sql.exec('INSERT OR REPLACE INTO wardrobes VALUES (?, ?, ?)', id, JSON.stringify(clean), version);
    return answer({ kast: { ...clean, version }, isSaved: true });
  }
  // The achievements of all his devices together. Only for the member
  prizes(id, input) {
    if (this.isTooMuch(`prijzen ${id}`, 300)) return wrong('slow', 429);
    const old = this.one('SELECT data FROM prizes WHERE member = ?', id)?.data;
    const all = mergePrizes(old && JSON.parse(old), input);
    const data = JSON.stringify(all);
    if (data !== old) this.sql.exec('INSERT OR REPLACE INTO prizes VALUES (?, ?)', id, data);
    return answer(all);
  }
  // The garden of Nog Een Wormpje. Works like the wardrobe: only a device that had the last version can save
  garden(id, input) {
    const row = this.one('SELECT data, version FROM gardens WHERE member = ?', id);
    const tuin = row ? { ...JSON.parse(row.data), version: row.version } : null;
    if (!input.tuin) return answer({ tuin });
    if (this.isTooMuch(`tuin ${id}`, 600)) return wrong('slow', 429);
    if ((row?.version || 0) !== input.version) return answer({ tuin, isSaved: false });
    const clean = cleanGarden(input.tuin);
    if (!clean) return wrong('input');
    const version = input.version + 1;
    this.sql.exec('INSERT OR REPLACE INTO gardens VALUES (?, ?, ?)', id, JSON.stringify(clean), version);
    return answer({ version, isSaved: true });
  }
  // The parts he drew himself, only for him. With a drawing: save it, when it is newer. With an id: give that one
  drawing(id, input) {
    if (this.isTooMuch(`tekening ${id}`, 600)) return wrong('slow', 429);
    if (!input.drawing) {
      const row = this.one('SELECT data FROM drawings WHERE member = ? AND id = ?', id, String(input.id));
      return answer({ drawing: row ? JSON.parse(row.data) : null });
    }
    const one = cleanDrawing(input.drawing);
    if (!one) return wrong('input');
    const old = this.one('SELECT changed FROM drawings WHERE member = ? AND id = ?', id, one.id);
    if (old && old.changed >= one.changed) return answer({});
    const count = this.one('SELECT COUNT(*) AS n FROM drawings WHERE member = ? AND isGone = ? AND id != ?', id, one.gone ? 1 : 0, one.id).n;
    if (count >= (one.gone ? 500 : MOST_DRAWINGS)) return wrong('full');
    this.sql.exec('INSERT OR REPLACE INTO drawings VALUES (?, ?, ?, ?, ?)', id, one.id, one.changed, one.gone ? 1 : 0, JSON.stringify(one));
    return answer({});
  }
  // The Miebux of all his devices together. owner says of which account the ones on that device were: those of somebody else
  // are not added to his. A new account gets what was on the device
  async purse(id, input) {
    if (this.isTooMuch(`miebux ${id}`, 900)) return wrong('slow', 429);
    const owner = (await hash(`miebux ${id}`)).slice(0, 16);
    const old = this.one('SELECT data FROM purses WHERE member = ?', id)?.data;
    if (old && input.owner && input.owner !== owner) return answer({ purse: JSON.parse(old), owner, isOther: true });
    const clean = cleanPurse(input.purse);
    const purse = old ? mergePurses(JSON.parse(old), clean) : clean;
    const data = JSON.stringify(purse);
    if (data !== old) this.sql.exec('INSERT OR REPLACE INTO purses VALUES (?, ?)', id, data);
    return answer({ purse, owner });
  }
  count(id) {
    return this.one('SELECT COUNT(*) AS n FROM friends WHERE asker = ?1 OR other = ?1', id).n;
  }

  // Everything the website asks. Always gives back {status, body}
  async handle(what, input, token, ip) {
    if (what === 'nieuw') {
      const name = cleanName(input.name);
      if (!name) return wrong('name');
      if (this.isTooMuch(`nieuw ${ip}`, 5)) return wrong('slow', 429);
      const recovery = random(20);
      const member = this.make(name, { recovery: await hash(recovery) });
      return answer({ token: await this.login(member.id), recovery: groups(recovery), me: this.overview(member.id) });
    }
    if (what === 'herstel') {
      if (this.isTooMuch(`herstel ${ip}`, 10)) return wrong('slow', 429);
      const member = this.one('SELECT id FROM members WHERE recovery = ?', await hash(plain(input.recovery)));
      return member ? answer({ token: await this.login(member.id), me: this.overview(member.id) }) : wrong('recovery', 404);
    }
    if (what === 'discord') { // back from Discord. The ticket is only in the browser that started
      const back = await this.take(input.code);
      if (!back || back.ticket !== await hash(String(input.ticket))) return wrong('discord', 403);
      if (!this.one('SELECT id FROM members WHERE id = ?', back.member)) return wrong('discord', 403);
      return answer({ token: await this.login(back.member), me: this.overview(back.member) });
    }

    const key = await hash(token);
    const session = this.one('SELECT member FROM sessions WHERE token = ? AND until > ?', key, Date.now());
    if (!session) return wrong('login', 401);
    const me = session.member;
    this.seen.set(me, Date.now());

    if (what === 'uit') {
      this.sql.exec('DELETE FROM sessions WHERE token = ?', key);
      this.seen.delete(me);
      return answer({});
    }
    if (what === 'weg') { // the whole account, and nothing stays behind
      if (this.isOwner(me)) this.sql.exec('DELETE FROM roles');
      this.sql.exec('DELETE FROM roles WHERE member = ?', me);
      this.sql.exec('DELETE FROM friends WHERE asker = ?1 OR other = ?1', me);
      this.sql.exec('DELETE FROM wardrobes WHERE member = ?', me);
      this.sql.exec('DELETE FROM prizes WHERE member = ?', me);
      this.sql.exec('DELETE FROM gardens WHERE member = ?', me);
      this.sql.exec('DELETE FROM purses WHERE member = ?', me);
      this.sql.exec('DELETE FROM drawings WHERE member = ?', me);
      this.sql.exec('DELETE FROM gifts WHERE sender = ?1 OR receiver = ?1', me);
      this.sql.exec('DELETE FROM reports WHERE about = ?', me);
      this.forget();
      this.sql.exec('DELETE FROM hidden WHERE member = ?', me);
      this.sql.exec('UPDATE reports SET reporter = NULL WHERE reporter = ?', me);
      this.sql.exec('DELETE FROM blocked WHERE member = ?', me);
      this.sql.exec('DELETE FROM sessions WHERE member = ?', me);
      this.sql.exec('DELETE FROM members WHERE id = ?', me);
      this.seen.delete(me);
      return answer({});
    }
    if (what === 'kast') return this.wardrobe(me, input);
    if (what === 'prijzen') return this.prizes(me, input);
    if (what === 'tuin') return this.garden(me, input);
    if (what === 'miebux') return this.purse(me, input);
    if (what === 'tekening') return this.drawing(me, input);
    if (what === 'vriendtekening') return this.friendDrawing(me, input);
    if (what === 'stuur') return this.sendGift(me, input);
    if (what === 'post') return answer(input.id ? { data: this.one('SELECT data FROM gifts WHERE id = ? AND receiver = ?', String(input.id), me)?.data || null } : { list: this.gifts(me) });
    if (what === 'postweg') {
      this.sql.exec('DELETE FROM gifts WHERE id = ? AND receiver = ?', String(input.id), me);
      return answer({});
    }
    if (what === 'melden') return this.report(me, input);
    if (what === 'melding') return answer({ data: (this.isOwner(me) && this.one("SELECT data FROM reports WHERE kind = 'game' AND id = ?", String(input.id))?.data) || null });
    if (what === 'tekeningen') return answer({ list: this.sql.exec('SELECT id, changed FROM drawings WHERE member = ?', me).toArray() });
    if (what === 'naam') {
      const name = cleanName(input.name);
      if (!name) return wrong('name');
      if (this.isTooMuch(`naam ${me}`, 10)) return wrong('slow', 429);
      this.sql.exec('UPDATE members SET name = ? WHERE id = ?', name, me);
    } else if (what === 'avatar') {
      const avatar = cleanAvatar(input.avatar, true);
      if (!avatar) return wrong('avatar');
      if (this.isTooMuch(`avatar ${me}`, 60)) return wrong('slow', 429);
      this.sql.exec('UPDATE members SET avatar = ? WHERE id = ?', JSON.stringify(avatar), me);
    } else if (what === 'vraag') {
      if (this.isBlocked(me)) return wrong('blocked', 403);
      if (this.isTooMuch(`vraag ${me}`, 20) || this.isTooMuch(`vraag ${ip}`, 40)) return wrong('slow', 429);
      const other = this.one('SELECT id FROM members WHERE code = ?', plain(input.code))?.id;
      if (!other) return wrong('code', 404);
      if (other === me) return wrong('self');
      if (this.one('SELECT 1 AS yes FROM friends WHERE asker = ? AND other = ?', other, me)) {
        this.sql.exec('UPDATE friends SET isFriend = 1 WHERE asker = ? AND other = ?', other, me); // both asked: that is a yes
      } else {
        if (this.count(me) >= MOST_FRIENDS || this.count(other) >= MOST_FRIENDS) return wrong('full');
        this.sql.exec('INSERT OR IGNORE INTO friends VALUES (?, ?, 0)', me, other);
      }
    } else if (what === 'verberg') { // may friends see what I drew myself?
      this.sql.exec(input.yes === true ? 'INSERT OR IGNORE INTO hidden VALUES (?)' : 'DELETE FROM hidden WHERE member = ?', me);
    } else if (what === 'ja') {
      this.sql.exec('UPDATE friends SET isFriend = 1 WHERE asker = ? AND other = ?', String(input.id), me);
    } else if (what === 'nee') { // no, not any more, or never mind
      this.sql.exec('DELETE FROM friends WHERE (asker = ?1 AND other = ?2) OR (asker = ?2 AND other = ?1)', String(input.id), me);
      this.sql.exec('DELETE FROM gifts WHERE (sender = ?1 AND receiver = ?2) OR (sender = ?2 AND receiver = ?1)', String(input.id), me);
      if (this.isOwner(me)) this.sql.exec('DELETE FROM roles WHERE member = ? AND member != ?', String(input.id), me);
      else if (this.isOwner(String(input.id))) this.sql.exec('DELETE FROM roles WHERE member = ?', me);
    } else if (what === 'rol') { // the owner: this friend is Pejoe. Empty: not any more
      const other = String(input.id);
      const role = input.role || '';
      if (!this.isOwner(me) || other === me) return wrong('what', 403);
      if (role && !ROLES.includes(role)) return wrong('what');
      if (!this.areFriends(other, me)) return wrong('what', 403);
      if ((this.one('SELECT role FROM roles WHERE member = ?', other)?.role || '') !== role) this.setRole(role, other, false); // he has to say yes to this one
    } else if (what === 'oordeel' || what === 'deblok') { // the owner, about a report
      if (!this.isOwner(me)) return wrong('what', 403);
      if (what === 'oordeel') this.judge(me, input);
      else this.sql.exec('DELETE FROM blocked WHERE member = ?', String(input.id));
    } else if (what === 'toon') { // may everybody see my avatar on the homepage?
      if (this.isOwner(me)) this.setRole('mieles', me, input.yes === true);
      else this.sql.exec('UPDATE roles SET isYes = ? WHERE member = ?', input.yes === true ? 1 : 0, me);
    } else if (what !== 'ik') {
      return wrong('what', 404);
    }
    return answer({ me: this.overview(me) });
  }
}
