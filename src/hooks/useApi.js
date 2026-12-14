import { useCallback, useEffect, useRef, useState } from 'react';
import { isAbort } from '../api/errors.js';
import { IS_SERVER, peekData, trackServerLoad } from '../lib/ssr.js';

const sameDeps = (a, b) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

// First state: the server-rendered copy of the data when the page has one.
function initialState(loader, enabled) {
  if (!enabled) return { data: null, error: null, loading: false, fromPage: false };
  const hit = peekData(() => loader({}));
  if (hit) return { data: hit.value ?? null, error: hit.error ?? null, loading: false, fromPage: true };
  // Server rendering: load it now, the page is rendered again once the data is in.
  if (IS_SERVER) trackServerLoad(Promise.resolve().then(() => loader({})));
  return { data: null, error: null, loading: true, fromPage: false };
}

/**
 * Loads data from the API: useApi((opts) => api.writers.get(slug, opts), [slug]).
 * Returns { data, error, loading, reload, setData }. Stale requests are cancelled.
 */
export default function useApi(loader, deps = [], { keepPrevious = false, enabled = true } = {}) {
  const [state, setState] = useState(() => initialState(loader, enabled));
  const [nonce, setNonce] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  // Data that came with the page stays valid until the inputs change.
  const pageData = useRef({ valid: state.fromPage, deps });

  useEffect(() => {
    if (!enabled) {
      setState((s) => ({ ...s, loading: false }));
      return undefined;
    }
    const fresh = pageData.current.valid && nonce === 0 && sameDeps(pageData.current.deps, deps);
    if (!fresh) pageData.current.valid = false;
    // The page was rendered on the server moments ago: its copy of the data is current.
    if (fresh) return undefined;

    const controller = new AbortController();
    setState((s) => ({ data: keepPrevious ? s.data : null, error: null, loading: true, fromPage: false }));
    Promise.resolve()
      .then(() => loaderRef.current({ signal: controller.signal }))
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, error: null, loading: false, fromPage: false });
      })
      .catch((error) => {
        if (controller.signal.aborted || isAbort(error)) return;
        setState((s) => ({ data: keepPrevious ? s.data : null, error, loading: false, fromPage: false }));
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce, enabled]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback(
    (update) => setState((s) => ({ ...s, data: typeof update === 'function' ? update(s.data) : update })),
    []
  );
  return { data: state.data, error: state.error, loading: state.loading, reload, setData };
}
