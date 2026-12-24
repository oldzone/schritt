// Developer's speed test: runs only when bench.txt sits next to index.html. Reports frame / script / full milliseconds per switch.
const send = m => { console.log(m); window.webkit?.messageHandlers?.gezi?.postMessage({ t: 'log', m }); };
export async function bench(app, SPOTS) {
  const r = app.r, gl = r.getContext(), px = new Uint8Array(4), next = () => new Promise(q => requestAnimationFrame(q)), med = a => a.sort((x, y) => x - y)[a.length >> 1];
  const Z = window.__benchN || 1, run = async (n = 44) => { const F = [], J = [], S = []; let l = 0; n = Math.max(3, n * Z | 0); for (let i = 0; i < n; i++) { const t = await next(), a = performance.now(); app.player.joy = [0, -.35]; app.fps.length = 0; app.frame(t); const b = performance.now(); if (i > 9 * Z) { if (l) F.push(t - l); J.push(b - a); } l = t; } for (let i = 0; i < Math.max(2, 12 * Z); i++) { const t = await next(), a = performance.now(); app.frame(t); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); S.push(performance.now() - a); } return med(F).toFixed(0) + '/' + med(J).toFixed(1) + '/' + med(S).toFixed(0); };
  const hide = f => { const L = []; return { on() { app.group.traverse(o => { if (o.isMesh && o.layers.mask && f(o)) { L.push([o, o.layers.mask]); o.layers.mask = 0; } }); }, off() { for (const [o, m] of L) o.layers.mask = m; L.length = 0; } }; }, P = app.post;
  const V = {
    temel: { on() { }, off() { } },
    olcek5: { on() { this.s = app.scale; app.scale = .5; app.resize(); }, off() { app.scale = this.s; app.resize(); } },
    msaa0: { on() { this.q = P.Q; P.Q = { ...P.Q, msaa: 0 }; app.resize(); }, off() { P.Q = this.q; app.resize(); } },
    golge0: { on() { r.shadowMap.autoUpdate = false; }, off() { r.shadowMap.autoUpdate = true; } },
    ao0: { on() { this.q = P.Q; P.Q = { ...P.Q, ao: 0 }; }, off() { P.Q = this.q; } },
    son0: { on() { this.f = P.render; P.render = function (c, o, out = null) { const f = this.fin; f.uniforms.t.value = this.main.texture; f.uniforms.b.value = this.mips[0].texture; f.uniforms.e.value = this.eyeT[0].texture; f.uniforms.ao.value = 0; this.pass(f, out); }; }, off() { P.render = this.f; } },
    duz: { on() { app.scene.overrideMaterial = new app.THREE.MeshBasicMaterial({ color: '#888' }); }, off() { app.scene.overrideMaterial = null; } },
    bos: { on() { this.d = app.draw; app.draw = () => { }; }, off() { delete app.draw; } },
    zemin0: hide(o => o === app.city.ground), cephe0: hide(o => o.material === app.city.mFac || o.material === app.city.mRoof), insan0: hide(o => o.customDepthMaterial && o.isInstancedMesh), esya0: hide(o => o.isInstancedMesh && !o.customDepthMaterial), cim0: { on() { app.grass && (app.grass.off = 1); }, off() { app.grass && (app.grass.off = 0); } }, ag0: hide(o => o.isMesh && !o.isInstancedMesh && o !== app.city.ground && o.material !== app.city.mFac && o.material !== app.city.mRoof && o !== app.hero.me)
  };
  for (const [id, at, yaw] of SPOTS) {
    if (app.city?.id !== id) await app.go(id); app.setMode('walk'); app.goTo({ s: at }); app.player.yaw = yaw; app.scale = .8; app.resize(); app.live = false; for (let i = 0; i < 600 && app.city.queue.length; i++) { app.city.step(app.player.x, app.player.z, 3); if (i % 4 === 0) await next(); } await run(60);
    send(`OLCUM ${id} ${at} ${app.W}x${app.H} isi ${app.heat || 0} cagri ${r.info.render.calls} ucgen ${(r.info.render.triangles / 1e6).toFixed(2)}M (kare/kod/toplam ms)`); let line = [];
    for (const [k, v] of Object.entries(V)) { let m = "hata"; try { v.on(); await run(16); m = await run(); } catch (e) { m += " " + e.message; } v.off(); line.push(k + ' ' + m); if (line.length === 4) { send(line.join(' | ')); line = []; } } if (line.length) send(line.join(' | ')); app.live = true; app.last = 0;
  }
  send('OLCUM BITTI');
}
