const C = "tro-og-livsstil-v2";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== "tl-badge").map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.searchParams.has("r")) { e.respondWith(fetch(e.request).then(r => { const k = new Request(u.origin + u.pathname); caches.open(C).then(c => c.put(k, r.clone())); return r; })); return; }
  const key = new Request(u.origin + u.pathname + (u.search.includes("vis=") ? "" : ""));
  e.respondWith(caches.open(C).then(c => c.match(key).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});

// ── Varsel fra Kjetil (pt_push.py / push-kunder.sql) ──
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  const title = d.title || "Ny melding";
  const opts = { body: d.body || "Kjetil har sendt deg en melding", icon: "ikon-192.png", badge: "ikon-192.png", tag: d.tag || "kjetil-melding", renotify: true, data: { url: d.url || "./?chat=1" } };
  const badge = (d.tag && d.tag !== "kjetil-melding") ? Promise.resolve() : caches.open("tl-badge").then(c => c.match("antall").then(r => r ? r.text() : "0").then(t => {
    const n = (parseInt(t, 10) || 0) + 1;
    return c.put("antall", new Response(String(n))).then(() => { if (self.navigator && navigator.setAppBadge) return navigator.setAppBadge(n).catch(() => {}); });
  })).catch(() => {});
  const tell = self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage({ type: "tl-push" })));
  e.waitUntil(Promise.all([self.registration.showNotification(title, opts), badge, tell]));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./?chat=1";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ("focus" in c) { if (/[?&]chat=1/.test(url) || !c.navigate) { c.postMessage({ type: "tl-open-chat" }); return c.focus(); } return c.navigate(url).then(w => (w || c).focus()).catch(() => self.clients.openWindow(url)); } }
    return self.clients.openWindow(url);
  }));
});
