import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '../../lib/navigation.jsx';
import { FaArrowLeft, FaDownload, FaPaperclip, FaPaperPlane, FaLock, FaCheck } from 'react-icons/fa';
import api from '../../api/index.js';
import { errorMessage } from '../../api/errors.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { downloadFile } from '../../lib/download.js';
import { formatINR, formatDate, formatDateTime, fileSize } from '../../lib/format.js';
import { Loader, ErrorState, StatusBadge, Alert, CopyButton } from '../../components/ui.jsx';
import RazorpayDemoModal from '../../components/RazorpayDemoModal.jsx';
import { openRazorpayCheckout } from '../../lib/razorpay.js';

const FLOW = [
  ['pending_payment', 'Order placed'],
  ['delivered', 'Delivered'],
];
const WORKING = ['in_progress', 'quality_check'];
const POLL_MS = 30000;
const MAX_FILE_MB = 25;

export default function OrderDetailPage() {
  const { orderId } = useParams();
  usePageTitle(`Order ${orderId}`);
  const { user, refresh } = useAuth();
  const { data, error, loading, reload, setData } = useApi((opts) => api.orders.get(orderId, opts), [orderId], { keepPrevious: true });
  const order = data?.id === orderId ? data : null;

  // Refresh every 30 s while the writer is working, so new status and files show up.
  const working = order && WORKING.includes(order.status);
  useEffect(() => {
    if (!working) return undefined;
    const timer = setInterval(reload, POLL_MS);
    return () => clearInterval(timer);
  }, [working, reload]);

  const onPaid = (paidOrder) => {
    setData(paidOrder);
    refresh().catch(() => {}); // wallet balance may have changed
  };

  if (!order && loading) return <Loader block label="Loading order…" />;
  if (!order && error) return <ErrorState error={error} onRetry={reload} title="Could not load this order" />;
  if (!order) return null;

  return (
    <>
      <Link to="/dashboard/orders" className="back-link">
        <FaArrowLeft aria-hidden="true" /> All orders
      </Link>
      <div className="dash-head">
        <div>
          <h1 className="order-title">
            Order {order.id} <CopyButton text={order.id} label="Copy ID" className="link-btn" />
          </h1>
          <p className="muted">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {order.status === 'pending_payment' && <PayCard order={order} walletBalance={user.walletBalance} onPaid={onPaid} />}

      <Timeline order={order} />

      <div className="order-grid">
        <div className="dash-card">
          <h2>Details</h2>
          <dl className="summary-list">
            <div>
              <dt>Service</dt>
              <dd>{order.service}</dd>
            </div>
            <div>
              <dt>Subject</dt>
              <dd>{order.subject || 'Not specified'}</dd>
            </div>
            <div>
              <dt>Level</dt>
              <dd>{order.level}</dd>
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
              <dt>Writer</dt>
              <dd>{order.writer ? order.writer.slug ? <Link to={`/writers/${order.writer.slug}`}>{order.writer.name}</Link> : order.writer.name : order.paidAt ? 'Subject expert' : 'Assigned after payment'}</dd>
            </div>
            {order.topic && (
              <div>
                <dt>Topic</dt>
                <dd>{order.topic}</dd>
              </div>
            )}
          </dl>
          {order.instructions && (
            <div className="summary-note">
              <h3>Instructions</h3>
              <p>{order.instructions}</p>
            </div>
          )}
        </div>

        <div className="dash-card">
          <h2>Price</h2>
          <dl className="price-lines">
            <div>
              <dt>
                {order.price.pages} × {formatINR(order.price.perPage)}
              </dt>
              <dd>{formatINR(order.price.subtotal)}</dd>
            </div>
            {order.price.discount > 0 && (
              <div className="saving">
                <dt>Coupon {order.coupon?.code} ({order.price.couponPercent}% off)</dt>
                <dd>− {formatINR(order.price.discount)}</dd>
              </div>
            )}
            {order.price.walletUsed > 0 && (
              <div className="saving">
                <dt>Wallet</dt>
                <dd>− {formatINR(order.price.walletUsed)}</dd>
              </div>
            )}
            <div className="total">
              <dt>{order.paidAt ? 'Paid' : 'To pay'}</dt>
              <dd>{formatINR(order.price.total)}</dd>
            </div>
          </dl>
          {order.paidAt && <p className="muted small">Paid on {formatDateTime(order.paidAt)}</p>}
        </div>
      </div>

      <Files order={order} onChange={setData} />
      <Messages order={order} onChange={setData} />
    </>
  );
}

function PayCard({ order, walletBalance, onPaid }) {
  const [useWallet, setUseWallet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tone, setTone] = useState('error');
  const [demoRazorpay, setDemoRazorpay] = useState(null);
  const walletPart = useWallet ? Math.min(walletBalance, order.price.total) : 0;

  const pay = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await api.payments.checkout(order.id, { useWallet: useWallet && walletBalance > 0 });
      if (res.razorpayCheckout) {
        await openRazorpayCheckout(res.razorpayCheckout, {
          onSuccess: (paidOrder) => onPaid(paidOrder),
          onCancel: () => {
            setTone('info');
            setError('Payment cancelled. Click Pay whenever you are ready.');
          },
          onError: (msg) => {
            setTone('error');
            setError(msg);
          },
        });
        return;
      }
      if (res.demoRazorpay) {
        setDemoRazorpay(res.demoRazorpay);
        return;
      }
      if (res.redirectUrl) {
        window.location.assign(res.redirectUrl);
        return;
      }
      onPaid(res.order);
    } catch (err) {
      // 503: online payment is not set up yet; the team arranges payment instead.
      setTone(err?.status === 503 ? 'info' : 'error');
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pay-card">
      <div>
        <h2>Payment pending</h2>
        <p>Pay now and your writer starts straight away.</p>
        {walletBalance > 0 && (
          <label className="checkbox-line">
            <input type="checkbox" checked={useWallet} onChange={(e) => setUseWallet(e.target.checked)} /> Use my wallet balance ({formatINR(walletBalance)})
          </label>
        )}
        {error && <Alert tone={tone}>{error}</Alert>}
      </div>
      <button type="button" className="btn btn-accent btn-lg" onClick={pay} disabled={busy}>
        <FaLock aria-hidden="true" /> {busy ? 'Processing…' : `Pay ${formatINR(order.price.total - walletPart)}`}
      </button>
      <RazorpayDemoModal
        session={demoRazorpay}
        onSuccess={(paidOrder) => {
          setDemoRazorpay(null);
          onPaid(paidOrder);
        }}
        onCancel={() => {
          setDemoRazorpay(null);
          setTone('info');
          setError('Payment cancelled. Click Pay whenever you are ready.');
        }}
      />
    </div>
  );
}

function Timeline({ order }) {
  const reached = new Map(order.timeline.map((t) => [t.status, t.at]));
  const delivered = ['delivered', 'completed'].includes(order.status);
  const inProgress = WORKING.includes(order.status);
  return (
    <ol className="order-timeline" aria-label="Order progress">
      {FLOW.map(([status, label], i) => {
        const state =
          status === 'pending_payment'
            ? order.status === 'pending_payment'
              ? 'current'
              : order.status === 'cancelled'
                ? ''
                : 'done'
            : delivered
              ? 'done'
              : inProgress
                ? ''
                : '';
        return (
          <li key={status} className={state} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="dot" aria-hidden="true">
              {state === 'done' ? <FaCheck /> : i + 1}
            </span>
            <strong>{label}</strong>
            <small>{reached.has(status) ? formatDateTime(reached.get(status)) : ''}</small>
          </li>
        );
      })}
    </ol>
  );
}

function Files({ order, onChange }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const download = async (file) => {
    setBusy(file.id);
    setError('');
    try {
      const { url, name } = await api.orders.fileUrl(order.id, file.id);
      downloadFile(url, name || file.name);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const upload = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (!picked.length) return;
    const tooBig = picked.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) {
      setError(`${tooBig.name} is larger than ${MAX_FILE_MB} MB.`);
      return;
    }
    setBusy('upload');
    setError('');
    try {
      onChange(await api.orders.uploadFiles(order.id, picked));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const deliverables = order.files.filter((f) => f.kind === 'deliverable');
  const attachments = order.files.filter((f) => f.kind !== 'deliverable');

  const renderList = (list) => (
    <ul className="file-list">
      {list.map((file) => (
        <li key={file.id}>
          <span className="file-name">
            {file.name}
            {file.available === false ? ' (Unavailable — please re-upload)' : ''}
          </span>
          <small>
            {fileSize(file.size)} · {formatDate(file.uploadedAt)}
          </small>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => download(file)} disabled={busy === file.id || file.available === false}>
            <FaDownload aria-hidden="true" /> {busy === file.id ? 'Preparing…' : file.available === false ? 'Unavailable' : 'Download'}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="dash-card">
      <div className="dash-card-head">
        <h2>Files</h2>
        <label className={`btn btn-outline btn-sm file-btn${busy === 'upload' ? ' disabled' : ''}`}>
          <input type="file" multiple onChange={upload} disabled={busy === 'upload'} />
          <FaPaperclip aria-hidden="true" /> {busy === 'upload' ? 'Uploading…' : 'Add files'}
        </label>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {deliverables.length > 0 && (
        <>
          <h3 className="file-group">Finished work</h3>
          {renderList(deliverables)}
        </>
      )}
      <h3 className="file-group">Your files</h3>
      {attachments.length ? renderList(attachments) : <p className="muted">No files yet. Add your brief, rubric or notes for the writer.</p>}
    </div>
  );
}

function Messages({ order, onChange }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const threadRef = useRef(null);
  const names = { you: 'You', support: 'Support team', writer: order.writer?.name || 'Your writer' };

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [order.messages.length]);

  const send = async (e) => {
    e.preventDefault();
    if (busy || !text.trim()) return;
    setBusy(true);
    setError('');
    try {
      onChange(await api.orders.sendMessage(order.id, text.trim()));
      setText('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dash-card">
      <h2>Messages</h2>
      <div className="thread" ref={threadRef} aria-live="polite">
        {order.messages.map((m) => (
          <div key={m.id} className={`bubble ${m.from === 'you' ? 'mine' : 'theirs'}`}>
            <span className="bubble-from">{names[m.from] || m.from}</span>
            <p>{m.text}</p>
            <time dateTime={m.at}>{formatDateTime(m.at)}</time>
          </div>
        ))}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      <form className="message-form" onSubmit={send}>
        <label htmlFor="msg-text" className="sr-only">
          Message
        </label>
        <textarea
          id="msg-text"
          className="form-control"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message to your writer or our support team"
          maxLength={2000}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) send(e);
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={busy || !text.trim()} aria-label="Send message">
          <FaPaperPlane aria-hidden="true" /> <span>Send</span>
        </button>
      </form>
    </div>
  );
}
