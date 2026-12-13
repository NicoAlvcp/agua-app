// Service worker: permite instalar la app y mostrar notificaciones en Android.
const CACHE = "agua-v3";
const FILES = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/gluc.mp3", "/gluc.ogg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Aviso que llega del servidor cada 2 horas (aunque la app esté cerrada).
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  // Si la app está abierta, que suene el gluc en la página.
  self.clients.matchAll({ type: "window", includeUncontrolled: true })
    .then((list) => list.forEach((c) => c.postMessage({ type: "agua" })));
  e.waitUntil(
    self.registration.showNotification(d.title || "💧 Es hora de tomar agua", {
      body: d.body || "Es hora de tomar agua",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: "agua",
      renotify: true,
      requireInteraction: true,
      vibrate: [300, 150, 300, 150, 300],
    })
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request).then((r) => r || caches.match("/")))
  );
});

// Al tocar la notificación, abre (o enfoca) la app.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) return c.focus(); }
      return self.clients.openWindow("/");
    })
  );
});
