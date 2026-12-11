# Planilla de avisos de stock ("Avísame cuando lleguen")

Cada vez que alguien deja su correo en "Avísame cuando lleguen", el sitio manda los datos a un
Apps Script. El script guarda una fila en la planilla **y manda un correo a
orbitabagscontacto@gmail.com** con el aviso, para que Orbita se entere al tiro (y pueda
escribirle por WhatsApp si dejó su número).

```
Cliente deja su correo en la web
        ↓
Apps Script → fila en "Avisos de stock" + correo a orbitabagscontacto@gmail.com
```

## 1. La planilla

Con la cuenta **orbitabagscontacto@gmail.com**, crea una planilla nueva llamada
"Avisos de stock". No hace falta escribir encabezados: el script los pone solo.

## 2. El Apps Script

En la planilla: **Extensiones → Apps Script**. Borra todo y pega esto:

```javascript
const AVISAR_A = 'orbitabagscontacto@gmail.com';
const ENCABEZADOS = ['Fecha', 'Correo', 'WhatsApp', 'Producto', 'Color', 'Pack', 'Motivo',
  'Acepta novedades', 'Comentario', 'Página', 'Avisado'];

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (hoja.getLastRow() === 0) hoja.appendRow(ENCABEZADOS);

  hoja.appendRow([
    new Date(), d.email || '', d.whatsapp || '', d.product || '', d.color || '',
    d.pack || '', d.motivo === 'reservada' ? 'Solo personalizada' : 'Sin stock',
    d.novedades || 'No', d.comment || '', d.page || '', '',
  ]);

  const asunto = 'Aviso de stock: ' + (d.product || 'producto') + (d.color ? ' ' + d.color : '');
  const cuerpo = [
    'Alguien quiere que le avisemos cuando vuelva un producto.',
    '',
    'Correo: ' + (d.email || '-'),
    'WhatsApp: ' + (d.whatsapp || '-'),
    'Producto: ' + (d.product || '-') + ' / ' + (d.color || '-') + ' / ' + (d.pack || '-'),
    'Motivo: ' + (d.motivo === 'reservada' ? 'la lisa está reservada para personalizadas' : 'sin stock'),
    'Acepta novedades: ' + (d.novedades || 'No'),
    'Comentario: ' + (d.comment || '-'),
    '',
    'Idea: si dejó WhatsApp, escríbele hoy y ofrécele la personalizada o la blanca.',
    'Planilla: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
  ].join('\n');
  MailApp.sendEmail({ to: AVISAR_A, subject: asunto, body: cuerpo, replyTo: d.email || AVISAR_A });

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

## 3. Publicarlo

1. **Implementar → Nueva implementación → tipo "Aplicación web"**.
2. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**.
3. Autoriza los permisos (planilla y enviar correo).
4. Copia la URL que termina en `/exec`.

## 4. Conectarlo al sitio

En Cloudflare Pages → orbitabags → Configuración → Variables de entorno (Producción), agrega
`VITE_AVISO_STOCK_URL` con esa URL y vuelve a desplegar. (O pásale la URL a Claude y la deja
en el código.)

Mientras no esté configurada, los avisos siguen llegando solo a la planilla antigua
(`GOOGLE_SCRIPT_URL` en `src/components/NotifyMeModal.tsx`), sin correo.

## Qué variantes están reservadas

Se configuran en `src/lib/reservas.ts`. Para volver a vender una bolsa lisa, borra su línea.
