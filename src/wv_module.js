/*WV-START*/
/* ===== Kilit ekranı widget'ı (Widget Vocabulary klonu) ===== */
/*CORE*/
const WV_BASE = "https://oldzone.github.io/schritt/", WV_HS = [1, 2, 3, 6, 12, 24], WV_DATA = {};
const wvOn = () => LANG.code === "de";
function wvSt() {
  const d = S.wv || (S.wv = {});
  if (!WV_LVS.includes(d.lv)) d.lv = WV_LVS.includes(S.lv) ? S.lv : "A1";
  if (!WV_HS.includes(d.h)) d.h = 3;
  if (d.night === undefined) d.night = true;
  d.seen = d.seen || {}; d.from = d.from || []; d.k = d.k || {};
  return d;
}
async function wvLoad(lv) {
  if (WV_DATA[lv]) return WV_DATA[lv];
  for (const u of [`wv/${LANG.code}_${lv}.json`, `${WV_BASE}wv/${LANG.code}_${lv}.json`]) {
    try { const r = await fetch(u, { cache: "no-cache" }); if (r.ok) { const j = await r.json(); if (j && j.w) return (WV_DATA[lv] = j); } } catch (e) { }
  }
  return null;
}
function wvStyle() {
  if (document.getElementById("wvcss")) return;
  const s = document.createElement("style"); s.id = "wvcss";
  s.textContent = `.wvphone{position:relative;margin:14px auto 4px;max-width:320px;border-radius:38px;padding:26px 18px 22px;background:linear-gradient(160deg,#1d2b4f,#3b2a5c 55%,#5b2f4f);box-shadow:0 18px 40px rgba(0,0,0,.25),0 0 0 6px #111 inset;color:#fff;text-align:center}
.wvphone .tm{font:600 13px var(--sfd);opacity:.85}.wvphone .clk{font:700 64px/1.05 var(--sfd);letter-spacing:-1px;margin:2px 0 12px}
.wvrect{display:block;width:100%;text-align:left;border:0;border-radius:18px;padding:10px 14px;background:rgba(255,255,255,.16);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff;transition:transform .12s}
.wvrect:active{transform:scale(.97)}.wvrect b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font:800 19px/1.2 var(--sfd);overflow:hidden}.wvrect span{display:block;font-size:14px;opacity:.95}.wvrect small{display:block;font-size:11px;opacity:.7;margin-top:1px}
.wvhome{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.wvsq{border:0;border-radius:20px;padding:12px;color:#fff;text-align:left;min-height:112px;display:flex;flex-direction:column;gap:3px;box-shadow:var(--shadow);transition:transform .12s}
.wvsq:active{transform:scale(.96)}.wvsq small{font-size:10px;opacity:.85;font-weight:600}.wvsq b{font:800 18px/1.15 var(--sfd)}.wvsq span{font-size:13px;opacity:.95}
.wvcard .wvex{background:var(--fill);border-radius:14px;padding:10px 12px;margin-top:10px;text-align:left}.wvcard .wvex i{display:block;font-size:16px}.wvcard .wvex small{color:var(--label2);font-size:13px}
.wvrel{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.wvrel button{border:0;border-radius:99px;padding:8px 12px;background:var(--card);box-shadow:0 0 0 1.5px var(--sep) inset;font-weight:600;font-size:14px;color:var(--label)}
.wvsteps{counter-reset:s;display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}.wvsteps li{counter-increment:s;display:flex;gap:10px;align-items:flex-start;background:var(--card);border-radius:14px;padding:12px;box-shadow:var(--shadow);font-size:15px;line-height:1.4}
.wvsteps li::before{content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;background:var(--blue);color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px}
.wvcode{font:600 15px ui-monospace,Menlo,monospace;background:var(--fill);padding:2px 8px;border-radius:8px}`;
  document.head.appendChild(s);
}
const wvRef = (lv, i) => lv + ":" + i;
function wvCopy(t) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => true, () => wvCopy2(t)); } catch (e) { }
  return Promise.resolve(wvCopy2(t));
}
function wvCopy2(t) { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { } a.remove(); return ok; }

async function wvCard(lv, i, fromW) {
  wvStyle();
  const F = await wvLoad(lv); const w = F && F.w[i];
  if (!w) { toast(F ? "Kelime bulunamadı" : "Kelimeler yüklenemedi — internetini kontrol et"); return; }
  const d = wvSt(), ref = wvRef(lv, i);
  if (fromW) { d.from = d.from.filter(x => x !== ref); d.from.push(ref); if (d.from.length > 200) d.from.shift(); }
  d.seen[ref] = Math.floor(Date.now() / 1000); save();
  const kn = (d.k[lv] || []).includes(i), s = wst(w[0]);
  document.querySelectorAll(".sheetbg").forEach(x => x.remove());
  sheet(`<div class="wvcard center">
    <span class="pill blue">${fromW ? "🔒 Kilit ekranından · " : ""}${esc(wvLab(lv))} · ${esc(w[5])}</span>
    <div class="wordline" style="justify-content:center;margin-top:14px"><div><div class="word" style="font-size:34px">${fmt(w[0])}</div>${w[2] ? `<div class="pron">/${esc(w[2])}/</div>` : ""}</div></div>
    <div style="display:flex;justify-content:center;margin-top:8px">${spk(w[0])}</div>
    <div class="mean" style="font-size:22px;margin-top:10px">${esc(w[1])}</div>
    ${w[7] ? `<div class="sub" style="margin-top:6px">${/^(der|die|das) /i.test(w[0]) ? "Çoğul" : "Biçimler"}: <b>${esc(w[7])}</b></div>` : ""}
    ${w[3] ? `<div class="wvex"><div style="display:flex;gap:8px;align-items:center"><i style="flex:1">${esc(w[3])}</i>${spk(w[3], 1)}</div>${w[4] ? `<small>${esc(w[4])}</small>` : ""}</div>` : ""}
    ${(w[6] || []).length ? `<div class="sec-h" style="text-align:left;margin-top:14px">İlişkili</div><div class="wvrel">${w[6].map(j => F.w[j] ? `<button data-wvr="${j}">${esc(F.w[j][0])}</button>` : "").join("")}</div>` : ""}
    <div class="sub" style="margin-top:12px">${kn ? "✅ Biliyorum dedin — widget bu kelimeyi atlıyor." : STN[s] + " · Hazine'de"}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">
      <button class="btn sec" id="wvag">🔁 Tekrara ekle</button><button class="btn green" id="wvok" ${kn ? "disabled" : ""}>✅ Biliyorum</button></div></div>`);
  const bg = [...document.querySelectorAll(".sheetbg")].pop(); bindSay(bg);
  const close = () => bg.remove(), due = () => { const it = S.items[w[0]]; return !it || it.d <= day(); };
  bg.querySelectorAll("[data-wvr]").forEach(b => b.onclick = () => { close(); wvCard(lv, +b.dataset.wvr, false); });
  bg.querySelector("#wvag").onclick = () => { grade(w[0], false); save(); close(); toast("Tekrar listene eklendi · Hazine'de bugün sorulacak"); };
  bg.querySelector("#wvok").onclick = () => {
    if (due()) grade(w[0], true);
    (d.k[lv] = d.k[lv] || []).includes(i) || d.k[lv].push(i); save(); close();
    const n = d.k[lv].length; toast(n % 20 === 0 ? `${n} kelime bildin — widget'ı eşitlemeyi unutma` : "Süper! Eşitleyince widget'ta atlanacak");
    if (document.getElementById("wvpage")) wvPage();
  };
}

function wvSyncUrl() {
  const d = wvSt(), ret = location.href.split("#")[0].split("?")[0] + `?lang=${LANG.code}&tab=wv`;
  return `scriptable:///run/Dilbaz?lv=${d.lv}&h=${d.h}&n=${d.night ? 1 : 0}&k=${wvEnc(d.k[d.lv] || [])}&ret=${encodeURIComponent(ret)}`;
}

async function wvPage() {
  wvStyle(); tabs(false); window.scrollTo(0, 0);
  const d = wvSt(), F = await wvLoad(d.lv);
  await Promise.all([...new Set(d.from.slice(-20).map(r => r.split(":")[0]))].map(wvLoad));
  const seg = (k, vals, lab) => `<div class="seg" role="group" aria-label="${lab}" style="margin:0">${vals.map(v => `<button data-wk="${k}" data-wv="${v[0]}" aria-pressed="${String(d[k]) === String(v[0])}">${v[1]}</button>`).join("")}</div>`;
  let top = `<div class="sub mt">Kelimeler yüklenemedi. İnternete bağlanıp tekrar aç.</div>`, home = "";
  if (F) {
    const slot = wvSlot(Date.now(), d.h, d.night), K = d.k[d.lv] || [];
    const cur = wvPick(F.n, LANG.code, d.lv, slot, K), w = F.w[cur];
    const nx = new Date(wvNextChange(Date.now(), d.h, d.night));
    top = `<div class="wvphone"><div class="tm">${new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}</div><div class="clk">${new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</div>
      <button class="wvrect" data-wvc="${cur}"><b>${esc(w[0])}</b><span>${esc(w[1])}</span><small>${w[2] ? "/" + esc(w[2]) + "/ · " : ""}${wvLab(d.lv)}</small></button></div>
      <div class="sec-f" style="text-align:center">Sonraki kelime ${nx.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}'de · Dokun → kart</div>
      <div class="wvhome">${[1, 2].map(k => { const j = wvPick(F.n, LANG.code, d.lv, slot, K, k), x = F.w[j]; return `<button class="wvsq" data-wvc="${j}" style="background:linear-gradient(160deg,${WV_COL[wvArt(x[0])]},color-mix(in srgb,${WV_COL[wvArt(x[0])]} 55%,#000))"><small>Sıradaki ${k}</small><b>${esc(x[0])}</b><span>${esc(x[1])}</span></button>`; }).join("")}</div>`;
    home = `<div class="sec-f">${F.n} ${d.lv === "KL" ? "kalıp ve günlük cümle" : "kelime ve kalıp"} · ${K.length} tanesini biliyorum dedin.</div>`;
  }
  const hist = d.from.slice(-20).reverse().map(r => { const [lv, i] = r.split(":"); return { lv, i: +i }; });
  const last = d.synced ? new Date(d.synced * 1000).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "henüz yok";
  root().innerHTML = nav("Kilit ekranı", "", 0, null, "Hazine") + `<div class="page fade" id="wvpage">
    <div class="h2" style="font-size:28px;margin-top:8px">🔒 Kilit ekranında Almanca</div>
    <div class="sub">Telefonuna her baktığında bir kelime. Dokununca kartı burada açılır, “Biliyorum” dersen widget onu atlar.</div>
    ${top}${home}
    <div class="sec-h">Deste</div>${seg("lv", WV_LVS.map(v => [v, wvLab(v)]), "Deste")}<div class="sec-f" style="margin-top:6px">A1–C1: o seviyenin kelimeleri ve kalıpları · Kalıp: deyimler, isim-fiil kalıpları, fiil+edat ve günlük konuşma cümleleri.</div>
    <div class="sec-h">Kelime ne sıklıkla değişsin</div>${seg("h", WV_HS.map(v => [v, v + " sa"]), "Sıklık")}
    <div class="sec-h">Gece (23:00–07:00)</div>${seg("night", [[true, "Kelime sabit kalsın"], [false, "Değişmeye devam"]], "Gece")}
    <div class="sec-h">Widget'ı eşitle</div>
    <div class="card"><div style="font-size:15px;line-height:1.45">Ayarlar ve “Biliyorum” dediğin kelimeler Scriptable'a aktarılır. Scriptable bir an açılır, <b>Dilbaz'a dön</b>'e bas.</div>
      <button class="btn mt" id="wvsync" style="width:100%">🔄 Widget'ı eşitle</button><div class="sec-f" style="margin-top:6px">Son eşitleme: ${last}</div></div>
    <div class="sec-h">Kurulum (bir kerelik, ücretsiz)</div>
    <ol class="wvsteps">
      <li><span>App Store'dan ücretsiz <b>Scriptable</b> uygulamasını indir. <a href="https://apps.apple.com/app/scriptable/id1405459188" target="_blank" rel="noopener">App Store'da aç</a></span></li>
      <li><span>Aşağıdaki butonla script'i kopyala. Scriptable'da sağ üstteki <b>+</b>'ya bas, yapıştır, üstteki adı <span class="wvcode">Dilbaz</span> yap.<button class="btn sec mt" id="wvcp" style="width:100%">📋 Script'i kopyala</button></span></li>
      <li><span>Kilit ekranına basılı tut → <b>Özelleştir</b> → <b>Kilit Ekranı</b> → widget alanına dokun → <b>Scriptable</b> → dikdörtgen olanı ekle. Eklediğin widget'a dokun → Script: <b>Dilbaz</b>.</span></li>
      <li><span>Yukarıdaki <b>Widget'ı eşitle</b>'ye bas. İstersen ana ekrana da küçük/orta/büyük Dilbaz widget'ı ekleyebilirsin. Parametre alanı boş kalabilir (ya da <span class="wvcode">${d.lv},${d.h}</span>; kalıplar için <span class="wvcode">KL,${d.h}</span>).</span></li>
    </ol>
    <div class="sec-h">Widget'tan açtıkların</div>
    ${hist.length ? `<div class="group list">` + hist.map(x => { const w = WV_DATA[x.lv] && WV_DATA[x.lv].w[x.i]; return `<button class="cell plain" data-wvh="${x.lv}:${x.i}"><span class="dot" style="background:${w ? STC[wst(w[0])] : "var(--label3)"}"></span><span class="tx"><div class="t1">${w ? fmt(w[0]) : esc(x.lv + " #" + x.i)}</div><div class="t2">${w ? esc(w[1]) + " · " : ""}${esc(wvLab(x.lv))}</div></span>${I.chev}</button>`; }).join("") + `</div>` : `<div class="sec-f">Kilit ekranındaki kelimeye dokunduğunda burada listelenir.</div>`}
  </div>`;
  $("#nb").onclick = () => { tab = "bank"; render(); };
  const r = root();
  r.querySelectorAll("[data-wvc]").forEach(b => b.onclick = () => wvCard(d.lv, +b.dataset.wvc, false));
  r.querySelectorAll("[data-wvh]").forEach(b => b.onclick = () => { const [lv, i] = b.dataset.wvh.split(":"); wvCard(lv, +i, false); });
  r.querySelectorAll("[data-wk]").forEach(b => b.onclick = () => {
    const k = b.dataset.wk, v = b.dataset.wv; d[k] = k === "h" ? +v : k === "night" ? v === "true" : v; save(); wvPage();
    toast("Widget'a yansıması için “Widget'ı eşitle”ye bas");
  });
  $("#wvsync").onclick = () => { d.synced = Math.floor(Date.now() / 1000); save(); location.href = wvSyncUrl(); };
  $("#wvcp").onclick = async () => {
    let t = null;
    for (const u of ["wv/widget.js", WV_BASE + "wv/widget.js"]) { try { const x = await fetch(u, { cache: "no-cache" }); if (x.ok) { t = await x.text(); break; } } catch (e) { } }
    if (!t) { toast("Script indirilemedi — internetini kontrol et"); return; }
    toast((await wvCopy(t)) ? "Kopyalandı · Scriptable'da + → yapıştır" : "Kopyalanamadı — sayfayı Safari'de aç");
  };
}
function wvTile() { return wvOn() ? jtile("wvt", "🔒", "Kilit ekranı", "widget ile kelime", "#0a84ff") : ""; }
document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("#wvt"); if (t) { e.stopPropagation(); wvPage(); } }, true);
function wvBoot() {
  let p = null; try { p = new URLSearchParams(location.search); } catch (e) { return; }
  if (!p || !wvOn()) return;
  const v = p.get("wv"), t = p.get("tab");
  if (v || t === "wv") { try { history.replaceState(null, "", location.pathname + "?lang=" + LANG.code); } catch (e) { } }
  if (t === "wv") wvPage();
  if (v && /^(A1|A2|B1|B2|C1|KL):\d+$/.test(v)) { const [lv, i] = v.split(":"); wvCard(lv, +i, p.get("src") === "w"); }
}
/*WV-END*/
