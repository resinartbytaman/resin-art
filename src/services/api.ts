import {
  DEFAULT_LANDING_CONFIG,
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_CUSTOM_REQUESTS,
  SEED_CUSTOMERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SAMPLE_ORDERS,
} from '../data/seedData';
import { emitRealtimeEvent } from '../lib/realtime';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Address,
  Category,
  ContactMessage,
  Coupon,
  CustomRequest,
  Order,
  Product,
  Profile,
  Review,
  StoreSettings,
} from '../types';

const LS_KEYS = {
  categories: 'taman_categories_v3',
  products: 'taman_products_v3',
  orders: 'taman_orders_v3',
  customRequests: 'taman_custom_requests_v3',
  reviews: 'taman_reviews_v3',
  coupons: 'taman_coupons_v3',
  settings: 'taman_settings_v3',
  addresses: 'taman_addresses_v3',
  customers: 'taman_customers_v3',
  newsletter: 'taman_newsletter_v3',
  contacts: 'taman_contacts_v3',
};

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function attachReviewStats(products: Product[], reviews: Review[]): Product[] {
  return products.map((p) => {
    const prodReviews = reviews.filter((r) => r.product_id === p.id && r.is_approved);
    const review_count = prodReviews.length;
    const rating_avg =
      review_count > 0
        ? Number((prodReviews.reduce((sum, r) => sum + r.rating, 0) / review_count).toFixed(1))
        : null;
    return { ...p, review_count, rating_avg };
  });
}

export const api = {
  // ---------------- STORE SETTINGS ----------------
  async getStoreSettings(): Promise<StoreSettings> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('store_settings').select('*').eq('id', 1).single();
      if (data) {
        const s = data as StoreSettings;
        return {
          ...s,
          landing_config: { ...DEFAULT_LANDING_CONFIG, ...(s.landing_config || {}) },
        };
      }
    }
    const local = readLS(LS_KEYS.settings, DEFAULT_STORE_SETTINGS);
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...local,
      landing_config: { ...DEFAULT_LANDING_CONFIG, ...(local.landing_config || {}) },
    };
  },

  async updateStoreSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('store_settings')
        .update(patch)
        .eq('id', 1)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as StoreSettings;
    }
    const current = readLS(LS_KEYS.settings, DEFAULT_STORE_SETTINGS);
    const updated = { ...current, ...patch };
    writeLS(LS_KEYS.settings, updated);
    emitRealtimeEvent('settings');
    return updated;
  },

  // ---------------- CATEGORIES ----------------
  async getCategories(includeInactive = false): Promise<Category[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('categories').select('*').order('display_order', { ascending: true });
      if (!includeInactive) query = query.eq('is_active', true);
      const { data } = await query;
      if (data) return data as Category[];
    }
    const cats = readLS(LS_KEYS.categories, SEED_CATEGORIES);
    return includeInactive ? cats : cats.filter((c) => c.is_active);
  },

  async saveCategory(cat: Partial<Category> & { name: string }): Promise<Category> {
    const slug =
      cat.slug ||
      cat.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    if (isSupabaseConfigured && supabase) {
      const payload = {
        name: cat.name,
        slug,
        description: cat.description ?? '',
        image_url: cat.image_url ?? '/images/cat-gifts.jpg',
        display_order: cat.display_order ?? 9,
        is_active: cat.is_active ?? true,
      };
      const { data, error } = cat.id
        ? await supabase.from('categories').update(payload).eq('id', cat.id).select().single()
        : await supabase.from('categories').insert(payload).select().single();
      if (error) throw new Error(error.message);
      return data as Category;
    }
    const cats = readLS(LS_KEYS.categories, SEED_CATEGORIES);
    if (cat.id) {
      const updated = cats.map((c) => (c.id === cat.id ? { ...c, ...cat, slug } : c));
      writeLS(LS_KEYS.categories, updated);
      return updated.find((c) => c.id === cat.id)!;
    }
    const created: Category = {
      id: `cat-${Date.now()}`,
      name: cat.name,
      slug,
      description: cat.description ?? '',
      image_url: cat.image_url ?? '/images/cat-gifts.jpg',
      display_order: cat.display_order ?? cats.length + 1,
      is_active: cat.is_active ?? true,
    };
    writeLS(LS_KEYS.categories, [...cats, created]);
    emitRealtimeEvent('catalog');
    return created;
  },

  // ---------------- PRODUCTS ----------------
  async getProducts(includeInactive = false): Promise<Product[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase
        .from('products')
        .select('*, categories(name, slug), product_images(*), reviews(id, rating, is_approved)')
        .order('created_at', { ascending: false });
      if (!includeInactive) query = query.eq('is_active', true);
      const { data } = await query;
      if (data) {
        return data.map((row: Record<string, unknown>) => {
          const cat = row.categories as { name?: string; slug?: string } | null;
          const imgs = ((row.product_images as Product['images']) ?? []).sort(
            (a, b) => a.display_order - b.display_order
          );
          const approvedReviews = ((row.reviews as { rating: number; is_approved: boolean }[]) ?? []).filter(
            (r) => r.is_approved
          );
          const review_count = approvedReviews.length;
          const rating_avg =
            review_count > 0
              ? Number((approvedReviews.reduce((s, r) => s + r.rating, 0) / review_count).toFixed(1))
              : null;
          return {
            ...(row as unknown as Product),
            category_name: cat?.name,
            category_slug: cat?.slug,
            images: imgs,
            review_count,
            rating_avg,
          };
        });
      }
    }
    const products = readLS(LS_KEYS.products, SEED_PRODUCTS);
    const reviews = readLS(LS_KEYS.reviews, SEED_REVIEWS);
    const filtered = includeInactive ? products : products.filter((p) => p.is_active);
    return attachReviewStats(filtered, reviews);
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const all = await this.getProducts(true);
    return all.find((p) => p.slug === slug) ?? null;
  },

  async saveProduct(
    product: Omit<Product, 'id' | 'images'> & { id?: string; imageUrls?: string[] }
  ): Promise<Product> {
    const slug =
      product.slug ||
      product.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    if (isSupabaseConfigured && supabase) {
      const payload = {
        category_id: product.category_id,
        name: product.name,
        slug,
        short_description: product.short_description,
        description: product.description,
        price_inr: product.price_inr,
        original_price_inr: product.original_price_inr,
        sku: product.sku,
        stock_quantity: product.stock_quantity,
        is_bestseller: product.is_bestseller,
        is_featured: product.is_featured,
        is_new_arrival: product.is_new_arrival,
        is_customizable: product.is_customizable,
        allow_reference_upload: product.allow_reference_upload,
        available_colors: product.available_colors,
        available_sizes: product.available_sizes,
        materials: product.materials,
        care_instructions: product.care_instructions,
        specifications: product.specifications,
        delivery_days_min: product.delivery_days_min,
        delivery_days_max: product.delivery_days_max,
        is_active: product.is_active,
      };
      const { data, error } = product.id
        ? await supabase.from('products').update(payload).eq('id', product.id).select().single()
        : await supabase.from('products').insert(payload).select().single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to save product');

      if (product.imageUrls && product.imageUrls.length > 0) {
        await supabase.from('product_images').delete().eq('product_id', data.id);
        await supabase.from('product_images').insert(
          product.imageUrls.map((url, idx) => ({
            product_id: data.id,
            image_url: url,
            alt_text: product.name,
            display_order: idx,
            is_primary: idx === 0,
          }))
        );
      }
      const fresh = await this.getProductBySlug(data.slug);
      return fresh!;
    }

    const products = readLS(LS_KEYS.products, SEED_PRODUCTS);
    const categories = readLS(LS_KEYS.categories, SEED_CATEGORIES);
    const cat = categories.find((c) => c.id === product.category_id);
    const prodId = product.id ?? `prod-${Date.now()}`;
    const images = (product.imageUrls?.length ? product.imageUrls : ['/images/cat-gifts.jpg']).map(
      (url, idx) => ({
        id: `img-${prodId}-${idx}`,
        product_id: prodId,
        image_url: url,
        alt_text: product.name,
        display_order: idx,
        is_primary: idx === 0,
      })
    );

    const saved: Product = {
      ...product,
      id: prodId,
      slug,
      category_name: cat?.name ?? product.category_name,
      category_slug: cat?.slug ?? product.category_slug,
      images,
      created_at: new Date().toISOString(),
    };

    const next = product.id
      ? products.map((p) => (p.id === product.id ? saved : p))
      : [saved, ...products];
    writeLS(LS_KEYS.products, next);
    emitRealtimeEvent('catalog');
    return saved;
  },

  async deleteProduct(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }
    const products = readLS(LS_KEYS.products, SEED_PRODUCTS);
    writeLS(
      LS_KEYS.products,
      products.filter((p) => p.id !== id)
    );
    emitRealtimeEvent('catalog');
  },

  // ---------------- IMAGE UPLOAD ----------------
  async uploadImage(file: File, bucket: 'product-images' | 'custom-references', folder = 'uploads'): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false });
      if (!error) {
        if (bucket === 'product-images') {
          const { data } = supabase.storage.from(bucket).getPublicUrl(path);
          return data.publicUrl;
        }
        const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 30);
        if (data?.signedUrl) return data.signedUrl;
      }
    }
    return fileToCompressedDataUrl(file);
  },

  // ---------------- COUPONS ----------------
  async getCoupons(): Promise<Coupon[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
      if (data) return data as Coupon[];
    }
    return readLS(LS_KEYS.coupons, SEED_COUPONS);
  },

  async validateCoupon(code: string, subtotalInr: number): Promise<{ valid: boolean; discountInr: number; message: string; coupon?: Coupon }> {
    const clean = code.trim().toUpperCase();
    if (!clean) return { valid: false, discountInr: 0, message: 'Enter a coupon code.' };

    const coupons = await this.getCoupons();
    const found = coupons.find((c) => c.code.toUpperCase() === clean && c.is_active);
    if (!found) return { valid: false, discountInr: 0, message: 'Invalid or expired coupon code.' };

    if (subtotalInr < found.min_order_inr) {
      return {
        valid: false,
        discountInr: 0,
        message: `Minimum order of ₹${found.min_order_inr} required for ${found.code}.`,
      };
    }

    let discount =
      found.discount_type === 'percentage'
        ? Math.round((subtotalInr * found.discount_value) / 100)
        : found.discount_value;
    if (found.max_discount_inr) discount = Math.min(discount, found.max_discount_inr);
    discount = Math.min(discount, subtotalInr);

    return {
      valid: true,
      discountInr: discount,
      message: `${found.code} applied — you save ₹${discount}!`,
      coupon: found,
    };
  },

  async saveCoupon(coupon: Omit<Coupon, 'id' | 'usage_count'> & { id?: string }): Promise<Coupon> {
    if (isSupabaseConfigured && supabase) {
      const payload = { ...coupon, code: coupon.code.toUpperCase() };
      const { data, error } = coupon.id
        ? await supabase.from('coupons').update(payload).eq('id', coupon.id).select().single()
        : await supabase.from('coupons').insert(payload).select().single();
      if (error) throw new Error(error.message);
      return data as Coupon;
    }
    const list = readLS(LS_KEYS.coupons, SEED_COUPONS);
    if (coupon.id) {
      const updated = list.map((c) => (c.id === coupon.id ? { ...c, ...coupon, code: coupon.code.toUpperCase() } : c));
      writeLS(LS_KEYS.coupons, updated);
      return updated.find((c) => c.id === coupon.id)!;
    }
    const created: Coupon = { ...coupon, id: `cpn-${Date.now()}`, code: coupon.code.toUpperCase(), usage_count: 0 };
    writeLS(LS_KEYS.coupons, [created, ...list]);
    emitRealtimeEvent('coupons');
    return created;
  },

  // ---------------- CUSTOM REQUESTS ----------------
  async submitCustomRequest(
    payload: Omit<CustomRequest, 'id' | 'request_code' | 'status' | 'created_at'>
  ): Promise<CustomRequest> {
    const request_code = `REQ-TAM-${Math.floor(1000 + Math.random() * 9000)}`;
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('custom_requests')
        .insert({ ...payload, request_code, status: 'new' })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as CustomRequest;
    }
    const existing = readLS(LS_KEYS.customRequests, SEED_CUSTOM_REQUESTS);
    const created: CustomRequest = {
      ...payload,
      id: `req-${Date.now()}`,
      request_code,
      status: 'new',
      created_at: new Date().toISOString(),
    };
    writeLS(LS_KEYS.customRequests, [created, ...existing]);
    emitRealtimeEvent('custom_requests');
    return created;
  },

  async getCustomRequests(userId?: string): Promise<CustomRequest[]> {
    if (isSupabaseConfigured && supabase) {
      let q = supabase.from('custom_requests').select('*').order('created_at', { ascending: false });
      if (userId) q = q.eq('user_id', userId);
      const { data } = await q;
      if (data) return data as CustomRequest[];
    }
    const all = readLS(LS_KEYS.customRequests, SEED_CUSTOM_REQUESTS);
    return userId ? all.filter((r) => r.user_id === userId) : all;
  },

  async updateCustomRequest(id: string, patch: Partial<CustomRequest>): Promise<CustomRequest> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('custom_requests')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as CustomRequest;
    }
    const all = readLS(LS_KEYS.customRequests, SEED_CUSTOM_REQUESTS);
    const next = all.map((r) => (r.id === id ? { ...r, ...patch } : r));
    writeLS(LS_KEYS.customRequests, next);
    emitRealtimeEvent('custom_requests');
    return next.find((r) => r.id === id)!;
  },

  // ---------------- ORDERS & CHECKOUT ----------------
  async getOrders(userId?: string): Promise<Order[]> {
    if (isSupabaseConfigured && supabase) {
      let q = supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });
      if (userId) q = q.eq('user_id', userId);
      const { data } = await q;
      if (data) {
        return data.map((o: Record<string, unknown>) => ({
          ...(o as unknown as Order),
          items: (o.order_items as Order['items']) ?? [],
        }));
      }
    }
    const all = readLS(LS_KEYS.orders, SEED_SAMPLE_ORDERS);
    return userId ? all.filter((o) => o.user_id === userId) : all;
  },

  async updateOrder(id: string, patch: Partial<Order>): Promise<Order> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .update(patch)
        .eq('id', id)
        .select('*, order_items(*)')
        .single();
      if (error) throw new Error(error.message);
      return { ...(data as unknown as Order), items: (data.order_items as Order['items']) ?? [] };
    }
    const all = readLS(LS_KEYS.orders, SEED_SAMPLE_ORDERS);
    const next = all.map((o) => (o.id === id ? { ...o, ...patch, updated_at: new Date().toISOString() } : o));
    writeLS(LS_KEYS.orders, next);
    emitRealtimeEvent('orders');
    return next.find((o) => o.id === id)!;
  },

  async trackOrder(orderNumber: string, contact: string): Promise<Order | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('track_order', {
        p_order_number: orderNumber,
        p_contact: contact,
      });
      if (!error && data) {
        return data as unknown as Order;
      }
    }
    const all = readLS(LS_KEYS.orders, SEED_SAMPLE_ORDERS);
    const cleanNum = orderNumber.trim().toUpperCase();
    const cleanContact = contact.trim().toLowerCase();
    const cleanDigits = contact.replace(/\D/g, '');
    return (
      all.find(
        (o) =>
          o.order_number.toUpperCase() === cleanNum &&
          (o.customer_email.toLowerCase() === cleanContact ||
            (cleanDigits.length >= 8 &&
              o.customer_phone.replace(/\D/g, '').slice(-10) === cleanDigits.slice(-10)))
      ) ?? null
    );
  },

  async createServerRazorpayOrder(payload: {
    items: Array<{
      product_id: string;
      quantity: number;
      selected_color?: string;
      selected_size?: string;
      personalization_text?: string;
      custom_instructions?: string;
      reference_image_url?: string;
    }>;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: Order['shipping_address'];
    coupon_code?: string;
    notes?: string;
  }) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
        body: payload,
      });
      if (!error && data?.razorpayOrderId) return data;
      if (error) throw new Error(error.message);
    }
    // Standalone / Test-mode server simulation when Edge Function isn't deployed
    const products = await this.getProducts(false);
    const settings = await this.getStoreSettings();
    let subtotal = 0;
    const orderItems = payload.items.map((item, idx) => {
      const p = products.find((prod) => prod.id === item.product_id)!;
      subtotal += p.price_inr * item.quantity;
      return {
        id: `oi-${Date.now()}-${idx}`,
        order_id: '',
        product_id: p.id,
        product_name: p.name,
        product_image: p.images[0]?.image_url ?? '/images/cat-gifts.jpg',
        quantity: item.quantity,
        unit_price_inr: p.price_inr,
        selected_color: item.selected_color ?? null,
        selected_size: item.selected_size ?? null,
        personalization_text: item.personalization_text ?? null,
        custom_instructions: item.custom_instructions ?? null,
        reference_image_url: item.reference_image_url ?? null,
      };
    });
    const shipping = subtotal >= settings.free_shipping_threshold_inr ? 0 : settings.shipping_charge_inr;
    let discount = 0;
    if (payload.coupon_code) {
      const c = await this.validateCoupon(payload.coupon_code, subtotal);
      if (c.valid) discount = c.discountInr;
    }
    const total = Math.max(0, subtotal + shipping - discount);
    const orderNumber = `TAM-${Date.now().toString(36).toUpperCase().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const orderId = `ord-${Date.now()}`;
    const est = new Date();
    est.setDate(est.getDate() + 7);
    const pendingOrder: Order = {
      id: orderId,
      order_number: orderNumber,
      user_id: null,
      customer_name: payload.customer_name,
      customer_email: payload.customer_email,
      customer_phone: payload.customer_phone,
      shipping_address: payload.shipping_address,
      subtotal_inr: subtotal,
      shipping_inr: shipping,
      discount_inr: discount,
      coupon_code: payload.coupon_code || null,
      total_inr: total,
      payment_method: 'razorpay',
      payment_status: 'pending',
      order_status: 'order_placed',
      razorpay_order_id: `order_test_${Date.now()}`,
      estimated_delivery_date: est.toISOString().split('T')[0],
      notes: payload.notes,
      items: orderItems.map((i) => ({ ...i, order_id: orderId })),
      created_at: new Date().toISOString(),
    };
    const existing = readLS(LS_KEYS.orders, SEED_SAMPLE_ORDERS);
    writeLS(LS_KEYS.orders, [pendingOrder, ...existing]);
    return {
      isTestSimulation: true,
      orderId,
      orderNumber,
      razorpayOrderId: pendingOrder.razorpay_order_id,
      amount: total * 100,
      currency: 'INR',
      keyId: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_taman_demo',
    };
  },

  async verifyServerRazorpayPayment(payload: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    userId?: string | null;
  }): Promise<Order> {
    if (isSupabaseConfigured && supabase && !payload.razorpay_order_id.startsWith('order_test_')) {
      const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
        body: payload,
      });
      if (error || !data?.verified) {
        throw new Error(error?.message || data?.error || 'Payment verification failed');
      }
      return data.order as Order;
    }
    const existing = readLS(LS_KEYS.orders, SEED_SAMPLE_ORDERS);
    const updated = existing.map((o) =>
      o.id === payload.orderId
        ? {
            ...o,
            user_id: payload.userId ?? o.user_id,
            payment_status: 'paid' as const,
            order_status: 'payment_confirmed' as const,
            razorpay_payment_id: payload.razorpay_payment_id,
            updated_at: new Date().toISOString(),
          }
        : o
    );
    writeLS(LS_KEYS.orders, updated);
    emitRealtimeEvent('orders');
    return updated.find((o) => o.id === payload.orderId)!;
  },

  async createUpiOrder(payload: {
    items: Array<{
      product_id: string;
      quantity: number;
      selected_color?: string;
      selected_size?: string;
      personalization_text?: string;
      custom_instructions?: string;
      reference_image_url?: string;
    }>;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: Order['shipping_address'];
    coupon_code?: string;
    notes?: string;
    upi_app: string;
    upi_utr_number?: string;
    payment_screenshot_url?: string;
    userId?: string | null;
  }): Promise<Order> {
    const products = await this.getProducts(false);
    const settings = await this.getStoreSettings();
    let subtotal = 0;
    let maxDeliveryDays = 7;

    const preparedItems = payload.items.map((item, idx) => {
      const p = products.find((prod) => prod.id === item.product_id);
      if (!p) throw new Error('One or more items in your bag are no longer available.');
      subtotal += p.price_inr * item.quantity;
      if (p.delivery_days_max > maxDeliveryDays) maxDeliveryDays = p.delivery_days_max;
      return {
        id: `oi-${Date.now()}-${idx}`,
        order_id: '',
        product_id: p.id,
        product_name: p.name,
        product_image: p.images[0]?.image_url ?? '/images/cat-gifts.jpg',
        quantity: item.quantity,
        unit_price_inr: p.price_inr,
        selected_color: item.selected_color ?? null,
        selected_size: item.selected_size ?? null,
        personalization_text: item.personalization_text ?? null,
        custom_instructions: item.custom_instructions ?? null,
        reference_image_url: item.reference_image_url ?? null,
      };
    });

    const shipping = subtotal >= settings.free_shipping_threshold_inr ? 0 : settings.shipping_charge_inr;
    let discount = 0;
    let appliedCoupon: string | null = null;
    if (payload.coupon_code) {
      const c = await this.validateCoupon(payload.coupon_code, subtotal);
      if (c.valid) {
        discount = c.discountInr;
        appliedCoupon = payload.coupon_code.trim().toUpperCase();
      }
    }
    const total = Math.max(0, subtotal + shipping - discount);
    const orderNumber = `TAM-${Date.now().toString(36).toUpperCase().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const est = new Date();
    est.setDate(est.getDate() + maxDeliveryDays);
    const estDate = est.toISOString().split('T')[0];

    if (isSupabaseConfigured && supabase) {
      const { data: orderRow, error: orderErr } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: payload.userId ?? null,
          customer_name: payload.customer_name,
          customer_email: payload.customer_email,
          customer_phone: payload.customer_phone,
          shipping_address: payload.shipping_address,
          subtotal_inr: subtotal,
          shipping_inr: shipping,
          discount_inr: discount,
          coupon_code: appliedCoupon,
          total_inr: total,
          payment_method: 'upi',
          payment_status: 'pending',
          order_status: 'order_placed',
          upi_app: payload.upi_app,
          upi_utr_number: payload.upi_utr_number || null,
          payment_screenshot_url: payload.payment_screenshot_url || null,
          estimated_delivery_date: estDate,
          notes: payload.notes || null,
        })
        .select()
        .single();

      if (!orderErr && orderRow) {
        await supabase.from('order_items').insert(
          preparedItems.map(({ id: _omit, order_id: _oid, ...rest }) => ({
            ...rest,
            order_id: orderRow.id,
          }))
        );
        emitRealtimeEvent('orders');
        return {
          ...(orderRow as unknown as Order),
          items: preparedItems.map((i) => ({ ...i, order_id: orderRow.id })),
        };
      }
    }

    const orderId = `ord-${Date.now()}`;
    const order: Order = {
      id: orderId,
      order_number: orderNumber,
      user_id: payload.userId ?? null,
      customer_name: payload.customer_name,
      customer_email: payload.customer_email,
      customer_phone: payload.customer_phone,
      shipping_address: payload.shipping_address,
      subtotal_inr: subtotal,
      shipping_inr: shipping,
      discount_inr: discount,
      coupon_code: appliedCoupon,
      total_inr: total,
      payment_method: 'upi',
      payment_status: 'pending',
      order_status: 'order_placed',
      upi_app: payload.upi_app,
      upi_utr_number: payload.upi_utr_number || null,
      payment_screenshot_url: payload.payment_screenshot_url || null,
      estimated_delivery_date: estDate,
      notes: payload.notes,
      items: preparedItems.map((i) => ({ ...i, order_id: orderId })),
      created_at: new Date().toISOString(),
    };
    const existing = readLS(LS_KEYS.orders, SEED_SAMPLE_ORDERS);
    writeLS(LS_KEYS.orders, [order, ...existing]);
    emitRealtimeEvent('orders');
    return order;
  },

  async createCodOrder(payload: {
    items: Array<{
      product_id: string;
      quantity: number;
      selected_color?: string;
      selected_size?: string;
      personalization_text?: string;
      custom_instructions?: string;
      reference_image_url?: string;
    }>;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: Order['shipping_address'];
    coupon_code?: string;
    notes?: string;
    userId?: string | null;
  }): Promise<Order> {
    const settings = await this.getStoreSettings();
    if (!settings.cod_enabled) {
      throw new Error('Cash on Delivery is currently disabled by the studio.');
    }
    const products = await this.getProducts(false);
    let subtotal = 0;
    const orderId = `ord-${Date.now()}`;
    const orderItems = payload.items.map((item, idx) => {
      const p = products.find((prod) => prod.id === item.product_id)!;
      subtotal += p.price_inr * item.quantity;
      return {
        id: `oi-${Date.now()}-${idx}`,
        order_id: orderId,
        product_id: p.id,
        product_name: p.name,
        product_image: p.images[0]?.image_url ?? '/images/cat-gifts.jpg',
        quantity: item.quantity,
        unit_price_inr: p.price_inr,
        selected_color: item.selected_color ?? null,
        selected_size: item.selected_size ?? null,
        personalization_text: item.personalization_text ?? null,
        custom_instructions: item.custom_instructions ?? null,
        reference_image_url: item.reference_image_url ?? null,
      };
    });
    const shipping = subtotal >= settings.free_shipping_threshold_inr ? 0 : settings.shipping_charge_inr;
    let discount = 0;
    if (payload.coupon_code) {
      const c = await this.validateCoupon(payload.coupon_code, subtotal);
      if (c.valid) discount = c.discountInr;
    }
    const total = Math.max(0, subtotal + shipping - discount);
    const est = new Date();
    est.setDate(est.getDate() + 7);
    const orderNumber = `TAM-${Date.now().toString(36).toUpperCase().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    if (isSupabaseConfigured && supabase) {
      const { data: orderRow, error: orderErr } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: payload.userId ?? null,
          customer_name: payload.customer_name,
          customer_email: payload.customer_email,
          customer_phone: payload.customer_phone,
          shipping_address: payload.shipping_address,
          subtotal_inr: subtotal,
          shipping_inr: shipping,
          discount_inr: discount,
          coupon_code: payload.coupon_code || null,
          total_inr: total,
          payment_method: 'cod',
          payment_status: 'pending',
          order_status: 'order_placed',
          estimated_delivery_date: est.toISOString().split('T')[0],
          notes: payload.notes || null,
        })
        .select()
        .single();

      if (!orderErr && orderRow) {
        await supabase.from('order_items').insert(
          orderItems.map(({ id: _omit, order_id: _oid, ...rest }) => ({
            ...rest,
            order_id: orderRow.id,
          }))
        );
        emitRealtimeEvent('orders');
        return {
          ...(orderRow as unknown as Order),
          items: orderItems.map((i) => ({ ...i, order_id: orderRow.id })),
        };
      }
    }

    const order: Order = {
      id: orderId,
      order_number: orderNumber,
      user_id: payload.userId ?? null,
      customer_name: payload.customer_name,
      customer_email: payload.customer_email,
      customer_phone: payload.customer_phone,
      shipping_address: payload.shipping_address,
      subtotal_inr: subtotal,
      shipping_inr: shipping,
      discount_inr: discount,
      coupon_code: payload.coupon_code || null,
      total_inr: total,
      payment_method: 'cod',
      payment_status: 'pending',
      order_status: 'order_placed',
      estimated_delivery_date: est.toISOString().split('T')[0],
      notes: payload.notes,
      items: orderItems,
      created_at: new Date().toISOString(),
    };
    const existing = readLS(LS_KEYS.orders, SEED_SAMPLE_ORDERS);
    writeLS(LS_KEYS.orders, [order, ...existing]);
    emitRealtimeEvent('orders');
    return order;
  },

  // ---------------- REVIEWS ----------------
  async getReviews(productId?: string): Promise<Review[]> {
    if (isSupabaseConfigured && supabase) {
      let q = supabase
        .from('reviews')
        .select('*, products(name)')
        .eq('is_approved', true)
        .order('created_at', { ascending: false });
      if (productId) q = q.eq('product_id', productId);
      const { data } = await q;
      if (data) {
        return data.map((r: Record<string, unknown>) => ({
          ...(r as unknown as Review),
          product_name: (r.products as { name?: string } | null)?.name,
        }));
      }
    }
    const all = readLS(LS_KEYS.reviews, SEED_REVIEWS);
    return productId ? all.filter((r) => r.product_id === productId && r.is_approved) : all.filter((r) => r.is_approved);
  },

  async submitReview(payload: {
    product_id: string;
    product_name: string;
    user_id: string;
    customer_name: string;
    rating: number;
    review_text: string;
    review_images?: string[];
  }): Promise<Review> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('reviews')
        .insert({
          product_id: payload.product_id,
          user_id: payload.user_id,
          customer_name: payload.customer_name,
          rating: payload.rating,
          review_text: payload.review_text,
          review_images: payload.review_images ?? [],
          is_verified_purchase: true,
          is_sample: false,
          is_approved: true,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...(data as Review), product_name: payload.product_name };
    }
    const all = readLS(LS_KEYS.reviews, SEED_REVIEWS);
    const created: Review = {
      id: `rev-${Date.now()}`,
      product_id: payload.product_id,
      product_name: payload.product_name,
      user_id: payload.user_id,
      customer_name: payload.customer_name,
      rating: payload.rating,
      review_text: payload.review_text,
      review_images: payload.review_images ?? [],
      is_verified_purchase: true,
      is_sample: false,
      is_approved: true,
      created_at: new Date().toISOString(),
    };
    writeLS(LS_KEYS.reviews, [created, ...all]);
    emitRealtimeEvent('reviews');
    emitRealtimeEvent('catalog');
    return created;
  },

  // ---------------- ADDRESSES ----------------
  async getAddresses(userId: string): Promise<Address[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('addresses').select('*').eq('user_id', userId);
      if (data) return data as Address[];
    }
    const all = readLS<Address[]>(LS_KEYS.addresses, []);
    return all.filter((a) => a.user_id === userId);
  },

  async saveAddress(addr: Omit<Address, 'id'> & { id?: string }): Promise<Address> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = addr.id
        ? await supabase.from('addresses').update(addr).eq('id', addr.id).select().single()
        : await supabase.from('addresses').insert(addr).select().single();
      if (error) throw new Error(error.message);
      return data as Address;
    }
    const all = readLS<Address[]>(LS_KEYS.addresses, []);
    if (addr.id) {
      const next = all.map((a) => (a.id === addr.id ? ({ ...a, ...addr } as Address) : a));
      writeLS(LS_KEYS.addresses, next);
      return next.find((a) => a.id === addr.id)!;
    }
    const created: Address = { ...addr, id: `addr-${Date.now()}` };
    writeLS(LS_KEYS.addresses, [...all, created]);
    return created;
  },

  async deleteAddress(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('addresses').delete().eq('id', id);
      return;
    }
    const all = readLS<Address[]>(LS_KEYS.addresses, []);
    writeLS(
      LS_KEYS.addresses,
      all.filter((a) => a.id !== id)
    );
  },

  // ---------------- NEWSLETTER & CONTACT ----------------
  async subscribeNewsletter(email: string): Promise<void> {
    const clean = email.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('newsletter_subscribers').insert({ email: clean });
      if (error && !error.message.includes('duplicate')) throw new Error(error.message);
      return;
    }
    const list = readLS<string[]>(LS_KEYS.newsletter, []);
    if (!list.includes(clean)) writeLS(LS_KEYS.newsletter, [...list, clean]);
  },

  async submitContactMessage(msg: Omit<ContactMessage, 'id' | 'status' | 'created_at'>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('contact_messages').insert(msg);
      if (error) throw new Error(error.message);
      return;
    }
    const list = readLS<ContactMessage[]>(LS_KEYS.contacts, []);
    writeLS(LS_KEYS.contacts, [
      { ...msg, id: `msg-${Date.now()}`, status: 'unread', created_at: new Date().toISOString() },
      ...list,
    ]);
    emitRealtimeEvent('contact_messages');
  },

  async getContactMessages(): Promise<ContactMessage[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
      if (data) return data as ContactMessage[];
    }
    return readLS<ContactMessage[]>(LS_KEYS.contacts, []);
  },

  async updateContactMessageStatus(id: string, status: ContactMessage['status']): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('contact_messages').update({ status }).eq('id', id);
      return;
    }
    const list = readLS<ContactMessage[]>(LS_KEYS.contacts, []);
    writeLS(
      LS_KEYS.contacts,
      list.map((m) => (m.id === id ? { ...m, status } : m))
    );
    emitRealtimeEvent('contact_messages');
  },

  // ---------------- CUSTOMERS (ADMIN) ----------------
  async getCustomers(): Promise<Profile[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (data) return data as Profile[];
    }
    try {
      const raw = localStorage.getItem('taman_demo_accounts_v3');
      if (raw) {
        const accounts = JSON.parse(raw) as Array<Profile & { password?: string }>;
        return accounts.map(({ password: _pw, ...profile }) => profile);
      }
    } catch {
      // ignore
    }
    return readLS(LS_KEYS.customers, SEED_CUSTOMERS);
  },
};
