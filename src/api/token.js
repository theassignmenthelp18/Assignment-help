// The login itself is an httpOnly cookie the page cannot read. This flag only remembers
// "this browser has signed in", so visitors who never logged in don't trigger a session check.
const KEY = 'iah-signed-in';

export function hasSessionHint() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true; // storage blocked: ask the server
  }
}

export function setSessionHint(signedIn) {
  try {
    if (signedIn) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}
