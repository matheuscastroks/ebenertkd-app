const CACHE_PREFIX = "ebenertkd-public-shell";
const CACHE_VERSION = `${CACHE_PREFIX}-v4`;
const OFFLINE_URL = "/offline.html";
const PUBLIC_ASSETS = [OFFLINE_URL];
const MANIFEST = "/manifest.webmanifest";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then(async (cache) => {
    await cache.addAll(PUBLIC_ASSETS);
    // The first visit runs outside SW control. Seed the public identity for offline.html.
    await cache.add(MANIFEST).catch(() => {});
  }));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Never serve a stale academy identity while the network is available.
  if (url.pathname === MANIFEST) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_VERSION);
      try {
        const response = await fetch(request);
        if (response.ok && !response.redirected && response.headers.get("Content-Type")?.includes("json")) {
          await cache.put(MANIFEST, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        return (await cache.match(MANIFEST)) ?? Response.error();
      }
    })());
    return;
  }

  if (PUBLIC_ASSETS.includes(url.pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)));
  }
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data?.json() ?? {};
  } catch {
    payload = {};
  }

  event.waitUntil(self.registration.showNotification(payload.title ?? "Ebener TKD", {
    body: payload.body ?? "Você tem um novo aviso no aplicativo.",
    icon: "/api/academia/icone?size=192",
    badge: "/api/academia/icone?size=96&badge=1",
    data: { url: payload.url ?? "/avisos" },
    tag: payload.tag,
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let resolved;
  try {
    resolved = new URL(event.notification.data?.url ?? "/avisos", self.location.origin);
  } catch {
    resolved = null;
  }
  // Nunca abre outra origem: payload inesperado cai em /avisos.
  const target = (resolved && resolved.origin === self.location.origin ? resolved : new URL("/avisos", self.location.origin)).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => client.url === target);
      return existing ? existing.focus() : self.clients.openWindow(target);
    })
  );
});
