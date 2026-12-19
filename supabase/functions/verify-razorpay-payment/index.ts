import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function verifyHmacSha256(secret: string, message: string, expectedSignature: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  const computedHex = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (computedHex.length !== expectedSignature.length) return false;
  let diff = 0;
  for (let i = 0; i < computedHex.length; i++) {
    diff |= computedHex.charCodeAt(i) ^ expectedSignature.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')!;
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')!;

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();

    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return new Response(JSON.stringify({ error: 'Missing payment verification fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. Cryptographic signature verification
    const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
    const isValidSignature = await verifyHmacSha256(razorpayKeySecret, payload, razorpay_signature);
    if (!isValidSignature) {
      return new Response(JSON.stringify({ error: 'Invalid payment signature' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Confirm directly with Razorpay Payments API (never trust client state alone)
    const rzpAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const paymentRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
      headers: { Authorization: `Basic ${rzpAuth}` },
    });
    const paymentData = await paymentRes.json();

    if (!paymentRes.ok || !['captured', 'authorized'].includes(paymentData.status)) {
      return new Response(JSON.stringify({ error: 'Payment not captured on Razorpay' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: order, error: fetchErr } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .eq('razorpay_order_id', razorpay_order_id)
      .single();

    if (fetchErr || !order) {
      return new Response(JSON.stringify({ error: 'Matching order not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (paymentData.amount !== order.total_inr * 100) {
      return new Response(JSON.stringify({ error: 'Payment amount mismatch' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Mark order paid & confirmed
    const { data: updatedOrder, error: updateErr } = await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        order_status: 'payment_confirmed',
        razorpay_payment_id,
        razorpay_signature,
      })
      .eq('id', order.id)
      .select()
      .single();

    if (updateErr) {
      return new Response(JSON.stringify({ error: updateErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Decrement stock & increment coupon usage
    for (const item of order.order_items ?? []) {
      if (item.product_id) {
        const { data: p } = await supabase.from('products').select('stock_quantity').eq('id', item.product_id).single();
        if (p) {
          await supabase
            .from('products')
            .update({ stock_quantity: Math.max(0, p.stock_quantity - item.quantity) })
            .eq('id', item.product_id);
        }
      }
    }

    if (order.coupon_code) {
      const { data: c } = await supabase.from('coupons').select('id, usage_count').eq('code', order.coupon_code).single();
      if (c) {
        await supabase.from('coupons').update({ usage_count: c.usage_count + 1 }).eq('id', c.id);
      }
    }

    // Clear user's persisted cart if logged in
    if (order.user_id) {
      await supabase.from('cart_items').delete().eq('user_id', order.user_id);
    }

    return new Response(
      JSON.stringify({ verified: true, order: updatedOrder }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
