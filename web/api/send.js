// Envía el aviso "¡Es hora de tomar agua + apodo! 😊" a los móviles suscritos.
// El reloj de GitHub lo llama cada 15 min, pero aquí controlamos que a cada
// móvil solo le llegue cada ~2 horas, y que no suene de noche (00:00–06:59
// hora local de cada móvil). Así, aunque GitHub se salte intentos, el aviso
// llega igual cada 2 horas.
import webpush from "web-push";
import { list, del, put } from "@vercel/blob";
import crypto from "node:crypto";

const APODOS = ["cupcake","pastelito","mayonesa","pan con mermelada","pizza","donut","brownie","galleta","magdalena","croissant","churro","flan","gelatina","helado","paleta","chocolatina","bombón","caramelo","malvavisco","algodón de azúcar","tarta de queso","tiramisú","macarrón","profiterol","éclair","waffle","panqueque","tostada francesa","cinnamon roll","strudel","empanada","taco","quesadilla","burrito","nacho","hamburguesa","hot dog","papa frita","aro de cebolla","pretzel","palomita","nugget","sushi","ramen","dumpling","spaghetti","lasaña","ravioli","ñoqui","canelón","arroz con leche","natilla","crema catalana","pudín","merengue","bizcocho","ponqué","rollo de canela","palmerita","oreja","alfajor","turrón","mazapán","polvorón","roscón","empanadita","pan de yuca","arepa","buñuelo","tequeño","croqueta","samosa","spring roll","gyoza","bao","cheesecake","mousse","parfait","banana split","milkshake","frappé","smoothie","batido","granizado","raspado","gomita","chicle","toffee","fudge","praliné","trufa","ganache","crepe","blini","scone","muffin","bagel","focaccia","baguette","ciabatta","pan dulce","concha","cuernito","mantecada","gofre","tarta","pay","quiche","panettone","macaron","canutillo","melindro","suspiro","nube","dulce de leche"];

const NOCHE_DESDE = 0; // 00:00
const NOCHE_HASTA = 7; // hasta las 06:59
const MIN_GAP_MS = 115 * 60 * 1000; // ~2 horas entre avisos por móvil

function horaLocal(tz) {
  const h = parseInt(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date()), 10);
  return h % 24;
}

function idFor(endpoint) {
  return crypto.createHash("sha256").update(endpoint).digest("hex").slice(0, 40);
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.authorization || "";
  const key = (req.query && req.query.key) || "";
  if (auth !== `Bearer ${secret}` && key !== secret) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  const force = req.query && req.query.force === "1";
  const now = Date.now();

  // Consulta de solo lectura: ?list=1 devuelve los dispositivos suscritos
  // (tipo, zona horaria, cuándo se instaló, último aviso), sin enviar nada.
  if (req.query && req.query.list === "1") {
    const devices = [];
    let c;
    do {
      const page = await list({ prefix: "subs/", cursor: c, limit: 1000 });
      c = page.hasMore ? page.cursor : undefined;
      for (const blob of page.blobs) {
        try {
          const rec = await (await fetch(`${blob.url}?t=${now}`, { cache: "no-store" })).json();
          const ep = (rec.subscription && rec.subscription.endpoint) || "";
          let tipo = "Desconocido";
          if (/apple\.com/.test(ep)) tipo = "Apple (iPhone/Safari)";
          else if (/googleapis\.com/.test(ep)) tipo = "Android / Chrome";
          else if (/mozilla|mozaws/.test(ep)) tipo = "Firefox";
          else if (/windows\.com/.test(ep)) tipo = "Windows";
          devices.push({
            tipo,
            tz: rec.tz || "?",
            instalado: rec.createdAt || null,
            ultimoAviso: rec.lastSentAt || null,
            horasDesdeUltimo: rec.lastSentAt ? Math.round((now - rec.lastSentAt) / 3600000 * 10) / 10 : null,
          });
        } catch {}
      }
    } while (c);
    res.status(200).json({ total: devices.length, devices });
    return;
  }

  webpush.setVapidDetails(
    "https://hora-de-tomar-agua.vercel.app",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const resumen = { total: 0, sent: 0, waiting: 0, night: 0, removed: 0, failed: 0 };
  let cursor;
  do {
    const page = await list({ prefix: "subs/", cursor, limit: 1000 });
    cursor = page.hasMore ? page.cursor : undefined;

    for (const blob of page.blobs) {
      resumen.total++;
      let rec;
      try {
        rec = await (await fetch(`${blob.url}?t=${now}`, { cache: "no-store" })).json();
      } catch {
        resumen.failed++;
        continue;
      }

      const h = horaLocal(rec.tz || "UTC");
      if (!force && h >= NOCHE_DESDE && h < NOCHE_HASTA) {
        resumen.night++;
        continue;
      }
      if (!force && now - (rec.lastSentAt || 0) < MIN_GAP_MS) {
        resumen.waiting++;
        continue;
      }

      const apodo = APODOS[Math.floor(Math.random() * APODOS.length)];
      const customBody = (req.query && req.query.msg) || "";
      const customTitle = (req.query && req.query.title) || "";
      const payload = JSON.stringify({
        title: customTitle || "💧 Es hora de tomar agua",
        body: customBody || `¡Es hora de tomar agua ${apodo}! 😊`,
      });
      try {
        await webpush.sendNotification(rec.subscription, payload, { TTL: 3600, urgency: "high" });
        resumen.sent++;
        rec.lastSentAt = now;
        try {
          await put(`subs/${idFor(rec.subscription.endpoint)}.json`, JSON.stringify(rec), {
            access: "public",
            addRandomSuffix: false,
            allowOverwrite: true,
            contentType: "application/json",
            cacheControlMaxAge: 60,
          });
        } catch (e) {}
      } catch (err) {
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          await del(blob.url);
          resumen.removed++;
        } else {
          resumen.failed++;
          console.error("push error", err && err.statusCode, err && err.body);
        }
      }
    }
  } while (cursor);

  res.status(200).json(resumen);
}
