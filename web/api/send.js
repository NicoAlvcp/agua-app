// Envía el aviso "Es hora de tomar agua + apodo" a todos los móviles suscritos.
// Lo llama el reloj de GitHub cada 2 horas. Salta la noche (00:00–06:59, hora local de cada móvil).
import webpush from "web-push";
import { list, del } from "@vercel/blob";

const APODOS = ["cupcake","pastelito","mayonesa","pan con mermelada","pizza","donut","brownie","galleta","magdalena","croissant","churro","flan","gelatina","helado","paleta","chocolatina","bombón","caramelo","malvavisco","algodón de azúcar","tarta de queso","tiramisú","macarrón","profiterol","éclair","waffle","panqueque","tostada francesa","cinnamon roll","strudel","empanada","taco","quesadilla","burrito","nacho","hamburguesa","hot dog","papa frita","aro de cebolla","pretzel","palomita","nugget","sushi","ramen","dumpling","spaghetti","lasaña","ravioli","ñoqui","canelón","arroz con leche","natilla","crema catalana","pudín","merengue","bizcocho","ponqué","rollo de canela","palmerita","oreja","alfajor","turrón","mazapán","polvorón","roscón","empanadita","pan de yuca","arepa","buñuelo","tequeño","croqueta","samosa","spring roll","gyoza","bao","cheesecake","mousse","parfait","banana split","milkshake","frappé","smoothie","batido","granizado","raspado","gomita","chicle","toffee","fudge","praliné","trufa","ganache","crepe","blini","scone","muffin","bagel","focaccia","baguette","ciabatta","pan dulce","concha","cuernito","mantecada","gofre","tarta","pay","quiche","panettone","macaron","canutillo","melindro","suspiro","nube","dulce de leche"];

const NOCHE_DESDE = 0; // 00:00
const NOCHE_HASTA = 7; // hasta las 06:59

function horaLocal(tz) {
  const h = parseInt(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date()), 10);
  return h % 24;
}

export default async function handler(req, res) {
  if ((req.headers.authorization || "") !== `Bearer ${process.env.CRON_SECRET}`) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  const force = req.query && req.query.force === "1";

  webpush.setVapidDetails(
    "https://hora-de-tomar-agua.vercel.app",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const resumen = { total: 0, sent: 0, night: 0, removed: 0, failed: 0 };
  let cursor;
  do {
    const page = await list({ prefix: "subs/", cursor, limit: 1000 });
    cursor = page.hasMore ? page.cursor : undefined;

    for (const blob of page.blobs) {
      resumen.total++;
      let rec;
      try {
        rec = await (await fetch(`${blob.url}?t=${Date.now()}`, { cache: "no-store" })).json();
      } catch {
        resumen.failed++;
        continue;
      }
      const h = horaLocal(rec.tz || "UTC");
      if (!force && h >= NOCHE_DESDE && h < NOCHE_HASTA) {
        resumen.night++;
        continue;
      }
      const apodo = APODOS[Math.floor(Math.random() * APODOS.length)];
      const payload = JSON.stringify({
        title: "💧 Es hora de tomar agua",
        body: `¡Es hora de tomar agua ${apodo}! 😊`,
      });
      try {
        await webpush.sendNotification(rec.subscription, payload, { TTL: 3600, urgency: "high" });
        resumen.sent++;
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
