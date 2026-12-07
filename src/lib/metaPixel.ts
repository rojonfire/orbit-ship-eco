/**
 * Eventos de Meta (Pixel + API de Conversiones).
 *
 * Cada evento se manda dos veces con el mismo eventID:
 *  1. por el navegador (fbq), y
 *  2. por el servidor (/api/meta-event → API de Conversiones),
 * y Meta los deduplica. Así el evento llega aunque el pixel todavía no haya
 * cargado, el cliente tenga bloqueador o esté en el navegador de Instagram.
 *
 * Privacidad: al servidor solo viajan identificadores de Meta (_fbp/_fbc), la URL
 * y los datos del evento. El correo, cuando existe, se normaliza y se convierte en
 * hash SHA-256 aquí mismo; nunca sale en texto plano hacia Meta.
 *
 * Las compras, el inicio de pago y el pago los manda Shopify (app Facebook &
 * Instagram) desde su checkout, por eso no pasan por aquí.
 */

type FbqFn = (...args: unknown[]) => void;

/** Eventos que también se mandan por servidor. */
const SERVER_EVENTS = new Set(["PageView", "ViewContent", "AddToCart", "Contact", "Lead"]);

const COOKIE_MAX_AGE = 60 * 60 * 24 * 90; // 90 días, como el pixel

function getFbq(): FbqFn | undefined {
  return (window as Window & { fbq?: FbqFn }).fbq;
}

function readCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

export function newEventId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * _fbp y _fbc con el formato de Meta. Si el pixel aún no los creó, los crea
 * (el pixel reutiliza los existentes), para que navegador y servidor compartan
 * el mismo identificador desde el primer evento.
 */
function getMetaIds(): { fbp?: string; fbc?: string } {
  let fbp = readCookie("_fbp");
  if (!fbp) {
    fbp = `fb.1.${Date.now()}.${Math.floor(Math.random() * 1e10)}`;
    writeCookie("_fbp", fbp);
  }
  let fbc = readCookie("_fbc");
  const fbclid = new URLSearchParams(window.location.search).get("fbclid");
  if (fbclid && (!fbc || !fbc.endsWith(`.${fbclid}`))) {
    fbc = `fb.1.${Date.now()}.${fbclid}`;
    writeCookie("_fbc", fbc);
  }
  return { fbp, fbc };
}

/** Correo normalizado (minúsculas, sin espacios) en SHA-256 hex. */
export async function hashEmail(email: string): Promise<string | undefined> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !crypto?.subtle) return undefined;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function sendToServer(body: Record<string, unknown>) {
  const json = JSON.stringify(body);
  try {
    // sendBeacon sobrevive a que el cliente salga a WhatsApp o al checkout
    if (navigator.sendBeacon?.(
      "/api/meta-event",
      new Blob([json], { type: "application/json" }),
    )) return;
  } catch {
    /* sigue con fetch */
  }
  fetch("/api/meta-event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: json,
    keepalive: true,
  }).catch(() => {});
}

interface TrackOptions {
  /** Evento personalizado (trackCustom). Solo navegador. */
  custom?: boolean;
  /** Usar este eventID (por ejemplo el PageView inicial que crea index.html). */
  eventId?: string;
  /** Correo en texto plano; se convierte en hash antes de salir. */
  email?: string;
  /** No mandar por navegador (porque ya lo mandó index.html). */
  serverOnly?: boolean;
}

export function trackMeta(
  eventName: string,
  params: Record<string, unknown> = {},
  options: TrackOptions = {},
) {
  if (typeof window === "undefined") return;
  const eventId = options.eventId ?? newEventId();

  if (!options.serverOnly) {
    const fbq = getFbq();
    if (typeof fbq === "function") {
      fbq(options.custom ? "trackCustom" : "track", eventName, params, { eventID: eventId });
    }
  }

  if (options.custom || !SERVER_EVENTS.has(eventName)) return;

  const send = (emailHash?: string) =>
    sendToServer({
      event_name: eventName,
      event_id: eventId,
      event_source_url: window.location.href,
      custom_data: params,
      ...getMetaIds(),
      ...(emailHash ? { em: emailHash } : {}),
    });

  if (options.email) {
    hashEmail(options.email).then(send, () => send());
  } else {
    send();
  }
}
