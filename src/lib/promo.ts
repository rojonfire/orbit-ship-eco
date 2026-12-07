import type { CartItem } from "@/lib/shopify";

// Promo de Navidad 2026. Los descuentos viven en Shopify como descuentos
// automáticos ("Envío gratis desde $70.000" y "Navidad: 3x2 en bolsas 30x40"),
// así que el checkout los aplica solo. Esto solo avisa en la web.
export const PROMO_ENDS_AT = new Date("2026-12-31T23:30:00-03:00");
export const FREE_SHIPPING_MIN = 70000;
// El 3x2 aplica solo al pack de 100 (no a los packs de 300/500/1000).
export const THREE_FOR_TWO_TITLE = "Bolsa Biodegradable 30x40 cm";
export const THREE_FOR_TWO_HANDLE = "bolsa-biodegradable-30x40-cm";

export const isPromoActive = (now: Date = new Date()) => now < PROMO_ENDS_AT;

const lineTotal = (item: CartItem) => parseFloat(item.price.amount) * item.quantity;

export function getPromoState(items: CartItem[]) {
  const subtotal = items.reduce((s, i) => s + lineTotal(i), 0);
  const packs30x40 = items
    .filter(i => i.product.node.title.trim() === THREE_FOR_TWO_TITLE)
    .reduce((s, i) => s + i.quantity, 0);

  return {
    subtotal,
    freeShipping: subtotal >= FREE_SHIPPING_MIN,
    missingForFreeShipping: Math.max(0, FREE_SHIPPING_MIN - subtotal),
    freeShippingProgress: Math.min(1, subtotal / FREE_SHIPPING_MIN),
    packs30x40,
    freePacks30x40: Math.floor(packs30x40 / 3),
    // Cuántos packs faltan para el próximo gratis (0 si justo calza)
    missingFor3x2: packs30x40 > 0 ? (3 - (packs30x40 % 3)) % 3 : 0,
  };
}
