const C = "tro-og-livsstil-v2";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== "tl-badge" && k !== "tl-ext").map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "GET" && /^(fonts\.googleapis\.com|fonts\.gstatic\.com|images\.unsplash\.com|images\.movement\.so|i\.ytimg\.com|img\.youtube\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open("tl-ext").then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok || r.type === "opaque") { c.put(e.request, r.clone()); c.keys().then(ks => { if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => c.delete(k)); }); }
      return r; }))).catch(() => fetch(e.request)));
    return;
  }
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.searchParams.has("r")) { e.respondWith(fetch(e.request).then(r => { const k = new Request(u.origin + u.pathname); caches.open(C).then(c => c.put(k, r.clone())); return r; })); return; }
  // Lys stil valgt (2026-12-18): send rett til lys/-utgaven uten å laste (og laste ned på nytt) den mørke siden først.
  // Valget legger sidene i Cache Storage «pt-stil» (STIL_JS i lag-pt-app.py). #ID følger med videre.
  if (e.request.mode === "navigate" && !/\/lys\//.test(u.pathname) && /(\.html|\/)$/.test(u.pathname)) {
    e.respondWith(caches.open("pt-stil").then(c => c.match("/pt-stil")).then(r => r ? r.text() : "").catch(() => "").then(v => {
      if (v === "lys") return Response.redirect(u.origin + u.pathname.replace(/[^\/]*$/, "") + "lys/" + (u.pathname.split("/").pop() || "index.html") + u.search, 302);
      return fraLager(e, u);
    }));
    return;
  }
  e.respondWith(fraLager(e, u));
});
function fraLager(e, u) {
  const key = new Request(u.origin + u.pathname + (u.search.includes("vis=") ? "" : ""));
  return caches.open(C).then(c => c.match(key).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; })
      .catch(() => hit || (e.request.mode === "navigate" ? new Response(UTEN_NETT, { headers: { "Content-Type": "text/html; charset=utf-8" } }) : Response.error()));
    // Varsler skal alltid være ny: nettet først, lagret utgave bare hvis nettet er tregt eller borte (2026-12-23)
    if (hit && u.pathname.endsWith("/varsler.html")) return Promise.race([net, new Promise(r => setTimeout(() => r(hit), 3000))]);
    return hit || net;
  }));
}

// ── Varsel fra Kjetil (pt_push.py / push-kunder.sql) ──
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  const title = d.title || "Ny melding";
  const opts = { body: d.body || "Kjetil har sendt deg en melding", icon: "ikon-192.png", badge: "ikon-192.png", tag: d.tag || "kjetil-melding", renotify: true, data: { url: d.url || "./?chat=1" } };
  const badge = (d.tag && d.tag !== "kjetil-melding" && !/^(k[0-9a-f]{11}|tl-samtaler|tl-index-samtaler)$/.test(d.tag)) ? Promise.resolve() : caches.open("tl-badge").then(c => c.match("antall").then(r => r ? r.text() : "0").then(t => {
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
    for (const c of cs) { if ("focus" in c) { if (/[?&](chat=1|samtaler=)/.test(url) || !c.navigate) { c.postMessage({ type: "tl-open-chat", url }); return c.focus(); } return c.navigate(url).then(w => (w || c).focus()).catch(() => self.clients.openWindow(url)); } }
    return self.clients.openWindow(url);
  }));
});

// ── Uten nett: hent alle sidene og bildene i bakgrunnen (lag-tl-app.py) ──
const PRE = {"4x4.html":"7861cd6643","bevegelse.html":"e049674906","bilder/kjetil-lindefjell-saetre.jpg":"5c28f12805","bilder/m-07ac26dc97a1.jpg":"6d51575e41","bilder/m-1f118dc655e1.jpg":"303ca5e99e","bilder/m-334e4599b6da.jpg":"748636116e","bilder/m-385ef16dcb38.png":"4abb1b1753","bilder/m-4169ae258308.jpg":"ef9ec42928","bilder/m-4855a0b8a739.png":"a448fd9b84","bilder/m-4b51f3c3cd4b.jpg":"b897dd9d1d","bilder/m-76cfb4c270f9.jpg":"c6082c4781","bilder/m-91fe6a3de901.jpg":"730650f3b9","bilder/m-a5f4d217ac90.jpg":"526dd4ecd6","bilder/m-b59025205ad7.jpg":"b49e0064e4","bilder/m-baaf8809c664.jpg":"5d2fbff236","bilder/m-c1543d72838d.png":"a448fd9b84","bilder/m-c313f9cd4d0f.jpg":"e3770540a2","bilder/m-c8b5eccf9330.jpg":"1c34c2a008","bilder/m-d19505f7b190.jpg":"8a0231baac","bilder/m-e570bd2e67bf.png":"6c43650760","bilder/m-edea740354ca.jpg":"c86292afb9","bilder/m-f6ae0ca2d068.jpg":"ebb56bd276","bilder/m-f8735fcae291.jpg":"636ec53163","bilder/r-02c570907fb287.jpg":"02c570907f","bilder/r-04777ac3a87343.jpg":"04777ac3a8","bilder/r-073b7ade0e1b87.jpg":"073b7ade0e","bilder/r-09ccaf4b58871b.jpg":"09ccaf4b58","bilder/r-0ae1be3b47a469.jpg":"0ae1be3b47","bilder/r-0c617bb811cfb9.jpg":"0c617bb811","bilder/r-0d7bfc53d8e566.jpg":"0d7bfc53d8","bilder/r-0dc289e0fc1e50.jpg":"0dc289e0fc","bilder/r-0df41410ff3339.jpg":"0df41410ff","bilder/r-0e55122f294f6d.jpg":"0e55122f29","bilder/r-0eaac1ba1953a3.jpg":"0eaac1ba19","bilder/r-0f224a73d3096b.jpg":"0f224a73d3","bilder/r-0f89e1f583c88e.jpg":"0f89e1f583","bilder/r-100d7cac05aaf7.jpg":"100d7cac05","bilder/r-1393e2b7bf4cf3.jpg":"1393e2b7bf","bilder/r-15d8c3e6ed3afe.jpg":"15d8c3e6ed","bilder/r-16d85bae177eaf.jpg":"16d85bae17","bilder/r-17ce89bd7cd1f5.jpg":"17ce89bd7c","bilder/r-1908202c6e72d7.jpg":"1908202c6e","bilder/r-19ca398fa117e0.jpg":"19ca398fa1","bilder/r-1bc52c2f883e15.jpg":"1bc52c2f88","bilder/r-20497f6d8f1e36.jpg":"20497f6d8f","bilder/r-21ae104f22434c.jpg":"21ae104f22","bilder/r-220238c146829e.jpg":"220238c146","bilder/r-234225d01b2603.jpg":"234225d01b","bilder/r-241cff22db9d19.jpg":"241cff22db","bilder/r-244c2b5909ab88.jpg":"244c2b5909","bilder/r-27c4c74f041438.jpg":"27c4c74f04","bilder/r-28f6b1cd6cabe8.jpg":"28f6b1cd6c","bilder/r-2a8ba1ab507967.jpg":"2a8ba1ab50","bilder/r-2b1737a52df348.jpg":"2b1737a52d","bilder/r-2b52f701906d62.jpg":"2b52f70190","bilder/r-2d412b780cddf1.jpg":"2d412b780c","bilder/r-2f8237df1565e9.jpg":"2f8237df15","bilder/r-32f3b5302d3a2c.jpg":"32f3b5302d","bilder/r-35cc32730eae9d.jpg":"35cc32730e","bilder/r-35d459f180e757.jpg":"35d459f180","bilder/r-3657935ff77728.jpg":"3657935ff7","bilder/r-38eed1fa607c2f.jpg":"38eed1fa60","bilder/r-3910bad6cfef35.jpg":"3910bad6cf","bilder/r-3a335b1051b950.jpg":"3a335b1051","bilder/r-3aac9f159d7bc6.jpg":"3aac9f159d","bilder/r-3f074e6ac8b6b5.jpg":"3f074e6ac8","bilder/r-3fce6c1b5544b1.jpg":"3fce6c1b55","bilder/r-429a94e1b1e12b.jpg":"429a94e1b1","bilder/r-42ae2a4872d33d.jpg":"42ae2a4872","bilder/r-436c131aa852ef.jpg":"436c131aa8","bilder/r-491a6578f3e95d.jpg":"491a6578f3","bilder/r-4e5fb66df5248d.jpg":"4e5fb66df5","bilder/r-4f57053eb3e3ed.jpg":"4f57053eb3","bilder/r-50df148e93b9bb.jpg":"50df148e93","bilder/r-53bcfbda5c45ff.jpg":"53bcfbda5c","bilder/r-557a4377c999b9.jpg":"557a4377c9","bilder/r-57f825d1e054e4.jpg":"57f825d1e0","bilder/r-5b8ddfdb767af0.jpg":"5b8ddfdb76","bilder/r-5c2700720e0552.jpg":"5c2700720e","bilder/r-5c3afa4ad66a48.jpg":"5c3afa4ad6","bilder/r-5f6eed4de8eeac.jpg":"5f6eed4de8","bilder/r-60d5c9972c8d61.jpg":"60d5c9972c","bilder/r-626d324301e695.jpg":"626d324301","bilder/r-6350f194a6b087.jpg":"6350f194a6","bilder/r-644b52b982bb4f.jpg":"644b52b982","bilder/r-66df95bdb3928e.jpg":"66df95bdb3","bilder/r-6720350f95769e.jpg":"6720350f95","bilder/r-68503118330de4.jpg":"6850311833","bilder/r-6901cc179e0f00.jpg":"6901cc179e","bilder/r-696e06b824af32.jpg":"696e06b824","bilder/r-6f0a48f97668fe.jpg":"6f0a48f976","bilder/r-70ac6bf2504ce5.jpg":"70ac6bf250","bilder/r-71af54ab098005.jpg":"71af54ab09","bilder/r-722f1ebc3bc8c0.jpg":"722f1ebc3b","bilder/r-74fbaf7033a3c1.webp":"74fbaf7033","bilder/r-766ec0b5b7223d.jpg":"766ec0b5b7","bilder/r-76f9915ecd7dc2.jpg":"76f9915ecd","bilder/r-776788bcdf6fb1.jpg":"776788bcdf","bilder/r-79b70a6bdbad1f.jpg":"79b70a6bdb","bilder/r-7a841940a4428b.jpg":"7a841940a4","bilder/r-7b320a482b0a99.jpg":"7b320a482b","bilder/r-7c385adec180b9.jpg":"7c385adec1","bilder/r-7c56f634e2047c.jpg":"7c56f634e2","bilder/r-7dab56d15ce53e.jpg":"7dab56d15c","bilder/r-7e2156510f6fb7.jpg":"7e2156510f","bilder/r-7eceebe9c3584a.jpg":"7eceebe9c3","bilder/r-7ed97f6b23f0cf.jpg":"7ed97f6b23","bilder/r-80e5c20c4d7ea5.jpg":"80e5c20c4d","bilder/r-857d9142aa0cd2.jpg":"857d9142aa","bilder/r-85f8b211a4b3d1.jpg":"85f8b211a4","bilder/r-862e71b35c4e49.jpg":"862e71b35c","bilder/r-874b8356ad5b83.jpg":"874b8356ad","bilder/r-8bf4b6d8fb276c.jpg":"8bf4b6d8fb","bilder/r-8c351ddd6d13c6.jpg":"8c351ddd6d","bilder/r-8c54079212e036.jpg":"8c54079212","bilder/r-8e292be34d60aa.jpg":"8e292be34d","bilder/r-8feb9253db4fea.jpg":"8feb9253db","bilder/r-922069d67b0d07.jpg":"922069d67b","bilder/r-928247a2467128.jpg":"928247a246","bilder/r-93b922f3ee8a21.jpg":"93b922f3ee","bilder/r-94cc68ea219c34.jpg":"94cc68ea21","bilder/r-97272db326dea2.jpg":"97272db326","bilder/r-9b822aed749d35.jpg":"9b822aed74","bilder/r-9d6d2345de3e41.jpg":"9d6d2345de","bilder/r-9e899440be61ab.jpg":"9e899440be","bilder/r-9f8c9a719752c4.jpg":"9f8c9a7197","bilder/r-a10f878e8d4c18.jpg":"a10f878e8d","bilder/r-a514c720874a60.jpg":"a514c72087","bilder/r-a589ba8b62d514.jpg":"a589ba8b62","bilder/r-a8719ae1a97469.jpg":"a8719ae1a9","bilder/r-a8aa8c496b1b39.jpg":"a8aa8c496b","bilder/r-a8ecd617615bec.jpg":"a8ecd61761","bilder/r-aa000c550db899.jpg":"aa000c550d","bilder/r-aa499b5c90b964.jpg":"aa499b5c90","bilder/r-ad532099bebcf4.jpg":"ad532099be","bilder/r-ad6c230e0fecf6.jpg":"ad6c230e0f","bilder/r-ad79375bab55e6.jpg":"ad79375bab","bilder/r-afd4bb78ebaf0a.jpg":"afd4bb78eb","bilder/r-b107bf132555f1.jpg":"b107bf1325","bilder/r-b119c108575274.jpg":"b119c10857","bilder/r-b6ac05376717a9.jpg":"b6ac053767","bilder/r-b6daaea8b9f5f7.jpg":"b6daaea8b9","bilder/r-ba08e2ce0ea8c7.jpg":"ba08e2ce0e","bilder/r-bcfc263266bb9d.jpg":"bcfc263266","bilder/r-beea158dd62374.jpg":"beea158dd6","bilder/r-bf77fe523959c5.jpg":"bf77fe5239","bilder/r-c18fac6915d8d3.jpg":"c18fac6915","bilder/r-c3cbe237b13516.jpg":"c3cbe237b1","bilder/r-c411c27dc60bb6.jpg":"c411c27dc6","bilder/r-c4993ad9c71e25.jpg":"c4993ad9c7","bilder/r-c5ea1ec191aa23.png":"c5ea1ec191","bilder/r-c98feb5e28af1e.jpg":"c98feb5e28","bilder/r-c9a5f1037e76ba.jpg":"c9a5f1037e","bilder/r-cb11cfe2e315a2.jpg":"cb11cfe2e3","bilder/r-cb49053bbdfb54.jpg":"cb49053bbd","bilder/r-cb66588fce7e9c.jpg":"cb66588fce","bilder/r-cb7af4ab03a6e9.jpg":"cb7af4ab03","bilder/r-cc07a85e24db5d.jpg":"cc07a85e24","bilder/r-ce0b0af7a1a125.jpg":"ce0b0af7a1","bilder/r-ceb36bfd10d45d.jpg":"ceb36bfd10","bilder/r-d0c95300ec872c.jpg":"d0c95300ec","bilder/r-d4185d6663a66d.jpg":"d4185d6663","bilder/r-d473c19e91b58f.jpg":"d473c19e91","bilder/r-d63c16c7219c72.jpg":"d63c16c721","bilder/r-d7137ffa89e88f.jpg":"d7137ffa89","bilder/r-d7313998b2a3ab.jpg":"d7313998b2","bilder/r-d7d6aba86a4115.jpg":"d7d6aba86a","bilder/r-dbb1e27ad1b7ce.jpg":"dbb1e27ad1","bilder/r-df7748ca62226d.jpg":"df7748ca62","bilder/r-dfc9f52edc326b.jpg":"dfc9f52edc","bilder/r-e478e0c4277e60.jpg":"e478e0c427","bilder/r-e58bbc8b4972e4.jpg":"e58bbc8b49","bilder/r-e6fc142ea4c180.jpg":"e6fc142ea4","bilder/r-e78a2e38d1ee0c.jpg":"e78a2e38d1","bilder/r-e8dcdadeb928d3.jpg":"e8dcdadeb9","bilder/r-e9898cddfa1c68.jpg":"e9898cddfa","bilder/r-e9d29e1c6bc41f.jpg":"e9d29e1c6b","bilder/r-ebf11459f8512a.jpg":"ebf11459f8","bilder/r-ec8b9ee047e2de.jpg":"ec8b9ee047","bilder/r-efa1b5f4d60f93.jpg":"efa1b5f4d6","bilder/r-f0c924721b5dd6.jpg":"f0c924721b","bilder/r-f40d8a2e80a7ec.jpg":"f40d8a2e80","bilder/r-f8f49cd8f9c677.jpg":"f8f49cd8f9","bilder/r-fdbc3218f61672.jpg":"fdbc3218f6","bilder/r-ffbf39bc40790d.jpg":"ffbf39bc40","bonnering.html":"f52b13dcb3","daniel.html":"85e4e4cdfb","del.html":"b3b00af283","disippelskap.html":"b1c6e8785f","forum.html":"c611e527be","frokost.html":"21b0103620","helse.html":"03f0e57ff0","hrv.html":"8e0733bcd9","ikon-180.png":"e96961ab58","ikon-192.png":"2b73205462","index.html":"1a53292310","kondisjon.html":"6f65aa2fe9","konto.html":"cfa690c466","kurs-mal-med-mening.html":"160591796f","kurs.html":"dc76be6ac7","login.html":"b8f97a1371","lovsang.html":"a9c51640bb","lunsj.html":"ec32f361d3","manifest.webmanifest":"d4361ca118","mat.html":"129c1ad748","matplaner.html":"c188233286","middag.html":"c34ad5a91a","min-side.html":"24c41f5b0e","mmm-kjetil.html":"f68b6441ae","om-oss.html":"39335ad050","oppskrifter.html":"63a3f015aa","personvern.html":"247c35ac7f","praksiser.html":"2097fb2d32","styrke.html":"f8edce2ad9","toying.html":"784bc16545","vagus.html":"662c1a7ef0","varsler.html":"497fb1bb92","veiledning.html":"cd4a255eef","verd.html":"d8aaa0f7cc","./":"1a53292310"};
let preRun = null;
function precache() {
  if (preRun) return preRun;
  preRun = caches.open(C).then(c => c.match("__tl_versjoner").then(r => r ? r.json() : {}).catch(() => ({})).then(old => {
    const base = self.registration.scope, done = Object.assign({}, old), todo = Object.keys(PRE).filter(k => old[k] !== PRE[k]);
    let i = 0;
    const next = () => {
      if (i >= todo.length) return Promise.resolve();
      const k = todo[i++], url = new URL(k, base).href;
      return fetch(url, { cache: "reload" }).then(r => {
        if (!r.ok) return;
        return c.put(new Request(url.replace(/\?.*$/, "")), r).then(() => { done[k] = PRE[k]; });
      }).catch(() => {}).then(next);
    };
    return Promise.all([next(), next(), next()]).then(() => c.put("__tl_versjoner", new Response(JSON.stringify(done))));
  })).catch(() => {}).then(() => { preRun = null; });
  return preRun;
}
self.addEventListener("activate", e => e.waitUntil(new Promise(r => setTimeout(r, 4000)).then(precache)));
self.addEventListener("message", e => { if (e.data && e.data.type === "tl-precache") e.waitUntil(precache()); });
const UTEN_NETT = '<!doctype html><html lang="no"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Tro & Livsstil</title>' +
  '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4efe8;font:16px/1.5 -apple-system,system-ui,sans-serif;color:#2c3a2e;text-align:center}' +
  'main{padding:32px}h1{font-size:20px;margin:12px 0 6px}p{margin:0 0 20px;color:#5b6b5d}a{display:inline-block;padding:12px 22px;border-radius:999px;background:#2f5d3a;color:#fff;text-decoration:none;font-weight:600}</style></head>' +
  '<body><main><div style="font-size:40px">🌿</div><h1>Du er uten nett akkurat nå</h1><p>Siden åpnes så snart du er på nett igjen.</p><a href="./index.html">Til Hjem</a></main>' +
  '<script>addEventListener("online",function(){location.reload()})</' + 'script></body></html>';
