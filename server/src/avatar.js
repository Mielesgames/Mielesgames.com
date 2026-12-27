const text = (value) => (typeof value === 'string' && /^[\w #&'()-]{1,30}$/.test(value) ? value : null);

// Only what an avatar needs, and never the name. The website checks it again (Avatar.clean)
// withDrawings: which drawing is on a part stays too. Only for himself and his friends, for others: withoutDrawings()
export function cleanAvatar(input, withDrawings = false) {
  if (!input || typeof input !== 'object') return null;
  const avatar = { skin: text(input.skin), parts: {}, moves: {} };
  for (const part of ['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg']) {
    const item = text(input.parts?.[part]?.item);
    if (!item) return null;
    avatar.parts[part] = { item };
    const color = text(input.parts[part].color);
    if (color) avatar.parts[part].color = color;
    if (withDrawings && isDrawing(input.parts[part].drawing)) avatar.parts[part].drawing = input.parts[part].drawing;
  }
  for (const kind of ['idle', 'walk', 'jump', 'fly', 'swim', 'attack', 'win', 'death', 'crouch', 'slide']) {
    const move = text(input.moves?.[kind]);
    if (move) avatar.moves[kind] = move;
  }
  if (input.odd === true) avatar.odd = true;
  const hat = text(input.hat);
  if (hat) avatar.hat = hat;
  return avatar;
}

const isDrawing = (id) => typeof id === 'string' && /^[0-9a-f]{16}$/.test(id);
export const withoutDrawings = (avatar) => cleanAvatar(avatar);
// {part: id} of what he drew himself. The picture is not in it: a friend asks for that (drawingFor in leden.js)
export function drawingsOf(avatar) {
  const parts = avatar?.parts && typeof avatar.parts === 'object' ? avatar.parts : {};
  return Object.fromEntries(['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'].filter((part) => isDrawing(parts[part]?.drawing)).map((part) => [part, parts[part].drawing]));
}

// All avatars of one member, with their names: only that member gets them back. As many as Avatar.MAX in docs/js/avatar.js
export function cleanWardrobe({ list, active }) {
  if (!Array.isArray(list) || !list.length || list.length > 12) return null;
  const out = list.map((one) => {
    const avatar = cleanAvatar(one, true);
    const nature = text(one.nature); // what he is like, NATURES in docs/js/avatar.js
    if (avatar && nature) avatar.nature = nature;
    return avatar && { ...avatar, name: typeof one.name === 'string' ? one.name.slice(0, 20) : '' };
  });
  return out.every(Boolean) ? { list: out, active: Number.isInteger(active) && active >= 0 && active < out.length ? active : 0 } : null;
}

// A part that a visitor drew (docs/js/tekenen.js), or {id, changed, gone} when it was thrown away. The same check is in
// docs/js/avatar.js. The picture is only for the member himself and his friends
export function cleanDrawing(input) {
  const { id, kind, body, png, isBought, gone } = input && typeof input === 'object' ? input : {};
  if (typeof id !== 'string' || !/^[0-9a-f]{16}$/.test(id)) return null;
  const changed = Number.isFinite(input.changed) ? Math.min(Math.max(0, Math.floor(input.changed)), Date.now() + 86400000) : 0;
  if (gone) return { id, changed, gone: true };
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 20) : '';
  if (!['head', 'torso', 'arm', 'leg'].includes(kind) || !['normal', 'big', 'small'].includes(body)) return null;
  // The first bytes of every PNG
  if (typeof png !== 'string' || png.length > 100000 || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(png)) return null;
  const { fingers } = input; // on the hand of an arm
  const isCounted = kind === 'arm' && Number.isInteger(fingers) && fingers >= 0 && fingers <= 20;
  return { id, kind, body, png, changed, ...(name && { name }), ...(isCounted && { fingers }), ...(isBought && { isBought: true }) };
}
