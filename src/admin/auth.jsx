// Staff session for the panel. Uses the same secure login as the website, but only
// accounts with staff access (ADMIN_EMAILS or added in Staff) can use the panel.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adminApi } from './api.js';
import { hasSessionHint, setSessionHint } from '../api/token.js';

const StaffContext = createContext(null);

/** Shown to an ADMIN_EMAILS account whose email has not been confirmed yet. */
export const OWNER_PENDING =
  'This email is listed as an owner, but it is not confirmed yet. Use “Forgot password” on the website: the link we email you confirms it. Or run “npm run create-admin” on the server.';

export function StaffProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Like the website: only ask the server when this browser has logged in (no 401 noise otherwise).
    if (!hasSessionHint()) {
      setReady(true);
      return;
    }
    adminApi
      .me()
      .then(setUser)
      .catch((error) => {
        if (error?.status === 401) setSessionHint(false);
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  const login = useCallback(async (email, password) => {
    const { user: next } = await adminApi.login({ email, password });
    setSessionHint(true);
    if (next.role !== 'admin') {
      await adminApi.logout().catch(() => {});
      setSessionHint(false);
      const error = new Error(next.ownerPending ? OWNER_PENDING : 'This account does not have staff access. Ask an owner to add you under Staff.');
      error.status = 403;
      throw error;
    }
    setUser(next);
    return next;
  }, []);

  const logout = useCallback(async () => {
    await adminApi.logout().catch(() => {});
    setSessionHint(false);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, login, logout }), [user, ready, login, logout]);
  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
}

export const useStaff = () => useContext(StaffContext);
