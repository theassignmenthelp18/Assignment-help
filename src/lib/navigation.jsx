import { forwardRef, useEffect } from 'react';
import { Link as RouterLink, NavLink as RouterNavLink, useSearchParams } from 'react-router-dom';
import { useHydrated } from './ssr.js';

/*
 * Multi-page navigation: every link loads a new HTML page from the server,
 * exactly like a classic website (no client-side page switching).
 */
export const Link = forwardRef(function Link(props, ref) {
  return <RouterLink ref={ref} reloadDocument {...props} />;
});

export const NavLink = forwardRef(function NavLink(props, ref) {
  return <RouterNavLink ref={ref} reloadDocument {...props} />;
});

/** Opens another page (full page load). */
export function goTo(path, { replace = false } = {}) {
  if (replace) window.location.replace(path);
  else window.location.assign(path);
}

/** Sends the browser to another page as soon as it renders. */
export function Redirect({ to, children = null }) {
  useEffect(() => goTo(to, { replace: true }), [to]);
  return children;
}

/** Renders `children` only in the browser, after the page has hydrated. */
export function ClientOnly({ children, fallback = null }) {
  return useHydrated() ? children : fallback;
}

const NO_PARAMS = new URLSearchParams();
/**
 * Like useSearchParams(), but empty on the server and during hydration, so the
 * server HTML (rendered without a query string) matches the browser's first render.
 * Filters in the URL apply right after, and changing them still updates the URL in place.
 */
export function useClientSearchParams() {
  const [params, setParams] = useSearchParams();
  return [useHydrated() ? params : NO_PARAMS, setParams];
}
