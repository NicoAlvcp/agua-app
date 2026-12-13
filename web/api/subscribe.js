// Guarda (o borra) la suscripción push de un móvil.
import { put, del, list } from "@vercel/blob";
import crypto from "node:crypto";

function idFor(endpoint) {
  return crypto.createHash("sha256").update(endpoint).digest("hex").slice(0, 40);
}

export default async function handler(req, res) {
  if (req.method !== "POST" && req.method !== "DELETE") {
    res.status(405).json({ error: "method" });
    return;
  }
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const sub = body.subscription;
  if (!sub || typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://")) {
    res.status(400).json({ error: "subscription" });
    return;
  }
  const path = `subs/${idFor(sub.endpoint)}.json`;

  if (req.method === "DELETE") {
    const { blobs } = await list({ prefix: path });
    if (blobs.length) await del(blobs.map((b) => b.url));
    res.status(200).json({ ok: true, removed: blobs.length });
    return;
  }

  let tz = typeof body.tz === "string" ? body.tz : "UTC";
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { tz = "UTC"; }

  await put(path, JSON.stringify({ subscription: sub, tz, createdAt: Date.now() }), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
  res.status(200).json({ ok: true });
}
