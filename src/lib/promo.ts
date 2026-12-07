import type { CartItem } from "@/lib/shopify";

// Promo de Navidad 2026. Los descuentos viven en Shopify como descuentos
// automáticos ("Envío gratis desde $70.000" y "Navidad: 20x30 de regalo
// comprando 30x40"), así que el checkout los aplica solo. Esto solo avisa en la web.
export const PROMO_ENDS_AT = new Date("2026-12-31T23:30:00-03:00");
export const FREE_SHIPPING_MIN = 70000;
export const GIFT_MIN_30X40 = 30000;
export const GIFT_PRODUCT_TITLE = "Bolsa Biodegradable 20x30 cm";
export const GIFT_PRODUCT_PATH = "/shop/bolsa-biodegradable-20x30-cm";

export const isPromoActive = (now: Date = new Date()) => now < PROMO_ENDS_AT;

const lineTotal = (item: CartItem) => parseFloat(item.price.amount) * item.quantity;

export function getPromoState(items: CartItem[]) {
  const subtotal = items.reduce((s, i) => s + lineTotal(i), 0);
  const subtotal30x40 = items
    .filter(i => {
      const t = i.product.node.title;
      return t.includes("30x40") && !/personalizada/i.test(t);
    })
    .reduce((s, i) => s + lineTotal(i), 0);
  const hasGiftItem = items.some(i => i.product.node.title.trim() === GIFT_PRODUCT_TITLE);

  return {
    subtotal,
    freeShipping: subtotal >= FREE_SHIPPING_MIN,
    missingForFreeShipping: Math.max(0, FREE_SHIPPING_MIN - subtotal),
    freeShippingProgress: Math.min(1, subtotal / FREE_SHIPPING_MIN),
    giftUnlocked: subtotal30x40 >= GIFT_MIN_30X40,
    has30x40: subtotal30x40 > 0,
    hasGiftItem,
  };
}
