import { NextRequest, NextResponse } from 'next/server';
import { getRazorpayClient, PLAN_AMOUNTS_PAISE, PaidPlan } from '@/lib/razorpay';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { plan, productName, submissionId, email, amount: rawAmount, currency: rawCurrency } = body;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: 'Razorpay credentials are not configured' },
        { status: 401 }
      );
    }

    let amount: number;
    let currency = 'INR';
    let receiptPlan: string = 'custom';

    if (plan === 'priority' || plan === 'featured') {
      amount = PLAN_AMOUNTS_PAISE[plan as PaidPlan];
      receiptPlan = plan;
    } else if (typeof rawAmount === 'number') {
      amount = Math.round(rawAmount);
      currency = typeof rawCurrency === 'string' ? rawCurrency.toUpperCase() : 'INR';
    } else {
      return NextResponse.json(
        { error: 'Provide a valid plan (priority|featured) or amount in paise' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(amount) || amount < 100) {
      return NextResponse.json(
        { error: 'Amount must be at least 100 paise' },
        { status: 400 }
      );
    }

    const razorpay = getRazorpayClient();
    const receipt = `mp_${receiptPlan}_${Date.now()}`.slice(0, 40);

    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt,
      notes: {
        plan: receiptPlan,
        productName: productName || '',
        submissionId: submissionId || '',
        email: email || '',
      },
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || keyId,
    });
  } catch (err: any) {
    console.error('[create-order] Razorpay error:', err);

    const statusCode = err?.statusCode === 401 ? 401 : 500;
    return NextResponse.json(
      {
        error: err?.error?.description || err?.message || 'Failed to create Razorpay order',
      },
      { status: statusCode }
    );
  }
}
