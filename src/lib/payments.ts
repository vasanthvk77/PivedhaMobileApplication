import RazorpayCheckout from 'react-native-razorpay';
import { apiGet, apiPost } from './api';
import { colors } from '../theme';

let keyCache: string | null = null;
async function paymentKey() {
  if (!keyCache) {
    const r = await apiGet('/admin/website/getSiteData');
    keyCache = r?.paymentKey || r?.data?.paymentKey || null;
  }
  if (!keyCache) throw new Error('Payments are not available right now. Please try again later.');
  return keyCache;
}

type Purchase = {
  username: string;
  name: string;
  /** what the student pays, in rupees */
  payable: number;
  /** list price, stored on the payment record (same as the website) */
  listPrice: number;
  /** extra fields for create-order */
  order: Record<string, unknown>;
  /** extra fields identifying the item on a paid / failed record */
  paid: Record<string, unknown>;
  failed: Record<string, unknown>;
  contact?: string;
  email?: string;
};

export type PayResult = 'paid' | 'cancelled';

/** Order -> native Razorpay checkout -> signature check on the server. Throws with a message to show the student. */
export async function pay(p: Purchase): Promise<PayResult> {
  const key = await paymentKey();
  const amount = Math.round(p.payable * 100);
  const order = await apiPost('/admin/payment/create-order', { username: p.username, amount, ...p.order });
  if (!order?.orderId) throw new Error(order?.message || order?.error || 'The order could not be created. You have not been charged.');

  let done: any;
  try {
    done = await RazorpayCheckout.open({
      key, amount, currency: 'INR', name: 'PiVedha', description: p.name, order_id: order.orderId,
      prefill: { name: '', email: p.email || '', contact: p.contact || '' }, theme: { color: colors.primary },
    });
  } catch (e: any) {
    if (e?.code === 0 || e?.code === 2) return 'cancelled'; // closed by the student (Android 0, iOS 2)
    apiPost('/admin/payment/save', {
      paymentDtoList: [{ userId: p.username, transactionId: null, paymentStatus: 'FAILED', amount: p.listPrice, razorpayOrderId: order.orderId, ...p.failed }],
    }).catch(() => {});
    throw new Error('The payment did not go through. If money was deducted, contact support before trying again.');
  }

  const check = `Keep this payment ID for support: ${done.razorpay_payment_id}`;
  let saved: any;
  try {
    saved = await apiPost('/admin/payment/save', {
      paymentDtoList: [{
        transactionId: done.razorpay_payment_id, razorpayOrderId: done.razorpay_order_id, razorpaySignature: done.razorpay_signature,
        paymentStatus: 'SUCCESS', amount: p.listPrice, userId: p.username, ...p.paid,
      }],
    });
  } catch {
    throw new Error(`Your payment went through but we could not confirm it. ${check}`);
  }
  if (saved?.verified !== true) throw new Error(`We could not verify this payment. ${check}`);
  return 'paid';
}
