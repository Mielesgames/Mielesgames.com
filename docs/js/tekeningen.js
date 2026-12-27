// The parts that a friend drew himself (js/tekenen.js): Avatar.layers() of js/avatar.js asks for them here when it does not have
// one. The server (drawingFor() in server/src/leden.js) only gives a drawing of a friend of /vrienden. For everybody else, and
// without an account, you see the ordinary part. Nothing is kept in this browser, so you cannot wear what somebody else drew.
(() => {
  const local = location.hostname === 'localhost' && new URLSearchParams(location.search).get('server'); // for a test
  const SERVER = (local || 'https://mielesgames.mielesgames.workers.dev').replace(/^ws/, 'http');
  const PATIENCE = 4000; // then the ordinary part
  Avatar.drawings.ask = async (id) => {
    let token = null;
    try { token = localStorage.getItem('mieles-account'); } catch { /* no storage */ }
    if (!token) return null;
    const answer = await fetch(`${SERVER}/api/vriendtekening`, { method: 'POST', signal: AbortSignal.timeout?.(PATIENCE), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ id }) });
    return answer.ok ? (await answer.json()).drawing : null;
  };
  // The server says which parts: {head: id}. Gives back the avatar with them on
  Avatar.drawings.wear = (avatar, worn) => {
    const clean = Avatar.clean(avatar);
    for (const part of Object.keys(Avatar.PARTS)) if (worn?.[part]) clean.parts[part].drawing = worn[part];
    return Avatar.clean(clean);
  };
})();
