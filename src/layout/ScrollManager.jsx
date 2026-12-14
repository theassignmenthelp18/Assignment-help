import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// New page -> start at the top. Links with #section -> scroll to that section once it renders.
export default function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      return undefined;
    }
    const id = decodeURIComponent(hash.slice(1));
    let tries = 0;
    let timer;
    const find = () => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (tries++ < 30) timer = setTimeout(find, 100);
    };
    timer = setTimeout(find, 0);
    return () => clearTimeout(timer);
  }, [pathname, hash]);

  return null;
}
