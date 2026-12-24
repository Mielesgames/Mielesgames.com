const text = (value) => (typeof value === 'string' && /^[\w #&'()-]{1,30}$/.test(value) ? value : null);

// Only what an avatar needs, and never the name. The website checks it again (Avatar.clean)
export function cleanAvatar(input) {
  if (!input || typeof input !== 'object') return null;
  const avatar = { skin: text(input.skin), parts: {}, moves: {} };
  for (const part of ['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg']) {
    const item = text(input.parts?.[part]?.item);
    if (!item) return null;
    avatar.parts[part] = { item };
    const color = text(input.parts[part].color);
    if (color) avatar.parts[part].color = color;
  }
  for (const kind of ['idle', 'walk', 'jump', 'fly', 'swim', 'attack', 'win', 'death']) {
    const move = text(input.moves?.[kind]);
    if (move) avatar.moves[kind] = move;
  }
  if (input.odd === true) avatar.odd = true;
  const hat = text(input.hat);
  if (hat) avatar.hat = hat;
  return avatar;
}

// All avatars of one member, with their names: only that member gets them back. As many as Avatar.MAX in docs/js/avatar.js
export function cleanWardrobe({ list, active }) {
  if (!Array.isArray(list) || !list.length || list.length > 12) return null;
  const out = list.map((one) => {
    const avatar = cleanAvatar(one);
    return avatar && { ...avatar, name: typeof one.name === 'string' ? one.name.slice(0, 20) : '' };
  });
  return out.every(Boolean) ? { list: out, active: Number.isInteger(active) && active >= 0 && active < out.length ? active : 0 } : null;
}
