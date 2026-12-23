import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CartItem, createStorefrontCheckout } from '@/lib/shopify';
import { InvoiceData, toCartAttributes } from '@/lib/invoice';
import { getAnalyticsDeviceId } from '@/lib/analytics';
import { getOrigin } from '@/lib/attribution';
import { isPausedPersonalizadaItem, isReservedLisaItem } from '@/lib/reservas';

interface CartStore {
  items: CartItem[];
  cartId: string | null;
  checkoutUrl: string | null;
  isLoading: boolean;
  invoiceData: InvoiceData | null;

  // Actions
  addItem: (item: CartItem) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  setCartId: (cartId: string) => void;
  setCheckoutUrl: (url: string) => void;
  setLoading: (loading: boolean) => void;
  setInvoiceData: (data: InvoiceData | null) => void;
  createCheckout: () => Promise<void>;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      cartId: null,
      checkoutUrl: null,
      isLoading: false,
      invoiceData: null,

      addItem: (item) => {
        const { items } = get();
        const existingItem = items.find(i => i.variantId === item.variantId);
        
        if (existingItem) {
          set({
            items: items.map(i =>
              i.variantId === item.variantId
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            )
          });
        } else {
          set({ items: [...items, item] });
        }
      },

      updateQuantity: (variantId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(variantId);
          return;
        }
        
        set({
          items: get().items.map(item =>
            item.variantId === variantId ? { ...item, quantity } : item
          )
        });
      },

      removeItem: (variantId) => {
        set({
          items: get().items.filter(item => item.variantId !== variantId)
        });
      },

      clearCart: () => {
        set({ items: [], cartId: null, checkoutUrl: null, invoiceData: null });
      },

      setCartId: (cartId) => set({ cartId }),
      setCheckoutUrl: (checkoutUrl) => set({ checkoutUrl }),
      setLoading: (isLoading) => set({ isLoading }),
      setInvoiceData: (invoiceData) => set({ invoiceData }),

      createCheckout: async () => {
        const { items, invoiceData, setLoading, setCheckoutUrl } = get();
        if (items.length === 0) return;

        setLoading(true);
        try {
          const attributes = invoiceData ? toCartAttributes(invoiceData) : [];
          const deviceId = getAnalyticsDeviceId();
          // El "_" inicial lo oculta en el checkout; lo lee el webhook de compra
          if (deviceId) attributes.push({ key: '_op_device_id', value: deviceId });
          attributes.push({ key: 'Origen', value: getOrigin() });
          const checkoutUrl = await createStorefrontCheckout(items, attributes);
          setCheckoutUrl(checkoutUrl);
        } catch (error) {
          console.error('Failed to create checkout:', error);
        } finally {
          setLoading(false);
        }
      }
    }),
    {
      name: 'orbita-cart',
      storage: createJSONStorage(() => localStorage),
      // Si alguien dejó en su carrito una bolsa lisa que ahora está reservada para
      // personalizadas, o una personalizada de un color pausado (ver src/lib/reservas.ts), se
      // saca al cargar para que no llegue al pago.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<CartStore>;
        return {
          ...current,
          ...saved,
          items: (saved.items ?? []).filter((i) => !isReservedLisaItem(i) && !isPausedPersonalizadaItem(i)),
        };
      },
    }
  )
);
