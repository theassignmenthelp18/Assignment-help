import { useEffect, useState } from 'react';
import { Link } from '../lib/navigation.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { CITATION_STYLES, SOURCE_TYPES, SOURCE_FIELDS, FIELD_LABELS, SAMPLE_SOURCES, REF_LIST_KEY, formatCitation } from '../lib/citations.js';
import { readSession, writeSession } from '../lib/storage.js';
import { PageHeader, Field, CopyButton } from '../components/ui.jsx';
import CitationText from '../components/CitationText.jsx';

const DATE_FIELDS = ['published', 'accessed'];

export default function ReferencingGeneratorPage({ styleId }) {
  const style = CITATION_STYLES.find((s) => s.id === styleId);
  usePageTitle(`${style.name} Referencing Generator`, `Free ${style.full} reference and citation generator.`);
  const [type, setType] = useState('book');
  const [values, setValues] = useState({});
  const [output, setOutput] = useState(null);
  // Saved references live in this browser tab: counted once the page has loaded.
  const [savedCount, setSavedCount] = useState(0);
  useEffect(() => setSavedCount(readSession(REF_LIST_KEY, []).length), []);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const changeType = (next) => {
    setType(next);
    setOutput(null);
  };

  const generate = (e) => {
    e.preventDefault();
    const result = formatCitation(style.id, type, values);
    setOutput(result);
    const list = readSession(REF_LIST_KEY, []);
    const next = [...list, { id: `${Date.now()}`, style: style.id, styleName: style.name, ...result }];
    writeSession(REF_LIST_KEY, next);
    setSavedCount(next.length);
  };

  return (
    <>
      <PageHeader
        title={`${style.name} Referencing Generator`}
        subtitle={`Fill in the source details to get a ${style.full} reference and in-text citation.`}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Referencing', to: '/referencing' }, { label: `${style.name} Generator` }]}
      >
        <div className="chip-links style-switch">
          {CITATION_STYLES.map((s) => (
            <Link key={s.id} to={`/${s.id}-referencing-generator`} className={s.id === style.id ? 'active' : ''}>
              {s.name}
            </Link>
          ))}
        </div>
      </PageHeader>

      <section className="section">
        <div className="container tool-layout">
          <form className="form-card" onSubmit={generate}>
            <div className="segmented" role="tablist" aria-label="Source type">
              {SOURCE_TYPES.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={type === t.id} className={type === t.id ? 'active' : ''} onClick={() => changeType(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="form-grid-2">
              {SOURCE_FIELDS[type].map((key) => (
                <Field key={key} label={FIELD_LABELS[key]} htmlFor={`ref-${key}`}>
                  {key === 'authors' ? (
                    <textarea id={`ref-${key}`} className="form-control" rows={3} value={values[key] || ''} onChange={set(key)} placeholder={SAMPLE_SOURCES[type][key]} />
                  ) : (
                    <input
                      id={`ref-${key}`}
                      type={DATE_FIELDS.includes(key) ? 'date' : 'text'}
                      className="form-control"
                      value={values[key] || ''}
                      onChange={set(key)}
                      placeholder={DATE_FIELDS.includes(key) ? undefined : SAMPLE_SOURCES[type][key]}
                    />
                  )}
                </Field>
              ))}
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-accent">
                Generate reference
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setValues(SAMPLE_SOURCES[type])}>
                Fill example
              </button>
              <button type="button" className="link-btn" onClick={() => setValues({})}>
                Clear
              </button>
            </div>
          </form>

          <aside className="svc-aside">
            <div className="aside-card">
              <h3>Your {style.name} reference</h3>
              {output ? (
                <>
                  <p className="citation">
                    <CitationText parts={output.parts} />
                  </p>
                  <CopyButton text={output.text} label="Copy reference" />
                  <h4>In-text citation</h4>
                  <p className="citation small">
                    <CitationText parts={output.inTextParts} />
                  </p>
                  <CopyButton text={output.inText} label="Copy citation" />
                </>
              ) : (
                <p className="muted">Your formatted reference will appear here.</p>
              )}
              <p>
                <Link to="/referencing-result" className="read-more">
                  View saved references ({savedCount})
                </Link>
              </p>
            </div>
            <div className="aside-card">
              <h3>Learn {style.name}</h3>
              <p>Rules and examples for references and in-text citations.</p>
              <Link to={`/${style.id}-referencing-guide`} className="btn btn-outline btn-block">
                Read the {style.name} guide
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
