import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '../../lib/navigation.jsx';
import { FaCheckCircle, FaClock } from 'react-icons/fa';
import api from '../../api/index.js';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { formatINR, formatDateTime } from '../../lib/format.js';
import { readSession, removeSession, FILE_WARNING_KEY } from '../../lib/storage.js';
import { Loader, ErrorState, StatusBadge, CopyButton, Alert } from '../../components/ui.jsx';

export default function OrderSuccessPage() {
  usePageTitle('Order confirmed');
  const { orderId } = useParams();
  // Set by the order page when attachments failed to upload (read once).
  const [fileWarning] = useState(() => readSession(FILE_WARNING_KEY, ''));
  useEffect(() => removeSession(FILE_WARNING_KEY), []);
  const { data: order, error, loading, reload } = useApi((opts) => api.orders.get(orderId, opts), [orderId]);

  if (loading) return <Loader block label="Loading your order…" />;
  if (error) {
    return (
      <section className="section">
        <div className="container narrow">
          <ErrorState error={error} onRetry={reload} />
        </div>
      </section>
    );
  }

  const paid = order.status !== 'pending_payment';
  const orderLink = `/dashboard/orders/${encodeURIComponent(order.id)}`;

  return (
    <section className="section success-page">
      <div className="container narrow">
        <div className="success-card">
          {paid ? <FaCheckCircle className="success-icon" aria-hidden="true" /> : <FaClock className="success-icon pending" aria-hidden="true" />}
          <h1>{paid ? 'Thank you! Your order is confirmed' : 'Your order is saved'}</h1>
          <p className="muted">
            {paid
              ? 'We have received your payment and matched your order with a subject expert.'
              : 'The payment has not gone through yet. You can finish it from the order page at any time.'}
          </p>

          <div className="order-id-line">
            <span>Order ID</span>
            <strong>{order.id}</strong>
            <CopyButton text={order.id} />
          </div>

          {fileWarning && <Alert tone="warning">{fileWarning}</Alert>}

          <dl className="summary-list">
            <div>
              <dt>Service</dt>
              <dd>{order.service}</dd>
            </div>
            <div>
              <dt>Subject</dt>
              <dd>{order.subject}</dd>
            </div>
            <div>
              <dt>Length</dt>
              <dd>
                {order.pages} {order.pages === 1 ? 'page' : 'pages'} / {order.words} words
              </dd>
            </div>
            <div>
              <dt>Deadline</dt>
              <dd>{formatDateTime(order.deadline)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={order.status} />
              </dd>
            </div>
            <div>
              <dt>{paid ? 'Amount paid' : 'Amount due'}</dt>
              <dd>
                <strong>{formatINR(order.price.total)}</strong>
              </dd>
            </div>
          </dl>

          {paid && (
            <>
              <h2>What happens next</h2>
              <ol className="next-steps">
                <li>{order.writer ? `${order.writer.name} starts` : 'Your writer starts'} on your order right away.</li>
                <li>Follow progress and message your writer from the order page.</li>
                <li>Download the finished work before {formatDateTime(order.deadline)}.</li>
              </ol>
            </>
          )}

          <div className="card-actions center">
            <Link to={orderLink} className="btn btn-accent">
              {paid ? 'Track this order' : 'Finish payment'}
            </Link>
            <Link to="/order" className="btn btn-outline">
              Place another order
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
