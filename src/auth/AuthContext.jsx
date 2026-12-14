import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/index.js';
import { hasSessionHint, setSessionHint } from '../api/token.js';
import { Loader } from '../components/ui.jsx';
import { Redirect, goTo } from '../lib/navigation.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Not ready until the browser has checked for a saved session. Pages are rendered on the
  // server without a visitor, so the first browser render must match that.
  const [ready, setReady] = useState(false);

  // Restore the session (an httpOnly cookie the page cannot read). Marked as a transition: React first finishes
  // attaching to the server-rendered page, then shows the signed-in state (no redraw).
  useEffect(() => {
    if (!hasSessionHint()) {
      startTransition(() => setReady(true));
      return;
    }
    api.auth
      .me()
      .then((me) => startTransition(() => setUser(me)))
      .catch(() => setSessionHint(false))
      .finally(() => startTransition(() => setReady(true)));
  }, []);

  const accept = useCallback(({ user: next }) => {
    setSessionHint(true);
    setUser(next);
    return next;
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      login: (data) => api.auth.login(data).then(accept),
      register: (data) => api.auth.register(data).then(accept),
      verifyOtp: (data) => api.auth.verifyOtp(data).then(accept),
      // logout('/') signs out and opens that page. The current page is left as it is until
      // the browser moves on (otherwise account pages would first redirect to the login page).
      logout: async (redirectTo) => {
        try {
          await api.auth.logout();
        } catch {
          /* the session is forgotten locally either way */
        }
        setSessionHint(false);
        if (redirectTo) {
          goTo(redirectTo, { replace: true });
          return;
        }
        setUser(null);
      },
      refresh: () => api.auth.me().then(setUser),
      setUser,
    }),
    [user, ready, accept]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Sends visitors who are not logged in to /login, then back here afterwards.
export function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Loader block label="Checking your session…" />;
  if (!user) {
    return (
      <Redirect to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}>
        <Loader block label="Taking you to the login page…" />
      </Redirect>
    );
  }
  return children;
}
