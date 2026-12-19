import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OrderItemInput {
  product_id: string;
  quantity: number;
  selected_color?: string;
  selected_size?: string;
  personalization_text?: string;
  custom_instructions?: string;
  reference_image_url?: string;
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

    if (!razorpayKeyId || !razorpayKeySecret) {
      return new Response(JSON.stringify({ error: 'Razorpay credentials not configured on server' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      const { data: userData } = await supabase.auth.getUser(token);
      userId = userData?.user?.id ?? null;
    }

    const body = await req.json();
    const {
      items,
      customer_name,
      customer_email,
      customer_phone,
      shipping_address,
      coupon_code,
      notes,
    } = body as {
      items: OrderItemInput[];
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      shipping_address: Record<string, string>;
      coupon_code?: string;
      notes?: string;
    };

    if (!items || items.length === 0) {
      return new Response(JSON.stringify({ error: 'Cart is empty' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch authoritative product prices from database — never trust client prices
    const productIds = [...new Set(items.map((i) => i.product_id))];
    const { data: dbProducts, error: prodErr } = await supabase
      .from('products')
      .select('id, name, price_inr, stock_quantity, is_active, delivery_days_max, product_images(image_url, is_primary)')
      .in('id', productIds);

    if (prodErr || !dbProducts || dbProducts.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid products in cart' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    let subtotal = 0;
    let maxDeliveryDays = 7;

    const verifiedItems = items.map((item) => {
      const prod = productMap.get(item.product_id);
      if (!prod || !prod.is_active) {
        throw new Error(`Product ${item.product_id} is unavailable`);
      }
      if (item.quantity <= 0 || item.quantity > prod.stock_quantity) {
        throw new Error(`Insufficient stock for ${prod.name}`);
      }
      subtotal += prod.price_inr * item.quantity;
      if (prod.delivery_days_max > maxDeliveryDays) maxDeliveryDays = prod.delivery_days_max;

      const primaryImg =
        prod.product_images?.find((img: { is_primary: boolean }) => img.is_primary)?.image_url ??
        prod.product_images?.[0]?.image_url ??
        '';

      return {
        product_id: prod.id,
        product_name: prod.name,
        product_image: primaryImg,
        quantity: item.quantity,
        unit_price_inr: prod.price_inr,
        selected_color: item.selected_color ?? null,
        selected_size: item.selected_size ?? null,
        personalization_text: item.personalization_text ?? null,
        custom_instructions: item.custom_instructions ?? null,
        reference_image_url: item.reference_image_url ?? null,
      };
    });

    // Server-side shipping calculation
    const { data: settings } = await supabase.from('store_settings').select('*').eq('id', 1).single();
    const freeThreshold = settings?.free_shipping_threshold_inr ?? 1499;
    const baseShipping = settings?.shipping_charge_inr ?? 99;
    const shipping = subtotal >= freeThreshold ? 0 : baseShipping;

    // Server-side coupon validation
    let discount = 0;
    let appliedCoupon: string | null = null;
    if (coupon_code?.trim()) {
      const { data: coupon } = await supabase
        .from('coupons')
        .select('*')
        .ilike('code', coupon_code.trim())
        .eq('is_active', true)
        .single();

      if (coupon && subtotal >= coupon.min_order_inr) {
        const notExpired = !coupon.expires_at || new Date(coupon.expires_at) > new Date();
        const withinLimit = !coupon.usage_limit || coupon.usage_count < coupon.usage_limit;
        if (notExpired && withinLimit) {
          if (coupon.discount_type === 'percentage') {
            discount = Math.round((subtotal * coupon.discount_value) / 100);
            if (coupon.max_discount_inr) discount = Math.min(discount, coupon.max_discount_inr);
          } else {
            discount = coupon.discount_value;
          }
          discount = Math.min(discount, subtotal);
          appliedCoupon = coupon.code;
        }
      }
    }

    const total = Math.max(0, subtotal + shipping - discount);
    const orderNumber = `TAM-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const estDate = new Date();
    estDate.setDate(estDate.getDate() + maxDeliveryDays);

    // Create Razorpay Order via REST API
    const rzpAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${rzpAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: total * 100, // paise
        currency: 'INR',
        receipt: orderNumber,
        notes: { order_number: orderNumber, customer_email },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok) {
      return new Response(JSON.stringify({ error: rzpData.error?.description ?? 'Razorpay order creation failed' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Insert pending order in PostgreSQL
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: userId,
        customer_name,
        customer_email,
        customer_phone,
        shipping_address,
        subtotal_inr: subtotal,
        shipping_inr: shipping,
        discount_inr: discount,
        coupon_code: appliedCoupon,
        total_inr: total,
        payment_method: 'razorpay',
        payment_status: 'pending',
        order_status: 'order_placed',
        razorpay_order_id: rzpData.id,
        estimated_delivery_date: estDate.toISOString().split('T')[0],
        notes,
      })
      .select()
      .single();

    if (orderErr || !order) {
      return new Response(JSON.stringify({ error: orderErr?.message ?? 'Failed to save order' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await supabase.from('order_items').insert(
      verifiedItems.map((vi) => ({ ...vi, order_id: order.id }))
    );

    return new Response(
      JSON.stringify({
        orderId: order.id,
        orderNumber: order.order_number,
        razorpayOrderId: rzpData.id,
        amount: rzpData.amount,
        currency: 'INR',
        keyId: razorpayKeyId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
