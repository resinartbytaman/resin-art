export const BRAND = {
  name: 'Resin Art By TAMAN',
  shortMark: 'TAMAN',
  tagline: 'Every Creation Holds a Memory.',
  heroHeading: 'Art That Captures\nYour Precious Moments.',
  heroSubtext:
    'Handcrafted resin creations, thoughtfully designed to turn your memories into timeless pieces of art.',
  trustBadge: 'Handcrafted With Love | Made Just For You',
  currencySymbol: '₹',
  defaultWhatsapp: '+91-8926160600',
  defaultWhatsappLink: 'https://wa.me/918926160600',
  defaultEmail: 'resinartbytaman@gmail.com',
  defaultInstagram: 'https://instagram.com/resinartbytaman',
  defaultAddress: 'Near GYM, B-Block Tilkanagar, Bondamunda, Rourkela 770032, Odisha',
} as const;

export const ORDER_STATUS_STEPS = [
  { key: 'order_placed', label: 'Order Placed', description: 'We have received your order.' },
  { key: 'payment_confirmed', label: 'Payment Confirmed', description: 'Payment verified & queued for studio.' },
  { key: 'crafting_in_progress', label: 'Crafting in Progress', description: 'Hand-pouring & botanical curing underway.' },
  { key: 'quality_check', label: 'Quality Check', description: 'Gloss polish, demolding & inspection.' },
  { key: 'shipped', label: 'Shipped', description: 'Safely packed & dispatched with courier.' },
  { key: 'out_for_delivery', label: 'Out for Delivery', description: 'With your local courier partner.' },
  { key: 'delivered', label: 'Delivered', description: 'Arrived safely to hold your memories.' },
] as const;

export type OrderStatusKey = (typeof ORDER_STATUS_STEPS)[number]['key'] | 'cancelled';

export const formatINR = (amount: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
