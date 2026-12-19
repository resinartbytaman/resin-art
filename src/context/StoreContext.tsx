import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_STORE_SETTINGS } from '../data/seedData';
import { subscribeRealtime } from '../lib/realtime';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { api } from '../services/api';
import type { CartItem, Category, Coupon, Product, StoreSettings } from '../types';
import { useAuth } from './AuthContext';

interface StoreContextValue {
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  wishlistIds: string[];
  appliedCoupon: { code: string; discountInr: number } | null;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  subtotalInr: number;
  shippingInr: number;
  discountInr: number;
  totalInr: number;
  cartCount: number;
  loadingCatalog: boolean;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (item: {
    product: Product;
    quantity?: number;
    selected_color?: string;
    selected_size?: string;
    personalization_text?: string;
    custom_instructions?: string;
    reference_image_url?: string;
  }) => void;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  applyCoupon: (code: string) => Promise<{ valid: boolean; message: string; coupon?: Coupon }>;
  removeCoupon: () => void;
  refreshCatalog: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const LS_CART_KEY = 'taman_cart_v1';
const LS_WISHLIST_KEY = 'taman_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(LS_CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountInr: number } | null>(null);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const refreshCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const [cats, prods, stg] = await Promise.all([
        api.getCategories(),
        api.getProducts(),
        api.getStoreSettings(),
      ]);
      setCategories(cats);
      setProducts(prods);
      setSettings(stg);
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    refreshCatalog();
    return subscribeRealtime(['catalog', 'settings', 'reviews'], () => {
      refreshCatalog();
    });
  }, []);

  // Persist cart & wishlist locally
  useEffect(() => {
    try {
      localStorage.setItem(LS_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  // Sync wishlist with Supabase when logged in
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user) return;
    supabase
      .from('wishlists')
      .select('product_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (data && data.length > 0) {
          setWishlistIds((prev) => [...new Set([...prev, ...data.map((d) => d.product_id as string)])]);
        }
      });
  }, [user]);

  const subtotalInr = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price_inr * item.quantity, 0),
    [cart]
  );

  const shippingInr = useMemo(() => {
    if (cart.length === 0) return 0;
    return subtotalInr >= settings.free_shipping_threshold_inr ? 0 : settings.shipping_charge_inr;
  }, [cart.length, subtotalInr, settings]);

  const discountInr = useMemo(() => {
    if (!appliedCoupon || cart.length === 0) return 0;
    return Math.min(appliedCoupon.discountInr, subtotalInr);
  }, [appliedCoupon, cart.length, subtotalInr]);

  const totalInr = Math.max(0, subtotalInr + shippingInr - discountInr);
  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const addToCart: StoreContextValue['addToCart'] = ({
    product,
    quantity = 1,
    selected_color,
    selected_size,
    personalization_text,
    custom_instructions,
    reference_image_url,
  }) => {
    const color = selected_color ?? product.available_colors[0] ?? '';
    const size = selected_size ?? product.available_sizes[0] ?? '';
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.product_id === product.id &&
          (i.selected_color ?? '') === color &&
          (i.selected_size ?? '') === size &&
          (i.personalization_text ?? '') === (personalization_text ?? '')
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stock_quantity, next[idx].quantity + quantity),
        };
        return next;
      }
      return [
        ...prev,
        {
          id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          product_id: product.id,
          product,
          quantity,
          selected_color: color,
          selected_size: size,
          personalization_text,
          custom_instructions,
          reference_image_url,
        },
      ];
    });
    setCartOpen(true);
  };

  const updateCartQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.id === cartItemId ? { ...i, quantity: Math.min(i.product.stock_quantity, quantity) } : i
      )
    );
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== cartItemId));
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  const toggleWishlist = (productId: string) => {
    const exists = wishlistIds.includes(productId);
    setWishlistIds((prev) => (exists ? prev.filter((id) => id !== productId) : [...prev, productId]));
    if (isSupabaseConfigured && supabase && user) {
      if (exists) {
        supabase.from('wishlists').delete().eq('user_id', user.id).eq('product_id', productId);
      } else {
        supabase.from('wishlists').upsert({ user_id: user.id, product_id: productId });
      }
    }
  };

  const applyCoupon = async (code: string) => {
    const res = await api.validateCoupon(code, subtotalInr);
    if (res.valid) {
      setAppliedCoupon({ code: code.trim().toUpperCase(), discountInr: res.discountInr });
    }
    return res;
  };

  const removeCoupon = () => setAppliedCoupon(null);

  return (
    <StoreContext.Provider
      value={{
        categories,
        products,
        settings,
        cart,
        wishlistIds,
        appliedCoupon,
        isCartOpen,
        isSearchOpen,
        quickViewProduct,
        subtotalInr,
        shippingInr,
        discountInr,
        totalInr,
        cartCount,
        loadingCatalog,
        setCartOpen,
        setSearchOpen,
        setQuickViewProduct,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        applyCoupon,
        removeCoupon,
        refreshCatalog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
