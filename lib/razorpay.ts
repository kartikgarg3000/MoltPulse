import Razorpay from 'razorpay';

export type PaidPlan = 'priority' | 'featured';

/** Amounts in paise (INR). Razorpay India Standard Checkout uses INR. */
export const PLAN_AMOUNTS_PAISE: Record<PaidPlan, number> = {
  priority: 100_000, // ₹1,000 (~$10)
  featured: 210_000, // ₹2,100 (~$21)
};

export function getRazorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
  }

  return new Razorpay({ key_id, key_secret });
}
