import { NextResponse } from 'next/server';

export async function POST(req) {
  const { amount, bookingId } = await req.json();

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return NextResponse.json({ configured: false });
  }

  const Razorpay = (await import('razorpay')).default;
  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

  try {
    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: bookingId,
    });
    return NextResponse.json({ configured: true, order, keyId });
  } catch (err) {
    return NextResponse.json({ configured: true, error: err.message }, { status: 500 });
  }
}
