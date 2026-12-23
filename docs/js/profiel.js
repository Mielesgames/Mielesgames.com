// Talks to the server about your account: js/vriendenlijst.js uses it, and /avatar, so your profile picture for your friends is
// the avatar you have now. Without an account this does nothing.
window.Profiel = (function () {
  const local = location.hostname === 'localhost' && new URLSearchParams(location.search).get('server'); // for a test
  const SERVER = local || 'https://mielesgames.mielesgames.workers.dev';
  const KEY = 'mieles-account';
  let token = null;
  try { token = localStorage.getItem(KEY); } catch { /* no storage: logged in until you leave */ }

  function setToken(value) {
    token = value;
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
  // Sends the avatar of this browser. Gives back the new overview, or null when there is nothing new
  async function sendAvatar(known) {
    if (!token || !Avatar.saved()) return null;
    const avatar = Avatar.load();
    if (known && look(known) === look(avatar)) return null;
    const { skin, parts, moves, odd } = avatar;
    return (await ask('avatar', { avatar: { skin, parts, moves, odd } })).me; // not the name of the avatar
  }

  // In the fitting room: when you have not changed anything for a few seconds
  if (document.querySelector('script[src$="avatar-editor.js"]')) {
    const now = () => (token && Avatar.saved() ? look(Avatar.load()) : '');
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
