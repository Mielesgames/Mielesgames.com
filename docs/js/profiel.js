// Talks to the server about your account: js/vriendenlijst.js uses it, and /avatar, so your profile picture for your friends is
// the avatar you have now. Without an account this does nothing.
window.Profiel = (function () {
  const { SERVER, NAMES, role, setRole } = window.Figuren;
  const KEY = 'mieles-account';
  let token = null;
  try { token = localStorage.getItem(KEY); } catch { /* no storage: logged in until you leave */ }

  function setToken(value) {
    token = value;
    if (!value) setRole(null);
    try { if (value) localStorage.setItem(KEY, value); else localStorage.removeItem(KEY); } catch { /* no storage */ }
  }

  async function ask(what, input = {}) {
    let response;
    let body;
    try {
      response = await fetch(`${SERVER}/api/${what}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(input) });
      body = await response.json();
    } catch {
      throw new Error('offline');
    }
    if (!response.ok) throw new Error(body.error);
    return body;
  }

  // What you see of an avatar, to compare two of them
  const look = (avatar) => {
    const { skin, parts } = Avatar.clean(avatar);
    return JSON.stringify([skin, Object.keys(Avatar.PARTS).map((part) => [parts[part].item, parts[part].color])]);
  };
  // The avatar you have now. Are you one of the figures on the homepage, then your avatar with that name goes first: you can
  // dress up as somebody else without everybody seeing it
  function current() {
    const names = (NAMES[role()] || []).map((name) => name.toLowerCase());
    return Avatar.loadAll().list.find((one) => names.includes(one.name.trim().toLowerCase())) || Avatar.load();
  }
  // Sends the avatar of this browser. Gives back the new overview, or null when there is nothing new
  async function sendAvatar(known) {
    if (!token || !Avatar.saved()) return null;
    const avatar = current();
    if (known && look(known) === look(avatar)) return null;
    const { skin, parts, moves, odd } = avatar;
    return (await ask('avatar', { avatar: { skin, parts, moves, odd } })).me; // not the name of the avatar
  }

  // In the fitting room: when you have not changed anything for a few seconds
  if (document.querySelector('script[src$="avatar-editor.js"]')) {
    const now = () => (token && Avatar.saved() ? look(current()) : '');
    let sent;
    let before;
    addEventListener('load', () => { sent = before = now(); });
    setInterval(() => {
      const next = now();
      if (sent !== undefined && next && next === before && next !== sent) {
        sent = next;
        sendAvatar().catch(() => {}); // /vrienden tries again
      }
      before = next;
    }, 3000);
  }

  return { SERVER, ask, setToken, sendAvatar, hasToken: () => Boolean(token) };
})();
