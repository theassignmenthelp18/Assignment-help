import { Link } from '../lib/navigation.jsx';
import { FaTag } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { PageHeader, Loader, ErrorState, CopyButton } from '../components/ui.jsx';

export default function OffersPage() {
  usePageTitle('Offers & Discounts');
  const { data, loading, error, reload } = useApi((o) => api.offers.list(o), []);

  return (
    <>
      <PageHeader title="Offers & Discounts" subtitle="Save on your next order with these coupon codes. One code per order." crumbs={[{ label: 'Home', to: '/' }, { label: 'Offers' }]} />
      <section className="section">
        <div className="container">
          {loading && <Loader block />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && (
            <div className="offer-grid">
              {data.map((o) => (
                <article key={o.code} className="offer-card">
                  <div className="offer-card-top">
                    <FaTag aria-hidden="true" />
                    <strong>{o.percent}% OFF</strong>
                  </div>
                  <h2>{o.title}</h2>
                  <p>{o.description}</p>
                  <div className="offer-code">
                    <code>{o.code}</code>
                    <CopyButton text={o.code} label="Copy code" />
                  </div>
                  <small>{o.terms}</small>
                  <Link to={`/order?code=${o.code}`} className="btn btn-accent btn-block">
                    Use this offer
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
