import { Link } from "react-router-dom";
import { Gift, Truck } from "lucide-react";
import type { CartItem } from "@/lib/shopify";
import { formatCLP } from "@/lib/shopify";
import { GIFT_PRODUCT_PATH, getPromoState, isPromoActive } from "@/lib/promo";

export const PromoCartNotice = ({ items, onNavigate }: { items: CartItem[]; onNavigate?: () => void }) => {
  if (!isPromoActive() || items.length === 0) return null;
  const s = getPromoState(items);

  return (
    <div className="space-y-2 rounded-lg bg-primary/10 p-3 text-sm" aria-live="polite">
      <div className="flex items-start gap-2">
        <Truck className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
        <div className="flex-1">
          {s.freeShipping ? (
            <p className="font-medium">¡Tienes envío gratis! Se descuenta en el pago.</p>
          ) : (
            <p>
              Te faltan <span className="font-semibold">{formatCLP(s.missingForFreeShipping)}</span> para envío gratis.
            </p>
          )}
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-background">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${s.freeShippingProgress * 100}%` }} />
          </div>
        </div>
      </div>

      {!s.giftUnlocked && s.has30x40 && (
        <div className="flex items-start gap-2">
          <Gift className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          <p>Agrega otro pack de 30x40 y te regalamos 100 bolsas 20x30.</p>
        </div>
      )}

      {s.giftUnlocked && (
        <div className="flex items-start gap-2">
          <Gift className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          {s.hasGiftItem ? (
            <p className="font-medium">Tu pack de 100 bolsas 20x30 sale gratis en el pago.</p>
          ) : (
            <p>
              Te ganaste un pack de 100 bolsas 20x30 de regalo.{" "}
              <Link to={GIFT_PRODUCT_PATH} onClick={onNavigate} className="font-semibold underline">
                Agrégalo al carrito
              </Link>{" "}
              y se descuenta en el pago.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
