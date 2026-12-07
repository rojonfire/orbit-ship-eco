/**
 * Eventos del sitio → API de Conversiones de Meta.
 *
 * El navegador (src/lib/metaPixel.ts) manda cada evento por el pixel y además
 * aquí, con el mismo event_id, para que Meta lo deduplique. Esto recupera los
 * eventos que el pixel pierde (bloqueadores, navegador de Instagram, clientes que
 * salen a WhatsApp antes de que cargue el pixel).
 *
 * Las compras, el inicio de pago y el pago NO pasan por aquí: los manda Shopify
 * (app Facebook & Instagram) desde su checkout.
 *
 * Privacidad: solo se aceptan eventos y campos de una lista fija. El correo llega
 * ya en hash SHA-256 desde el navegador; la IP y el user agent se toman de la
 * petición y solo se reenvían a Meta, no se guardan.
 *
 * Variables en Cloudflare Pages (producción):
 *   META_CAPI_TOKEN        secreto (Events Manager → pixel → Configuración → API de conversiones → Generar token de acceso)
 *   META_PIXEL_ID          texto, opcional (por defecto 920878330813899)
 *   META_TEST_EVENT_CODE   texto, opcional, solo mientras se prueba en "Probar eventos"; borrarlo después
 *
 * Sin META_CAPI_TOKEN la función responde 204 y no hace nada.
 */

interface Env {
  META_CAPI_TOKEN?: string;
  META_PIXEL_ID?: string;
  META_TEST_EVENT_CODE?: string;
}

const DEFAULT_PIXEL_ID = "920878330813899";
const GRAPH_VERSION = "v26.0";

const ALLOWED_EVENTS = new Set(["PageView", "ViewContent", "AddToCart", "Contact", "Lead"]);
const ALLOWED_HOSTS = new Set(["orbitabags.cl", "www.orbitabags.cl"]);

const SHA256_HEX = /^[a-f0-9]{64}$/;
const FBP_RE = /^fb\.\d\.\d{10,16}\.\d{1,20}$/;
const FBC_RE = /^fb\.\d\.\d{10,16}\.[A-Za-z0-9_-]{1,500}$/;
const EVENT_ID_RE = /^[A-Za-z0-9-]{8,64}$/;

interface IncomingEvent {
  event_name?: unknown;
  event_id?: unknown;
  event_source_url?: unknown;
  custom_data?: unknown;
  fbp?: unknown;
  fbc?: unknown;
  em?: unknown;
}

const str = (v: unknown, max = 500) =>
  typeof v === "string" && v.length > 0 && v.length <= max ? v : undefined;

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/** Solo los campos estándar de Meta que usa el sitio. */
export function sanitizeCustomData(raw: unknown) {
  if (!raw || typeof raw !== "object") return {};
  const d = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  const contentName = str(d.content_name, 200);
  if (contentName) out.content_name = contentName;
  const contentType = str(d.content_type, 50);
  if (contentType) out.content_type = contentType;
  const currency = str(d.currency, 3);
  if (currency) out.currency = currency;
  const value = num(d.value);
  if (value !== undefined) out.value = value;
  const numItems = num(d.num_items);
  if (numItems !== undefined) out.num_items = Math.round(numItems);

  if (Array.isArray(d.content_ids)) {
    const ids = d.content_ids.map((id) => str(id, 200)).filter(Boolean).slice(0, 20);
    if (ids.length) out.content_ids = ids;
  }
  if (Array.isArray(d.contents)) {
    const contents = d.contents
      .slice(0, 20)
      .map((c) => {
        if (!c || typeof c !== "object") return undefined;
        const item = c as Record<string, unknown>;
        const id = str(item.id, 200);
        if (!id) return undefined;
        const quantity = num(item.quantity);
        return { id, quantity: quantity !== undefined ? Math.round(quantity) : 1 };
      })
      .filter(Boolean);
    if (contents.length) out.contents = contents;
  }
  return out;
}

export function buildCapiEvent(body: IncomingEvent, ip: string | null, userAgent: string | null) {
  const eventName = str(body.event_name, 50);
  const eventId = str(body.event_id, 64);
  const sourceUrl = str(body.event_source_url, 2000);
  if (!eventName || !ALLOWED_EVENTS.has(eventName)) return null;
  if (!eventId || !EVENT_ID_RE.test(eventId)) return null;
  if (!sourceUrl) return null;

  let host: string;
  try {
    host = new URL(sourceUrl).hostname;
  } catch {
    return null;
  }
  if (!ALLOWED_HOSTS.has(host)) return null;

  const userData: Record<string, unknown> = {};
  if (ip) userData.client_ip_address = ip;
  if (userAgent) userData.client_user_agent = userAgent.slice(0, 500);
  const fbp = str(body.fbp, 100);
  if (fbp && FBP_RE.test(fbp)) userData.fbp = fbp;
  const fbc = str(body.fbc, 600);
  if (fbc && FBC_RE.test(fbc)) userData.fbc = fbc;
  const em = str(body.em, 64);
  if (em && SHA256_HEX.test(em)) userData.em = [em];

  return {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: eventId,
    action_source: "website",
    event_source_url: sourceUrl,
    user_data: userData,
    custom_data: sanitizeCustomData(body.custom_data),
  };
}

export const onRequestPost = async ({
  request,
  env,
  waitUntil,
}: {
  request: Request;
  env: Env;
  waitUntil: (promise: Promise<unknown>) => void;
}) => {
  if (!env.META_CAPI_TOKEN) return new Response(null, { status: 204 });

  let body: IncomingEvent;
  try {
    const text = await request.text();
    if (text.length > 10_000) return new Response(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }

  const event = buildCapiEvent(
    body,
    request.headers.get("CF-Connecting-IP"),
    request.headers.get("User-Agent"),
  );
  if (!event) return new Response(null, { status: 400 });

  const pixelId = env.META_PIXEL_ID || DEFAULT_PIXEL_ID;
  const payload: Record<string, unknown> = { data: [event] };
  if (env.META_TEST_EVENT_CODE) payload.test_event_code = env.META_TEST_EVENT_CODE;

  const send = fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(env.META_CAPI_TOKEN)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  )
    .then(async (res) => {
      if (!res.ok) console.error("Meta CAPI error", res.status, (await res.text()).slice(0, 500));
    })
    .catch((err) => console.error("Meta CAPI fetch failed", err));

  // Responder al tiro; el envío a Meta termina en segundo plano
  waitUntil(send);
  return new Response(null, { status: 202 });
};
