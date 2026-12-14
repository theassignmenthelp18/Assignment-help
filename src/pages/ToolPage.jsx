import { useState } from 'react';
import { Link, goTo } from '../lib/navigation.jsx';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { TOOLS } from '../data/tools.js';
import { wordCount } from '../lib/format.js';
import { writeSession } from '../lib/storage.js';
import { PageHeader, Field, Alert } from '../components/ui.jsx';
import ToolResult from '../components/ToolResult.jsx';

const initialValues = (tool) => Object.fromEntries(tool.fields.map((f) => [f.name, f.type === 'select' ? f.options[0] : '']));

// One page for every academic tool (see src/data/tools.js).
export default function ToolPage({ tool }) {
  usePageTitle(tool.title, tool.intro);
  const [form, setForm] = useState(() => initialValues(tool));
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const needsSubjects = tool.fields.some((f) => f.type === 'subject');
  const { data: settings } = useApi(() => api.meta.config(), []);
  const unavailable = settings?.unavailableTools?.includes(tool.api);
  const subjects = useApi(() => api.pricing.subjects(), [], { enabled: needsSubjects });

  const overLimit = tool.fields.some((f) => f.maxWords && wordCount(form[f.name]) > f.maxWords);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await api.tools.run(tool.api, form);
      if (tool.resultRoute) {
        // Same as the original site: results open on their own page.
        writeSession(`tool-result:${tool.resultRoute}`, { result: res, input: form, tool: tool.slug });
        goTo(tool.resultRoute);
        return;
      }
      setResult(res);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={tool.title} subtitle={tool.intro} crumbs={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: tool.name }]} />
      <section className="section">
        <div className="container tool-layout">
          <div>
            {unavailable ? (
              <div className="form-card">
                <Alert tone="info">
                  The {tool.name.toLowerCase()} is not available yet. Every order includes a free plagiarism report, so you can check your work when you order.
                </Alert>
                <Link to="/order" className="btn btn-accent">
                  Place an order
                </Link>
              </div>
            ) : (
            <form className="form-card tool-form" onSubmit={submit} noValidate>
              {tool.fields.map((f) => {
                const id = `tool-${f.name}`;
                const words = f.maxWords ? wordCount(form[f.name]) : 0;
                const set = (e) => setForm((v) => ({ ...v, [f.name]: e.target.value }));
                return (
                  <Field
                    key={f.name}
                    label={f.label}
                    htmlFor={id}
                    hint={f.maxWords ? `${words} / ${f.maxWords} words` : undefined}
                    error={f.maxWords && words > f.maxWords ? `Please shorten your text to ${f.maxWords} words.` : undefined}
                  >
                    {f.type === 'textarea' && (
                      <textarea id={id} className="form-control" rows={f.rows || 9} value={form[f.name]} onChange={set} placeholder={f.placeholder} />
                    )}
                    {f.type === 'text' && <input id={id} className="form-control" value={form[f.name]} onChange={set} placeholder={f.placeholder} />}
                    {f.type === 'select' && (
                      <select id={id} className="form-control" value={form[f.name]} onChange={set}>
                        {f.options.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    )}
                    {f.type === 'subject' && (
                      <select id={id} className="form-control" value={form[f.name]} onChange={set}>
                        <option value="">Choose a subject</option>
                        {(subjects.data || []).map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    )}
                  </Field>
                );
              })}
              {error && <Alert tone="error">{error}</Alert>}
              <button type="submit" className="btn btn-accent btn-block" disabled={busy || overLimit}>
                {busy ? 'Working…' : tool.submit}
              </button>
            </form>
            )}
            <ToolResult type={tool.result} result={result} />
          </div>

          <aside className="svc-aside">
            <div className="aside-card aside-cta">
              <h3>Want an expert to do it?</h3>
              <p>Get original work written and checked by a qualified writer.</p>
              <Link to="/order" className="btn btn-accent btn-block">
                Order Now
              </Link>
            </div>
            <div className="aside-card">
              <h3>More free tools</h3>
              <ul className="link-list">
                {TOOLS.filter((t) => t.slug !== tool.slug).map((t) => (
                  <li key={t.slug}>
                    <Link to={`/${t.slug}`}>{t.name}</Link>
                  </li>
                ))}
                <li>
                  <Link to="/referencing">Referencing Generator</Link>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
