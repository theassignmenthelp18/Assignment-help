import { useState } from 'react';
import { FaPlus, FaMinus } from 'react-icons/fa';
import { faqs } from '../data/siteData.js';
import { SectionHeading } from './common.jsx';

export default function Faq({
  items = faqs,
  title = 'Frequently Asked Questions',
  subtitle = 'Everything you need to know before placing your order.',
}) {
  const [open, setOpen] = useState(0);
  if (!items?.length) return null;
  const half = Math.ceil(items.length / 2);
  const columns = [items.slice(0, half), items.slice(half)];

  return (
    <section className="section faq" id="faq">
      <div className="container">
        <SectionHeading title={title} subtitle={subtitle} />
        <div className="faq-grid">
          {columns.map((col, c) => (
            <div key={c} className="faq-col reveal" style={{ '--d': `${c * 120}ms` }}>
              {col.map((item, i) => {
                const idx = c * half + i;
                const isOpen = open === idx;
                return (
                  <div key={item.q} className={`faq-item${isOpen ? ' open' : ''}`}>
                    <button
                      type="button"
                      className="faq-q"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : idx)}
                    >
                      <span>{item.q}</span>
                      {isOpen ? <FaMinus /> : <FaPlus />}
                    </button>
                    <div className="faq-a">
                      <p>{item.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
