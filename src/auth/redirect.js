// Where to go after login/register. Only same-site paths are allowed (no open redirects).
export const safeNext = (value, fallback = '/dashboard') =>
  value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : fallback;
