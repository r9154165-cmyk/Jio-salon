import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export async function POST(req) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = await req.json();
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expected !== razorpay_signature) {
    return NextResponse.json({ verified: false }, { status: 400 });
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  await supabaseAdmin
    .from('bookings')
    .update({
      payment_status: 'paid',
      razorpay_payment_id,
      razorpay_order_id,
    })
    .eq('id', bookingId);

  return NextResponse.json({ verified: true });
}
