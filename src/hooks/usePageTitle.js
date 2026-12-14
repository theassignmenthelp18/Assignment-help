import { useEffect } from 'react';
import { IS_SERVER, setServerHead } from '../lib/ssr.js';

export const SITE_NAME = 'Assignment Help';
export const DEFAULT_TITLE = 'Assignment Help India: #1 Subject Experts & Free Quote [Up to 51% OFF]';
export const fullTitle = (title) => (title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE);

// Sets the page's <title> (and optional meta description). On the server the values
// go straight into the page's HTML; in the browser they update the document.
export default function usePageTitle(title, description) {
  if (IS_SERVER) setServerHead(fullTitle(title), description);
  useEffect(() => {
    document.title = fullTitle(title);
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
  }, [title, description]);
}
