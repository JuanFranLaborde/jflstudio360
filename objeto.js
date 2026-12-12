/* =====================================================================
   JFL Studio 360 — Objeto en órbita
   Visor 3D propio (WebGL, sin librerías) para los productos del estudio.

   <div class="objeto" id="x" data-objeto="assets/3d/fluente.bin"> … </div>
   <div data-mando="x"> control de giro y botones [data-modo] </div>

   · Arranca quieto; con data-vuelta da una vuelta completa al entrar en pantalla.
   · Se gira arrastrando, con las flechas del teclado o con el control.
   · La órbita tiene profundidad real: pasa por detrás y por delante.
   · "Volumen / Plano" corre un corte vertical entre el render y el dibujo técnico.
   · Sin WebGL queda la imagen fija que trae el HTML.
   ===================================================================== */
(() => {
  const VS = `attribute vec3 p;attribute vec4 n;uniform mat4 m,v;uniform vec2 h;varying vec3 N,Q;varying float O;
void main(){vec4 q=m*vec4(p,1.);Q=q.xyz;N=mat3(m)*n.xyz;O=n.w;vec4 c=v*q;vec2 d=(v*vec4(N,0.)).xy;c.xy+=normalize(d+1e-5)*h*c.w;gl_Position=c;}`;
  /* El sombreado repite el etalonaje de la línea: mapa de degradado tinta → greige → papel,
     con la oclusión entre piezas ya calculada en cada vértice. */
  const FS = `precision highp float;varying vec3 N,Q;varying float O;uniform vec3 c0,c1,c2,e;uniform float k,a;
void main(){
  if(k>1.5){float d=length(Q.xz)/1.02;gl_FragColor=vec4(vec3(0.),a*pow(clamp(1.-d,0.,1.),1.4));return;}
  if(k>.5){gl_FragColor=vec4(c0*a,a);return;}
  vec3 n=normalize(N);if(dot(n,e)<-.02)n=-n;
  vec3 kd=normalize(vec3(-.62,.66,.42));float key=max(dot(n,kd),0.);
  float fil=max(dot(n,normalize(vec3(.9,.05,.35))),0.);
  float rim=pow(1.-max(dot(n,e),0.),2.6)*max(dot(n,normalize(vec3(.7,.35,-.62))),0.);
  float sp=pow(max(dot(n,normalize(kd+e)),0.),26.);
  float l=(.03+.15*(n.y*.5+.5))*O+.80*key*(.25+.75*O)+(.10*fil+.42*rim+.16*sp)*O;
  gl_FragColor=vec4(l<.46?mix(c0,c1,l/.46):mix(c1,c2,min((l-.46)/.44,1.)),1.);
}`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rad = Math.PI / 180;
  const hex = (s, d) => { const h = (s || '').trim().replace('#', ''); return /^[\da-f]{6}$/i.test(h) ? [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255) : d; };

  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const rotY = (t) => { const c = Math.cos(t), s = Math.sin(t); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const rotX = (t) => { const c = Math.cos(t), s = Math.sin(t); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const rotZ = (t) => { const c = Math.cos(t), s = Math.sin(t); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const trs = (x, y, z, s = 1) => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, x, y, z, 1]);
  const persp = (f, asp, n, z) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, (2 * z * n) / (n - z), 0]); };

  /* Aro de sección circular (la órbita) y esfera chica (el satélite) */
  const ring = (r, t, seg = 160, sides = 8) => {
    const p = [], ix = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j < sides; j++) {
      const a = (i / seg) * 2 * Math.PI, b = (j / sides) * 2 * Math.PI, q = r + t * Math.cos(b);
      p.push(q * Math.cos(a), t * Math.sin(b), q * Math.sin(a));
      if (i < seg) { const k = i * sides + j, k2 = i * sides + ((j + 1) % sides); ix.push(k, k + sides, k2, k2, k + sides, k2 + sides); }
    }
    return [p, ix];
  };
  const ball = (r, a = 16, b = 12) => {
    const p = [], ix = [];
    for (let i = 0; i <= b; i++) for (let j = 0; j <= a; j++) { const u = (i / b) * Math.PI, v = (j / a) * 2 * Math.PI; p.push(r * Math.sin(u) * Math.cos(v), r * Math.cos(u), r * Math.sin(u) * Math.sin(v)); if (i < b && j < a) { const k = i * (a + 1) + j; ix.push(k, k + a + 1, k + 1, k + 1, k + a + 1, k + a + 2); } }
    return [p, ix];
  };

  const mount = (root) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'objeto-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl || !gl.getExtension('OES_element_index_uint')) { root.dataset.estado = 'listo'; return; }

    const num = (k, d) => (root.dataset[k] !== undefined ? parseFloat(root.dataset[k]) : d);
    const cfg = { rest: num('angulo', -62), tilt: num('alto', 12), orbit: num('orbita', 1.2), roll: num('giroOrbita', -13), orbitY: num('orbitaY', 0.05), tiltO: num('planoOrbita', 12) };
    let view = { x: 0, y: 0, zoom: 1 }; // encuadre: --objeto-x, --objeto-y y --objeto-zoom en el CSS
    const mando = document.querySelector(`[data-mando="${root.id}"]`) || root;
    const slider = mando.querySelector('[data-angulo-control]');
    const outs = [...document.querySelectorAll(`[data-angulo-de="${root.id}"]`)];
    const grados = document.querySelector(`[data-grados-de="${root.id}"]`);
    const modeBtns = [...mando.querySelectorAll('[data-modo]')];

    let prog, loc, bufs = null, meta = null, dpr = 1, W = 0, H = 0;
    const spin = !reduced && 'vuelta' in root.dataset;
    let turn = spin ? -360 : 0; // grados que faltan para completar la vuelta de entrada
    let vel = 0, cut = 1, cutTo = 1, sat = 40, visible = false, raf = 0, last = 0, introT = spin ? 0 : 1, ready = false, orbA = 1;
    let col = {};

    const colors = () => {
      const cs = getComputedStyle(root);
      const v = (n, d) => hex(cs.getPropertyValue(n), d);
      col = { ink: v('--o-sombra', [0.082, 0.075, 0.22]), mid: v('--o-medio', [0.588, 0.541, 0.478]), light: v('--o-luz', [0.984, 0.953, 0.89]), line: v('--o-linea', [0.96, 0.91, 0.815]), paper: v('--o-fondo', [0.082, 0.075, 0.22]), orbit: v('--o-orbita', [0.96, 0.91, 0.815]), floor: parseFloat(cs.getPropertyValue('--o-piso')) || 0.5 };
      const f = (n, d) => { const x = parseFloat(cs.getPropertyValue(n)); return Number.isFinite(x) ? x : d; };
      view = { x: f('--objeto-x', 0), y: f('--objeto-y', 0), zoom: f('--objeto-zoom', 1) };
    };

    const build = (buf) => {
      const h = new DataView(buf); const nv = h.getUint32(4, true), ni = h.getUint32(8, true), ne = h.getUint32(12, true), wide = h.getUint32(16, true);
      meta = { ni, ne, type: wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, floor: h.getFloat32(20, true) };
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.bindAttribLocation(prog, 0, 'p'); gl.bindAttribLocation(prog, 1, 'n'); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog); loc = {}; ['m', 'v', 'c0', 'c1', 'c2', 'k', 'a', 'h', 'e'].forEach((n) => { loc[n] = gl.getUniformLocation(prog, n); });
      const ab = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
      const eb = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
      const [rp, ri] = ring(1, 0.0062), [bp, bi] = ball(0.03);
      bufs = { v: ab(new Uint8Array(buf, 28, nv * 12)), e: ab(new Uint8Array(buf, 28 + nv * 12, ne * 8)), i: eb(new Uint8Array(buf, 28 + nv * 12 + ne * 8)), rp: ab(new Float32Array(rp)), ri: eb(new Uint16Array(ri)), rn: ri.length, bp: ab(new Float32Array(bp)), bi: eb(new Uint16Array(bi)), bn: bi.length, q: ab(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])) };
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    };

    const size = () => {
      const r = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * dpr), h2 = Math.round(r.height * dpr);
      if (w && h2 && (w !== W || h2 !== H)) { canvas.width = W = w; canvas.height = H = h2; }
    };

    const tl = cfg.tilt * rad;
    const camera = (w, h) => {
      const m = Math.min(w, h), P = persp(26 * rad, 1, 0.1, 60);
      for (let i = 0; i < 16; i += 4) { P[i] *= (m / w) * view.zoom; P[i + 1] *= (m / h) * view.zoom; }
      return mul(mul(trs(view.x, view.y, 0), P), mul(trs(0, 0, -4.98), rotX(tl)));
    };
    const orbitM = () => mul(trs(0, cfg.orbitY, 0, cfg.orbit), mul(rotZ(cfg.roll * rad), rotX(cfg.tiltO * rad)));

    const draw = () => {
      if (!ready || !W) return;
      const cam = camera(W, H);
      gl.useProgram(prog); gl.uniform2f(loc.h, 0, 0); gl.uniform3f(loc.e, 0, Math.sin(tl), Math.cos(tl));
      const ang = (cfg.rest + turn) * rad;
      const body = rotY(ang);
      const use = (b, size2, type, norm, stride, off) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, size2, type, norm, stride, off); };
      gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enableVertexAttribArray(0);

      // Sombra de contacto
      gl.disableVertexAttribArray(1); gl.vertexAttrib4f(1, 0, 1, 0, 1); gl.depthMask(false);
      use(bufs.q, 3, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(loc.m, false, mul(trs(0, meta.floor, 0, 1.05), rotX(-90 * rad))); gl.uniformMatrix4fv(loc.v, false, cam);
      gl.uniform1f(loc.k, 2); gl.uniform1f(loc.a, col.floor); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);

      // Objeto: a la izquierda del corte, volumen; a la derecha, plano
      const x = Math.round(W * cut);
      const solid = (asPlan) => {
        gl.uniformMatrix4fv(loc.m, false, body); gl.uniformMatrix4fv(loc.v, false, cam);
        use(bufs.v, 3, gl.SHORT, true, 12, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.i);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 12, 8);
        if (asPlan) { // silueta: el mismo cuerpo, apenas inflado, visto del revés
          gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(loc.k, 1); gl.uniform1f(loc.a, 1); gl.uniform3fv(loc.c0, col.line); gl.uniform2f(loc.h, (2.6 * dpr) / W, (2.6 * dpr) / H);
          gl.drawElements(gl.TRIANGLES, meta.ni, meta.type, 0); gl.disable(gl.CULL_FACE); gl.uniform2f(loc.h, 0, 0); gl.uniform3fv(loc.c0, col.paper);
        } else { gl.uniform1f(loc.k, 0); gl.uniform3fv(loc.c0, col.ink); gl.uniform3fv(loc.c1, col.mid); gl.uniform3fv(loc.c2, col.light); }
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2);
        gl.drawElements(gl.TRIANGLES, meta.ni, meta.type, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disableVertexAttribArray(1); gl.vertexAttrib4f(1, 0, 1, 0, 1);
        if (asPlan) { use(bufs.e, 3, gl.SHORT, true, 8, 0); gl.uniform3fv(loc.c0, col.line); gl.uniform1f(loc.a, 0.9); gl.drawArrays(gl.LINES, 0, meta.ne); }
      };
      gl.enable(gl.SCISSOR_TEST);
      if (x > 0) { gl.scissor(0, 0, x, H); solid(false); }
      if (x < W) { gl.scissor(x, 0, W - x, H); solid(true); }
      gl.disable(gl.SCISSOR_TEST);

      // Órbita con profundidad real
      if (cfg.orbit > 0 && orbA > 0) {
        const o = orbitM();
        gl.uniform1f(loc.k, 1); gl.uniform1f(loc.a, orbA); gl.uniform3fv(loc.c0, col.orbit);
        gl.uniformMatrix4fv(loc.v, false, cam); gl.uniformMatrix4fv(loc.m, false, o);
        use(bufs.rp, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.ri); gl.drawElements(gl.TRIANGLES, bufs.rn, gl.UNSIGNED_SHORT, 0);
        const s = (sat + turn * 0.5) * rad;
        gl.uniformMatrix4fv(loc.m, false, mul(o, trs(Math.cos(s), 0, Math.sin(s))));
        use(bufs.bp, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.bi); gl.drawElements(gl.TRIANGLES, bufs.bn, gl.UNSIGNED_SHORT, 0);
      }
    };

    const readout = () => {
      const d = ((Math.round(turn) % 360) + 360) % 360;
      const txt = String(d === 0 ? 360 : d).padStart(3, '0');
      outs.forEach((o) => { if (o.dataset.v !== txt) { o.dataset.v = txt; [...txt].forEach((c, i) => { if (o.children[i]) o.children[i].textContent = c; }); } });
      if (grados) grados.textContent = `${d}°`;
      if (slider && document.activeElement !== slider) slider.value = d;
      if (slider) slider.setAttribute('aria-valuetext', `${d} grados`);
    };

    const frame = (t) => {
      raf = 0; const dt = Math.min((t - last) / 1000 || 0.016, 0.05); last = t; let busy = false;
      if (introT < 1) { introT = Math.min(1, introT + dt / 2.6); const e = 1 - Math.pow(1 - introT, 3.4); turn = -360 * (1 - e); busy = true; if (introT === 1) turn = 0; }
      if (Math.abs(vel) > 0.4) { turn += vel * dt; vel *= Math.pow(0.06, dt); busy = true; } else vel = 0;
      if (Math.abs(cut - cutTo) > 0.001) { cut += (cutTo - cut) * (reduced ? 1 : Math.min(1, dt * 5.5)); if (Math.abs(cut - cutTo) < 0.004) cut = cutTo; busy = true; }
      draw(); readout(); if (busy && visible) kick();
    };
    const kick = () => { if (!raf && ready) raf = requestAnimationFrame(frame); };

    // Girar arrastrando (en vertical la página sigue scrolleando)
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, t: e.timeStamp }; vel = 0; introT = 1; canvas.setPointerCapture(e.pointerId); root.classList.add('is-drag'); });
    canvas.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dt = Math.max(e.timeStamp - drag.t, 1) / 1000; const k = 250 / Math.max(canvas.clientWidth, 320); turn += dx * k; vel = vel * 0.6 + ((dx * k) / dt) * 0.4; drag = { x: e.clientX, t: e.timeStamp }; root.classList.add('is-girado'); kick(); });
    const drop = () => { if (!drag) return; drag = null; vel = reduced ? 0 : Math.max(-420, Math.min(420, vel)); root.classList.remove('is-drag'); kick(); };
    canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
    slider?.addEventListener('input', () => { introT = 1; vel = 0; turn = parseFloat(slider.value); root.classList.add('is-girado'); kick(); });

    modeBtns.forEach((b) => b.addEventListener('click', () => {
      cutTo = b.dataset.modo === 'plano' ? 0 : 1; modeBtns.forEach((o) => o.setAttribute('aria-pressed', String(o === b))); kick();
    }));

    new ResizeObserver(() => { size(); if (ready) { colors(); draw(); } }).observe(root);
    new MutationObserver(() => { colors(); kick(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; root.classList.remove('is-vivo'); mando.classList.remove('is-vivo'); });

    /* Para la pantalla de carga: dónde cae la órbita en pantalla y con qué opacidad se ve */
    root.objeto3d = {
      orbita(n) {
        colors(); const r = root.getBoundingClientRect(); if (!r.width || !r.height) return null;
        const M = mul(camera(r.width, r.height), orbitM());
        const at = (x, y, z) => { const w = M[3] * x + M[7] * y + M[11] * z + M[15]; return [r.left + (((M[0] * x + M[4] * y + M[8] * z + M[12]) / w) * 0.5 + 0.5) * r.width, r.top + (0.5 - ((M[1] * x + M[5] * y + M[9] * z + M[13]) / w) * 0.5) * r.height]; };
        const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return at(Math.cos(a), 0, Math.sin(a)); });
        const a = at(0, 0, 1), b = at(0, 0.1, 1), unit = Math.hypot(a[0] - b[0], a[1] - b[1]) * 10; // px por radio
        return { pts, trazo: unit * 0.0124, punto: unit * 0.03 };
      },
      verOrbita(a) { orbA = a; kick(); },
    };
    const avisar = () => { root.dataset.estado = 'listo'; root.dispatchEvent(new Event('objeto:listo')); };

    let asked = false;
    const load = async () => {
      if (asked) return; asked = true;
      try {
        const res = await fetch(root.dataset.objeto); if (!res.ok) return;
        if (!build(await res.arrayBuffer())) return;
        root.prepend(canvas); colors(); size(); ready = true; root.classList.add('is-vivo'); mando.classList.add('is-vivo'); kick();
      } catch (e) { /* queda la imagen fija */ } finally { avisar(); }
    };
    new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; if (visible) { load(); last = performance.now(); kick(); } }), { rootMargin: '200px 0px' }).observe(root);
  };

  document.querySelectorAll('[data-objeto]').forEach(mount);
})();
