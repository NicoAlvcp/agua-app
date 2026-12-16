// "Toque" manual: el teléfono que pulsa el botón manda el aviso de agua
// a los DEMÁS teléfonos (no a sí mismo), con la palabra que elija.
// Lo llama la app (botón), no el reloj. Solo un dispositivo ya registrado
// puede usarlo (se identifica con su propio endpoint en "from").
import webpush from "web-push";
import { list } from "@vercel/blob";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method" });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const from = (body.from || "").toString();
  let word = (body.word || "").toString().trim().replace(/[\r\n]+/g, " ").slice(0, 30);
  if (!word) word = "malcriada";

  if (!from) {
    res.status(400).json({ error: "activa_primero" });
    return;
  }

  webpush.setVapidDetails(
    "https://hora-de-tomar-agua.vercel.app",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const payload = JSON.stringify({
    title: "💧 Es hora de tomar agua",
    body: `¡Es hora de tomar agua ${word}! 😊`,
  });

  const now = Date.now();
  const targets = [];
  let known = false;
  let cursor;
  do {
    const page = await list({ prefix: "subs/", cursor, limit: 1000 });
    cursor = page.hasMore ? page.cursor : undefined;
    for (const blob of page.blobs) {
      try {
        const rec = await (await fetch(`${blob.url}?t=${now}`, { cache: "no-store" })).json();
        const ep = rec.subscription && rec.subscription.endpoint;
        if (!ep) continue;
        if (ep === from) { known = true; continue; } // no enviarse a sí mismo
        targets.push(rec.subscription);
      } catch {}
    }
  } while (cursor);

  // Solo dispositivos registrados pueden usar el botón
  if (!known) {
    res.status(403).json({ error: "no_registrado" });
    return;
  }

  let sent = 0, failed = 0;
  for (const sub of targets) {
    try {
      await webpush.sendNotification(sub, payload, { TTL: 3600, urgency: "high" });
      sent++;
    } catch {
      failed++;
    }
  }

  res.status(200).json({ sent, failed, word });
}
