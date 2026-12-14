import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import { FaFilePdf, FaDownload, FaLock } from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { downloadFile } from '../lib/download.js';
import { Breadcrumbs, Loader, ErrorState, Alert } from '../components/ui.jsx';

export default function SampleDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data: s, loading, error, reload } = useApi((o) => api.samples.get(slug, o), [slug]);
  const [busy, setBusy] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  usePageTitle(s?.title || 'Free sample');

  const download = async () => {
    setBusy(true);
    setDownloadError('');
    try {
      const { url, name } = await api.samples.download(slug);
      downloadFile(url, name);
    } catch (err) {
      setDownloadError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Free Samples', to: '/free-samples' }, { label: s?.type || 'Sample' }]} />
        {loading && <Loader block />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {s && (
          <div className="content-with-aside">
            <article className="prose">
              <h1 className="detail-title">{s.title}</h1>
              <ul className="meta-pills">
                <li>{s.type}</li>
                <li>{s.subject}</li>
                <li>{s.level}</li>
                <li>{s.style} referencing</li>
                <li>
                  {s.pages} pages · {s.words.toLocaleString('en-GB')} words
                </li>
              </ul>
              <h2>Abstract</h2>
              <p>{s.abstract}</p>
              <h2>Contents</h2>
              <ol>
                {s.toc.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ol>
              <h2>{s.toc[0] === 'Abstract' ? s.toc[1] : s.toc[0]}</h2>
              {s.preview.map((p) => (
                <p key={p.slice(0, 30)}>{p}</p>
              ))}
              <div className="locked-box">
                <FaLock aria-hidden="true" />
                <div>
                  <strong>Download this sample</strong>
                  <p>{user ? 'Get this sample as a PDF, free.' : 'Log in or create a free account to download this sample as a PDF.'}</p>
                </div>
                {user ? (
                  <button type="button" className="btn btn-accent" onClick={download} disabled={busy}>
                    <FaDownload aria-hidden="true" /> {busy ? 'Preparing…' : 'Download'}
                  </button>
                ) : (
                  <Link to={`/login?next=/free-samples/${slug}`} className="btn btn-accent">
                    Log in to download
                  </Link>
                )}
              </div>
              {downloadError && <Alert tone="error">{downloadError}</Alert>}
            </article>
            <aside className="svc-aside">
              <div className="aside-card aside-cta">
                <h3>Need one like this?</h3>
                <p>Get a custom {s.type.toLowerCase()} written from scratch by a {s.subject} expert.</p>
                <Link to={`/order?subject=${encodeURIComponent(s.subject)}`} className="btn btn-accent btn-block">
                  Order Now
                </Link>
              </div>
              {s.related.length > 0 && (
                <div className="aside-card">
                  <h3>Related samples</h3>
                  <ul className="link-list">
                    {s.related.map((r) => (
                      <li key={r.slug}>
                        <FaFilePdf aria-hidden="true" /> <Link to={`/free-samples/${r.slug}`}>{r.title}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
