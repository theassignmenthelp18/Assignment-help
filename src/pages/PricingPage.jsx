import { useOutletContext } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import { FaCheckCircle } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatINR } from '../lib/format.js';
import { PageHeader, Loader, ErrorState } from '../components/ui.jsx';
import PriceCalculator from '../components/PriceCalculator.jsx';
import Faq from '../components/Faq.jsx';
import { faqs } from '../data/siteData.js';

const FREE_EXTRAS = ['Title page', 'Bibliography & references', 'Formatting (APA, Harvard, MLA…)', 'Unlimited revisions', 'Plagiarism report', '24/7 support'];

export default function PricingPage() {
  usePageTitle('Pricing', 'Transparent per-page prices for assignments, essays and dissertations, with up to 51% off.');
  const { openOffer } = useOutletContext();
  const { data, loading, error, reload } = useApi((o) => api.pricing.table(o), []);

  return (
    <>
      <PageHeader title="Pricing" subtitle="Simple per-page prices (250 words per page). First orders get 25% off with code INSTANT25." crumbs={[{ label: 'Home', to: '/' }, { label: 'Pricing' }]} />
      <section className="section">
        <div className="container">
          <h2 className="block-title">Price per page by academic level and deadline</h2>
          {loading && <Loader block />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && <p className="table-swipe">Swipe the table sideways to see every deadline.</p>}
          {data && (
            <div className="table-wrap">
              <table className="data-table price-table">
                <thead>
                  <tr>
                    <th scope="col">Academic level</th>
                    {data.urgencies.map((u) => (
                      <th key={u} scope="col">
                        {u}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr key={row.level}>
                      <th scope="row">{row.level}</th>
                      {row.prices.map((p, i) => (
                        <td key={data.urgencies[i]}>{formatINR(p)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="table-note">Prices are for standard assignments. Dissertations, theses and urgent deadlines are priced in the calculator.</p>

          <div className="pricing-split">
            <div>
              <h2 className="block-title">Free with every order</h2>
              <ul className="check-list">
                {FREE_EXTRAS.map((x) => (
                  <li key={x}>
                    <FaCheckCircle aria-hidden="true" /> {x}
                  </li>
                ))}
              </ul>
              <Link to="/offers" className="btn btn-outline">
                See all offers
              </Link>
            </div>
            <PriceCalculator onMoreDiscounts={openOffer} variant="request" />
          </div>
        </div>
      </section>
      <Faq items={faqs.filter((f) => /cost|time|deliver/i.test(f.q))} title="Pricing questions" />
    </>
  );
}
