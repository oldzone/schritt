// The bridge to the iPhone app. In a browser everything here quietly falls back to web features.
const H = window.webkit?.messageHandlers?.gezi, L = {};
export const native = !!H;
export const send = m => { try { H?.postMessage(m); } catch { } };
export const on = (t, f) => { L[t] = f; };
if (native && window.__debug) { const say = (k, a) => send({ t: 'log', m: k + ' ' + a.map(x => (x?.stack ? x.message + ' ' + x.stack : 0) || (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' ').slice(0, 1500) }); for (const k of ['error', 'warn']) { const f = console[k]; console[k] = (...a) => { f.apply(console, a); say(k, a); }; } addEventListener('error', e => say('hata', [e.message, e.filename, e.lineno])); addEventListener('unhandledrejection', e => say('hata', [e.reason])); }
window.__native = m => { try { L[m.t]?.(m); } catch (e) { console.error(e); } };
/** the height really there: a Home Screen page on iPhone reports its height without the status bar */
export const viewH = () => window.__vh || innerHeight;
let hap = true; export const setHaptics = v => { hap = v; };
const VIB = { tick: 8, light: 14, medium: 26, heavy: 45, success: [18, 50, 30], warn: [40, 60, 40], left: [20, 70, 20], right: [20, 60, 20, 60, 20] };
export const buzz = k => { if (!hap) return; if (native) send({ t: 'hap', k }); else navigator.vibrate?.(VIB[k] || 15); };
let voice = null, vOn = true; export const setVoice = v => { vOn = v; if (!v) { if (native) send({ t: 'hush' }); else window.speechSynthesis?.cancel(); } };
export const say = (text, urgent) => { if (!vOn) return; if (native) { send({ t: 'say', text, urgent: !!urgent }); return; } const S = window.speechSynthesis; if (!S) return; voice ||= S.getVoices().find(v => /^tr/i.test(v.lang)); if (!voice && S.getVoices().length) return; const u = new SpeechSynthesisUtterance(text); u.lang = 'tr-TR'; if (voice) u.voice = voice; u.rate = 1.02; if (urgent) S.cancel(); S.speak(u); };
/** small saved state: browser storage, mirrored to the app's own storage on the phone */
export const load = (k, d) => { let s = window.__saved?.[k]; try { s = localStorage.getItem(k) ?? s; } catch { } try { return s ? JSON.parse(s) : d; } catch { return d; } };
export const save = (k, v) => { const s = JSON.stringify(v); try { localStorage.setItem(k, s); } catch { } if (native) send({ t: 'save', k, v: s }); };
/** features of the page's host, when it offers them */
const cap = n => Promise.race([window.claude?.use?.(n), new Promise(r => setTimeout(r, 2500))]);
export async function askMotion() { if (native) return; try { const p = await cap('permissions'); if (p?.request) await Promise.race([p.request(['motion']), new Promise(r => setTimeout(r, 20000))]); } catch { } }
export const openUrl = u => { if (native) send({ t: 'open', u }); else window.open(u, '_blank', 'noopener'); };
export async function share(blob, name, text) { if (native) { const r = new FileReader(); r.onload = () => send({ t: 'share', name, text, data: r.result.split(',')[1] }); r.readAsDataURL(blob); return true; } try { const d = await cap('downloads'); if (d) { await d.save({ filename: name, data: blob }); return true; } } catch { } const f = new File([blob], name, { type: blob.type }); try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text }); return true; } } catch (e) { if (e?.name === 'AbortError') return true; } return false; }
