import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaStar, FaRegStar, FaTimes } from 'react-icons/fa';

export function SectionHeading({ title, subtitle, light = false }) {
  return (
    <div className={`section-heading reveal${light ? ' light' : ''}`}>
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

/* Small label pinned inside a photo corner: pos is 'tl' | 'tr' | 'bl' | 'br'. Static, no animation. */
export function PhotoBadge({ icon: Icon, children, pos = 'tl' }) {
  return (
    <span className={`photo-badge ${pos}`}>
      {Icon && <Icon aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Stars({ rating, max = 5 }) {
  return (
    <span className="stars" aria-label={`${rating} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) =>
        i < rating ? <FaStar key={i} /> : <FaRegStar key={i} className="empty" />
      )}
    </span>
  );
}

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,#18b27c,#065c3e)',
  'linear-gradient(135deg,#ff9a45,#dc5f0b)',
  'linear-gradient(135deg,#e0b100,#b07a00)',
  'linear-gradient(135deg,#7cb518,#3f7d0b)',
  'linear-gradient(135deg,#f2711c,#b8430a)',
  'linear-gradient(135deg,#0b8a5f,#0b231a)',
];

export function Avatar({ name, size = 56 }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  // Stable color per name, picked from the site palette (greens, oranges, golds).
  const hash = [...name].reduce((acc, ch) => acc + ch.codePointAt(0), 0);
  const background = AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.36, background }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function Modal({ open, onClose, title, children, width = 520 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    // Pauses the page's background animations while a popup covers them.
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
    };
  }, [open, onClose]);

  if (!open) return null;
  // Rendered at <body> level so it is never clipped by a section's containment.
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth: width }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <FaTimes />
        </button>
        {title && <h3 className="modal-title">{title}</h3>}
        {children}
      </div>
    </div>,
    document.body
  );
}
