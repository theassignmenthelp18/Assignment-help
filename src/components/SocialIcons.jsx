import { FaInstagram } from 'react-icons/fa';
import { socialLinks } from '../data/siteData.js';

// Each network shows in its official brand colour via .social-<brand> in index.css.
const NETWORKS = [{ brand: 'instagram', label: 'Instagram', icon: FaInstagram }];

/* Row of brand-coloured social icons, used in the top bar (small) and the footer. */
export default function SocialIcons({ small = false, className = '' }) {
  return (
    <div className={`socials${small ? ' socials-sm' : ''}${className ? ` ${className}` : ''}`}>
      {NETWORKS.map(({ brand, label, icon: Icon }) => {
        const url = socialLinks[brand];
        const external = /^https?:\/\//.test(url);
        return (
          <a
            key={brand}
            href={url}
            aria-label={label}
            className={`social-${brand}`}
            target={external ? '_blank' : undefined}
            rel={external ? 'noreferrer' : undefined}
          >
            <Icon aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}
