import { Gift, Truck } from "lucide-react";
import type { CartItem } from "@/lib/shopify";
import { formatCLP } from "@/lib/shopify";
import { getPromoState, isPromoActive } from "@/lib/promo";

export const PromoCartNotice = ({ items }: { items: CartItem[] }) => {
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

      {s.packs30x40 > 0 && (
        <div className="flex items-start gap-2">
          <Gift className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          <div>
            {s.freePacks30x40 > 0 && (
              <p className="font-medium">
                3x2 en 30x40: {s.freePacks30x40 === 1 ? "1 pack te sale gratis" : `${s.freePacks30x40} packs te salen gratis`} en el pago.
              </p>
            )}
            {s.missingFor3x2 > 0 && (
              <p>
                {s.missingFor3x2 === 1
                  ? "Agrega 1 pack más de 30x40 y te sale gratis (3x2)."
                  : "Lleva 3 packs de 30x40 y paga solo 2."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
