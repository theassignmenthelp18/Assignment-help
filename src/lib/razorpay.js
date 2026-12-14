import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';

let scriptPromise = null;

function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser required.'));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay SDK failed to load.')));
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error('Could not load Razorpay Checkout. Check your internet connection.'));
      };
      document.body.appendChild(script);
    });
  }
  return scriptPromise;
}

export async function openRazorpayCheckout(session, { onSuccess, onCancel, onError }) {
  try {
    const Razorpay = await loadRazorpayScript();
    const rzp = new Razorpay({
      key: session.key,
      amount: session.amount,
      currency: session.currency || 'INR',
      name: session.name || 'Assignment Help',
      description: session.description,
      order_id: session.orderId,
      prefill: session.prefill || {},
      theme: { color: '#e65327' },
      modal: {
        ondismiss: () => onCancel?.(),
      },
      handler: async (response) => {
        try {
          const verified = await api.payments.verifyRazorpay(session.localOrderId, response);
          onSuccess?.(verified.order);
        } catch (err) {
          onError?.(errorMessage(err));
        }
      },
    });
    rzp.on('payment.failed', (resp) => {
      onError?.(resp?.error?.description || 'Payment failed. Please try again.');
    });
    rzp.open();
  } catch (err) {
    onError?.(errorMessage(err));
  }
}
