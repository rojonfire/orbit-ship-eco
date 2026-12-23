import type { CartItem } from "@/lib/shopify";

// Variantes que la web NO vende en versión lisa (con diseño Orbita Bags) porque el stock que
// queda se reserva para bolsas personalizadas.
//
// Por qué se hace aquí y no en Shopify: las personalizadas son "Paquetes" de Shopify que
// descuentan del mismo inventario que la bolsa lisa (SKU BOLSA-50x60-NG-100). Si se deja la
// lisa en 0 en Shopify, la personalizada también queda agotada. Así que Shopify sigue con el
// stock real y la web solo deja de ofrecer la versión lisa.
//
// Para volver a vender la lisa (cuando llegue reposición), borra la línea correspondiente.
export interface StockReservado {
  handle: string;
  color: string;
  /** Texto corto para el aviso, p. ej. "50x60 negra" */
  label: string;
}

export const RESERVADAS_PARA_PERSONALIZADAS: StockReservado[] = [
  // 2026-12-11: quedan ~300 bolsas (3 packs) y se guardan para personalizadas
  { handle: "bolsa-biodegradable-50x60-cm", color: "Negra", label: "50x60 negra" },
];

export const getReservaPersonalizada = (handle?: string | null, color?: string | null) =>
  RESERVADAS_PARA_PERSONALIZADAS.find((r) => r.handle === handle && r.color === color) ?? null;

const isPersonalizadaLine = (item: CartItem) =>
  item.lineAttributes?.some((a) => a.key === "Tipo" && a.value === "Personalizada") ?? false;

/** Una línea lisa de una variante reservada (quedó en un carrito guardado de antes). */
export const isReservedLisaItem = (item: CartItem) => {
  if (isPersonalizadaLine(item)) return false;
  const color = item.selectedOptions.find((o) => o.name === "Color")?.value;
  return getReservaPersonalizada(item.product.node.handle, color) !== null;
};

// Colores de bolsa que por ahora NO se venden personalizados (con logo del cliente), en
// ninguna medida. La versión lisa de esos colores se sigue vendiendo normal.
//
// Es una pausa solo de la web: en Shopify los productos siguen activos, así que los pedidos
// manuales y por WhatsApp hay que cuidarlos a mano.
//
// Para volver a venderlas, deja la lista vacía: []. Los textos de la web vuelven solos; revisa
// también public/llms.txt.
export const COLORES_PERSONALIZADA_PAUSADOS: string[] = [
  "Blanca", // 2026-12-22: pausada por la imprenta, sin fecha de vuelta
];

export const isPersonalizadaPausada = (color?: string | null) =>
  !!color && COLORES_PERSONALIZADA_PAUSADOS.includes(color);

/** Una personalizada de un color pausado (quedó en un carrito guardado de antes). */
export const isPausedPersonalizadaItem = (item: CartItem) =>
  isPersonalizadaLine(item) &&
  isPersonalizadaPausada(item.selectedOptions.find((o) => o.name === "Color")?.value);
