import { isSupabaseConfigured, supabase } from './supabase';

export type RealtimeTopic =
  | 'catalog'
  | 'orders'
  | 'custom_requests'
  | 'reviews'
  | 'settings'
  | 'coupons'
  | 'customers'
  | 'contact_messages';

const CHANNEL_NAME = 'taman_studio_realtime_v1';

const topicToTables: Record<RealtimeTopic, string[]> = {
  catalog: ['products', 'categories', 'product_images'],
  orders: ['orders', 'order_items'],
  custom_requests: ['custom_requests'],
  reviews: ['reviews'],
  settings: ['store_settings'],
  coupons: ['coupons'],
  customers: ['profiles'],
  contact_messages: ['contact_messages'],
};

const localListeners = new Map<RealtimeTopic, Set<() => void>>();

let bc: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  bc = new BroadcastChannel(CHANNEL_NAME);
  bc.onmessage = (event) => {
    const topic = event.data?.topic as RealtimeTopic | undefined;
    if (topic) {
      localListeners.get(topic)?.forEach((fn) => fn());
    }
  };
}

export function emitRealtimeEvent(topic: RealtimeTopic): void {
  localListeners.get(topic)?.forEach((fn) => fn());
  bc?.postMessage({ topic, at: Date.now() });
}

export function subscribeRealtime(topics: RealtimeTopic[], onChange: () => void): () => void {
  // 1. Register local + cross-tab BroadcastChannel listener
  topics.forEach((t) => {
    if (!localListeners.has(t)) localListeners.set(t, new Set());
    localListeners.get(t)!.add(onChange);
  });

  const onStorage = () => onChange();
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }

  // 2. Register Supabase Postgres Changes listener when connected
  let sbChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
  if (isSupabaseConfigured && supabase) {
    const tables = [...new Set(topics.flatMap((t) => topicToTables[t]))];
    const ch = supabase.channel(`rt-${topics.join('-')}-${Math.random().toString(36).slice(2, 7)}`);
    tables.forEach((table) => {
      ch.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => onChange()
      );
    });
    sbChannel = ch.subscribe();
  }

  return () => {
    topics.forEach((t) => localListeners.get(t)?.delete(onChange));
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
    if (sbChannel && supabase) {
      supabase.removeChannel(sbChannel);
    }
  };
}
