import { useState } from "react";
import { Bell, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { track } from "@/lib/analytics";
import { trackMeta } from "@/lib/metaPixel";

// Planilla antigua de avisos (se mantiene para no perder registros mientras se cambia).
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbznaIR6y_GuQICfGYXkAFNgvGxq7R2kQbVWx06cGQwC1R_zn4q_IBiCq6900IGGwsew/exec";
// Planilla "Avisos de stock" de Orbita: guarda la fila y manda un correo a
// orbitabagscontacto@gmail.com por cada aviso. Ver docs/avisos-stock-google-sheet.md.
// Se configura con la variable VITE_AVISO_STOCK_URL en Cloudflare Pages.
const AVISO_STOCK_URL = import.meta.env.VITE_AVISO_STOCK_URL as string | undefined;

interface NotifyMeModalProps {
  productName?: string;
  selectedColor?: string;
  selectedPack?: string;
  isCustom?: boolean;
  className?: string;
  /** Texto del botón. Por defecto "Avísame cuando esté disponible". */
  triggerLabel?: string;
  /** Por qué no está disponible: "sin_stock" (agotado real), "reservada" (solo personalizada) o
   *  "pausada" (color que por ahora no se vende personalizado). */
  motivo?: "sin_stock" | "reservada" | "pausada";
}

const NotifyMeModal = ({
  productName,
  selectedColor,
  selectedPack,
  isCustom,
  className,
  triggerLabel = "Avísame cuando esté disponible",
  motivo = "sin_stock",
}: NotifyMeModalProps) => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [novedades, setNovedades] = useState(false);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      const body = JSON.stringify({
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        product: productName || "General",
        color: selectedColor || "",
        pack: selectedPack || "",
        personalizada: isCustom ? "Sí" : "No",
        motivo,
        novedades: novedades ? "Sí" : "No",
        comment: comment.trim(),
        page: window.location.href,
      });
      // text/plain evita el preflight CORS; Apps Script lee igual el cuerpo como JSON.
      const urls = [AVISO_STOCK_URL, GOOGLE_SCRIPT_URL].filter(Boolean) as string[];
      await Promise.all(
        urls.map((url) =>
          fetch(url, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body,
          })
        )
      );

      track("stock_notify_requested", {
        product: productName || "General",
        color: selectedColor || "",
        personalizada: isCustom,
        motivo,
        dejo_whatsapp: whatsapp.trim() !== "",
      });
      trackMeta("Lead", { content_name: productName || "General" }, { email });
      setSubmitted(true);
      toast.success(motivo === "pausada" ? "¡Te avisaremos cuando vuelvan!" : "¡Te avisaremos cuando haya stock!", {
        position: "top-center",
      });

      setTimeout(() => {
        setOpen(false);
        setSubmitted(false);
        setEmail("");
        setWhatsapp("");
        setNovedades(false);
        setComment("");
      }, 2000);
    } catch {
      toast.error("Error al registrar. Intenta de nuevo.", {
        position: "top-center",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className={`border-primary text-primary hover:bg-primary hover:text-primary-foreground ${className}`}
        >
          <Bell className="w-4 h-4 mr-2" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {submitted ? "¡Listo!" : motivo === "reservada" ? "Avísame cuando lleguen" : motivo === "pausada" ? "Avísame cuando vuelvan" : "Avísame cuando haya stock"}
          </DialogTitle>
          <DialogDescription>
            {submitted
              ? "Te notificaremos apenas tengamos disponibilidad."
              : motivo === "reservada"
                ? `Las ${selectedColor ? selectedColor.toLowerCase() + "s" : ""} que quedan de ${productName ? `"${productName}"` : "este producto"} son solo para bolsas personalizadas. Déjanos tu correo y te avisamos apenas vuelvan las lisas.`
                : motivo === "pausada"
                  ? `Déjanos tu correo y te avisamos apenas volvamos a vender ${productName ? `"${productName}"` : "este producto"} en ${selectedColor?.toLowerCase() ?? "este color"} con tu logo.`
                : `Déjanos tu email y te avisaremos cuando ${productName ? `"${productName}"` : "este producto"} esté disponible.`}
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="flex flex-col items-center py-6">
            <CheckCircle className="w-12 h-12 text-primary mb-3" />
            <p className="text-sm text-muted-foreground">Revisa tu bandeja pronto 🌱</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
            <Input
              type="tel"
              inputMode="tel"
              placeholder="WhatsApp (opcional) +56 9 ..."
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />

            {(selectedColor || selectedPack) && (
              <div className="flex gap-2 text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
                {selectedColor && <span>Color: <strong>{selectedColor}</strong></span>}
                {selectedColor && selectedPack && <span>·</span>}
                {selectedPack && <span>Pack: <strong>{selectedPack}</strong></span>}
                {isCustom && <span>· <strong>Personalizada</strong></span>}
              </div>
            )}

            <textarea
              placeholder="Comentario (opcional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-none"
            />
            <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={novedades}
                onChange={(e) => setNovedades(e.target.checked)}
                className="mt-0.5 w-4 h-4"
              />
              <span>También quiero recibir descuentos y novedades de Orbita Bags.</span>
            </label>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Registrando...
                </>
              ) : (
                "Notifícame"
              )}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              {novedades
                ? "Te avisaremos del stock y de novedades. Te puedes dar de baja cuando quieras."
                : "Solo usaremos tus datos para avisarte del stock. Sin spam."}
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NotifyMeModal;
