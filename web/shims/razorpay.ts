import { loadScript } from './script';

type Result = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
export default {
  async open(options: Record<string, unknown>): Promise<Result> {
    // not loaded = nothing was charged, so this counts as closed by the student (code 0)
    await loadScript('https://checkout.razorpay.com/v1/checkout.js').catch(e => { throw Object.assign(e, { code: 0 }); });
    return new Promise((resolve, reject) => {
      const R = (window as any).Razorpay;
      new R({ ...options, handler: resolve, modal: { ondismiss: () => reject({ code: 0 }) } }).open();
    });
  },
};
