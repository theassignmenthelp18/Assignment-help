import { Link } from '../../lib/navigation.jsx';
import { formatINR, formatDate, formatDateTime } from '../../lib/format.js';
import { StatusBadge } from '../../components/ui.jsx';

export const ACTIVE_STATUSES = ['pending_payment', 'in_progress', 'quality_check'];
export const orderPath = (id) => `/dashboard/orders/${encodeURIComponent(id)}`;

// Orders list shared by the overview and "My orders". Rows become cards on phones.
export default function OrderTable({ orders }) {
  return (
    <div className="table-wrap">
      <table className="data-table order-table">
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Service</th>
            <th scope="col">Deadline</th>
            <th scope="col">Status</th>
            <th scope="col" className="num">
              Total
            </th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const unpaid = o.status === 'pending_payment';
            return (
              <tr key={o.id}>
                <td data-label="Order">
                  <Link to={orderPath(o.id)} className="order-link">
                    {o.id}
                  </Link>
                  <small>{formatDate(o.createdAt)}</small>
                </td>
                <td data-label="Service">
                  {o.service}
                  <small>{o.topic || o.subject}</small>
                </td>
                <td data-label="Deadline">{formatDateTime(o.deadline)}</td>
                <td data-label="Status">
                  <StatusBadge status={o.status} />
                </td>
                <td data-label="Total" className="num">
                  {formatINR(o.price.total)}
                </td>
                <td className="row-action">
                  <Link to={orderPath(o.id)} className={`btn btn-sm ${unpaid ? 'btn-accent' : 'btn-outline'}`}>
                    {unpaid ? 'Pay now' : 'View'}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
