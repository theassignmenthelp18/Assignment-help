// sessionStorage helpers (JSON, never throw: storage can be blocked).
export function readSession(key, fallback = null) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeSession(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked or full: the value lasts until the page is reloaded */
  }
}

export function removeSession(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* storage blocked: nothing was saved */
  }
}

// Upload warning handed from the order page to the confirmation page (separate pages).
export const FILE_WARNING_KEY = 'order-file-warning';
