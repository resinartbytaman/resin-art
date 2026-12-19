import type { OrderStatusKey } from '../config/brand';

export type UserRole = 'customer' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  avatar_url?: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  display_order: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string;
  display_order: number;
  is_primary: boolean;
}

export interface Product {
  id: string;
  category_id: string | null;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price_inr: number;
  original_price_inr: number | null;
  sku?: string;
  stock_quantity: number;
  is_bestseller: boolean;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_customizable: boolean;
  allow_reference_upload: boolean;
  available_colors: string[];
  available_sizes: string[];
  materials: string;
  care_instructions: string;
  specifications: Record<string, string>;
  delivery_days_min: number;
  delivery_days_max: number;
  is_active: boolean;
  images: ProductImage[];
  rating_avg?: number | null;
  review_count?: number;
  created_at?: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  pin_code: string;
  is_default: boolean;
}

export interface CartItem {
  id: string;
  product_id: string;
  product: Product;
  quantity: number;
  selected_color?: string;
  selected_size?: string;
  personalization_text?: string;
  custom_instructions?: string;
  reference_image_url?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_image: string;
  quantity: number;
  unit_price_inr: number;
  selected_color?: string | null;
  selected_size?: string | null;
  personalization_text?: string | null;
  custom_instructions?: string | null;
  reference_image_url?: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: {
    address_line1: string;
    address_line2?: string;
    city: string;
    state: string;
    pin_code: string;
  };
  subtotal_inr: number;
  shipping_inr: number;
  discount_inr: number;
  coupon_code?: string | null;
  total_inr: number;
  payment_method: 'upi' | 'cod' | 'razorpay';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  order_status: OrderStatusKey;
  upi_app?: string | null;
  upi_utr_number?: string | null;
  payment_screenshot_url?: string | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  tracking_number?: string | null;
  tracking_carrier?: string | null;
  tracking_url?: string | null;
  estimated_delivery_date?: string | null;
  notes?: string | null;
  items: OrderItem[];
  created_at: string;
  updated_at?: string;
}

export type CustomRequestStatus =
  | 'new'
  | 'reviewing'
  | 'quoted'
  | 'accepted'
  | 'in_crafting'
  | 'completed'
  | 'declined';

export interface CustomRequest {
  id: string;
  request_code: string;
  user_id?: string | null;
  customer_name: string;
  email: string;
  whatsapp_number: string;
  category_name: string;
  desired_dimensions?: string;
  preferred_color?: string;
  personalization_details: string;
  budget_range?: string;
  required_delivery_date?: string;
  reference_images: string[];
  additional_instructions?: string;
  status: CustomRequestStatus;
  quoted_price_inr?: number | null;
  admin_notes?: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  user_id?: string | null;
  customer_name: string;
  rating: number;
  review_text: string;
  review_images: string[];
  is_verified_purchase: boolean;
  is_sample: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'flat';
  discount_value: number;
  min_order_inr: number;
  max_discount_inr?: number | null;
  is_active: boolean;
  usage_count: number;
}

export interface LandingPageConfig {
  announcement_enabled: boolean;
  announcement_text: string;
  hero_trust_badge: string;
  hero_title_line1: string;
  hero_title_line2: string;
  hero_subtext: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  hero_image_url: string;
  story_heading_line1: string;
  story_heading_line2: string;
  story_quote: string;
  custom_studio_heading_line1: string;
  custom_studio_heading_line2: string;
  custom_studio_description: string;
  show_categories: boolean;
  show_bestsellers: boolean;
  show_story: boolean;
  show_process: boolean;
  show_custom_studio: boolean;
  show_reviews: boolean;
  show_instagram: boolean;
}

export interface StoreSettings {
  id: number;
  brand_name: string;
  tagline: string;
  cod_enabled: boolean;
  shipping_charge_inr: number;
  free_shipping_threshold_inr: number;
  whatsapp_number: string;
  support_email: string;
  instagram_url: string;
  studio_address: string;
  upi_id?: string;
  upi_payee_name?: string;
  upi_qr_url?: string;
  landing_config?: LandingPageConfig;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'unread' | 'replied' | 'archived';
  created_at: string;
}
