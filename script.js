/* =====================================================================
   JFL Studio 360 — V9 · Órbita · Interacción
   Sin dependencias. El objeto 3D vive en objeto.js.
   ===================================================================== */
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- */
  /* Tema: papel (claro) / tinta (oscuro)                             */
  /* ---------------------------------------------------------------- */
  const header = document.querySelector('.site-header');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const syncMeta = () => themeMeta?.setAttribute('content', root.dataset.theme === 'dark' || header?.classList.contains('sf-tinta') ? '#151338' : '#FBF3E3');
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('jfl-theme', next); } catch (e) {}
    syncMeta();
  }));

  /* ---------------------------------------------------------------- */
  /* Header: filete al hacer scroll y fondo tinta sobre la portada    */
  /* ---------------------------------------------------------------- */
  const portada = document.querySelector('[data-portada]');
  const onScroll = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 8);
    if (portada && header) {
      const over = portada.getBoundingClientRect().bottom > header.offsetHeight;
      if (over !== header.classList.contains('sf-tinta')) { header.classList.toggle('sf-tinta', over); syncMeta(); }
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); syncMeta();

  /* ---------------------------------------------------------------- */
  /* Pantalla de carga                                                */
  /* La órbita se dibuja con el avance real (tipografías, imágenes y  */
  /* objeto 3D). Al cerrarse, el logo viaja al header y la órbita se  */
  /* abre hasta rodear el producto de la portada.                     */
  /* La clase .carga-on la pone el <head>: solo al entrar al sitio o  */
  /* recargar, nunca al pasar de una página a otra.                   */
  /* ---------------------------------------------------------------- */
  const carga = document.querySelector('[data-carga]');
  if (carga && root.classList.contains('carga-on')) {
    const MIN = 1200, MAX = 5500, SALIDA = 1450, N = 120, INICIO = 40; // ms, ms, ms, puntos, grados
    const logo = carga.querySelector('.carga-logo');
    const [atras, frente] = carga.querySelectorAll('.carga-orbita path');
    const punto = carga.querySelector('.carga-orbita circle');
    const marca = document.querySelector('.marca svg');
    const objeto = document.querySelector('[data-portada] [data-objeto]');
    const tau = Math.PI * 2;
    const lim = (v) => Math.max(0, Math.min(1, v));
    const mix = (a, b, e) => a + (b - a) * e;

    /* Geometría de la carga: órbita centrada y logo adentro */
    const medir = () => {
      const w = carga.clientWidth, h = carga.clientHeight, rx = Math.min(w * 0.4, h * 0.42, 280), ry = rx * 0.47, g = -13 * Math.PI / 180;
      const pts = Array.from({ length: N }, (_, i) => { const a = (i / N) * tau, x = rx * Math.cos(a), y = ry * Math.sin(a); return [w / 2 + x * Math.cos(g) - y * Math.sin(g), h / 2 + x * Math.sin(g) + y * Math.cos(g)]; });
      logo.style.width = `${rx * 0.9}px`;
      return { w, h, pts, trazo: 2, punto: 5.5 };
    };
    let A = medir();

    /* Dibuja el arco desde INICIO, en dos mitades: la de atrás queda debajo del logo */
    const en = (pts, u) => { const k = ((u % 1) + 1) % 1 * N, i = Math.floor(k) % N, j = (i + 1) % N, f = k - Math.floor(k); return [mix(pts[i][0], pts[j][0], f), mix(pts[i][1], pts[j][1], f)]; };
    const trazar = (pts, p, trazo, r) => {
      const d = ['', '']; let antes = -1; const pasos = Math.max(2, Math.ceil(N * p));
      for (let i = 0; i <= pasos; i++) {
        const u = INICIO / 360 + (p * i) / pasos, q = en(pts, u), lado = (((u % 1) + 1) % 1) < 0.5 ? 1 : 0, xy = `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
        if (lado !== antes && antes >= 0) d[antes] += `L${xy}`;
        d[lado] += (lado === antes ? 'L' : 'M') + xy; antes = lado;
      }
      atras.setAttribute('d', d[0]); frente.setAttribute('d', d[1]);
      [atras, frente].forEach((el) => el.setAttribute('stroke-width', trazo.toFixed(2)));
      const c = en(pts, INICIO / 360 + p); punto.setAttribute('cx', c[0].toFixed(1)); punto.setAttribute('cy', c[1].toFixed(1)); punto.setAttribute('r', r.toFixed(2));
    };

    /* Avance real */
    const tareas = [
      document.fonts ? document.fonts.ready : null,
      new Promise((ok) => (document.readyState === 'complete' ? ok() : window.addEventListener('load', ok, { once: true }))),
      objeto && new Promise((ok) => (objeto.dataset.estado === 'listo' ? ok() : objeto.addEventListener('objeto:listo', ok, { once: true }))),
    ].filter(Boolean);
    let hechas = 0; tareas.forEach((x) => x.then(() => { hechas += 1; }));

    let t0 = 0, antes = 0, visto = 0, sale = 0, B = null, vuelo = null;
    const cerrar = () => {
      root.classList.remove('carga-on', 'carga-sale', 'carga-interna'); objeto?.objeto3d?.verOrbita(1);
      window.removeEventListener('resize', remedir); syncMeta();
    };
    const remedir = () => { if (!sale) A = medir(); else cerrar(); };
    const salir = (t) => {
      sale = t;
      const l = logo.getBoundingClientRect(), m = marca.getBoundingClientRect();
      vuelo = { x: m.left - l.left, y: m.top - l.top, s: m.width / l.width };
      if (objeto && window.scrollY < 80) { B = objeto.objeto3d?.orbita(N) || null; if (B) objeto.objeto3d.verOrbita(0); }
      if (!B) B = { pts: A.pts.map(([x, y]) => [A.w / 2 + (x - A.w / 2) * 3.4, A.h / 2 + (y - A.h / 2) * 3.4]), trazo: 2, punto: 5.5, suelta: true };
      logo.style.color = getComputedStyle(marca).color;
      root.classList.toggle('carga-interna', !!B.suelta); // el fondo espera a que llegue el logo
      root.classList.add('carga-sale');
    };
    const cuadro = (t) => {
      if (!root.classList.contains('carga-on')) return cerrar();
      if (!t0) { t0 = t; antes = t; }
      const dt = Math.min(t - antes, 50); antes = t;
      if (!sale) {
        const reloj = lim((t - t0) / MIN), listo = hechas === tareas.length || t - t0 > MAX;
        const meta = listo ? reloj : Math.min(reloj, 0.12 + 0.8 * (hechas / tareas.length) + 0.06 * lim((t - t0) / MAX));
        visto = Math.max(visto, mix(visto, meta, 1 - Math.pow(0.0015, dt / 1000)));
        if (listo && reloj === 1 && visto > 0.985) visto = 1;
        trazar(A.pts, Math.max(visto, 0.004), A.trazo, A.punto);
        if (visto === 1) salir(t);
      } else {
        const k = lim((t - sale) / SALIDA);
        const o = lim((k - 0.06) / 0.94), e = 1 - Math.pow(1 - o, 4);                                   // la órbita se abre
        const v = lim((k - 0.03) / 0.45), f = v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; // el logo viaja
        trazar(A.pts.map((a, i) => [mix(a[0], B.pts[i][0], e), mix(a[1], B.pts[i][1], e)]), 1, mix(A.trazo, B.trazo, e), mix(A.punto, B.punto, e));
        const cruce = lim((k - 0.62) / 0.3);
        carga.style.setProperty('--orbita-o', B.suelta ? 1 - lim(o / 0.5) : 1 - cruce);
        if (!B.suelta) objeto.objeto3d.verOrbita(cruce);
        logo.style.transform = `translate(${mix(0, vuelo.x, f).toFixed(2)}px,${mix(0, vuelo.y, f).toFixed(2)}px) scale(${mix(1, vuelo.s, f).toFixed(4)})`;
        if (k === 1) return cerrar();
      }
      requestAnimationFrame(cuadro);
    };
    window.addEventListener('resize', remedir);
    carga.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    themeMeta?.setAttribute('content', '#151338');
    requestAnimationFrame(cuadro);
  }

  /* ---------------------------------------------------------------- */
  /* Menú mobile                                                      */
  /* ---------------------------------------------------------------- */
  const menuBtn = document.querySelector('[data-menu]');
  const nav = document.getElementById('site-nav');
  const behind = [...document.querySelectorAll('main, .cierre, .pie, .skip')]; // lo de atrás no recibe foco ni toques
  const setMenu = (open) => {
    if (!nav || !menuBtn) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Cerrar' : 'Menú';
    nav.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    behind.forEach((el) => { el.inert = open; });
    if (open) nav.querySelector('a')?.focus({ preventScroll: true });
  };
  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuBtn?.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------------------------------------------------------------- */
  /* La órbita se dibuja una vez, cuando la escena entra en pantalla  */
  /* ---------------------------------------------------------------- */
  const scenes = document.querySelectorAll('[data-vista]');
  if (reduced || !('IntersectionObserver' in window)) scenes.forEach((s) => s.classList.add('en-vista'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('en-vista'); io.unobserve(e.target); } }), { threshold: 0.3 });
    scenes.forEach((s) => io.observe(s));
  }

  /* ---------------------------------------------------------------- */
  /* Proceso: cada etapa avanza 60° en el dial                        */
  /* ---------------------------------------------------------------- */
  document.querySelectorAll('[data-proceso]').forEach((p) => {
    const dial = p.querySelector('.dial');
    const num = p.querySelector('[data-grados]');
    const steps = [...p.querySelectorAll('[data-etapa]')];
    const go = (n) => {
      dial.style.setProperty('--avance', n / steps.length);
      num.textContent = `${n * 60}°`;
      steps.forEach((s, i) => (i === n - 1 ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current')));
    };
    steps.forEach((s, i) => {
      s.addEventListener('click', () => go(i + 1));
      s.addEventListener('focus', () => go(i + 1));
      s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(i + 1); });
    });
    go(steps.length);
  });

  /* ---------------------------------------------------------------- */
  /* Carrusel de trabajos (scroll-snap nativo)                        */
  /* ---------------------------------------------------------------- */
  document.querySelectorAll('[data-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('[data-track]');
    const items = [...track.children];
    const prev = carousel.querySelector('[data-prev]');
    const next = carousel.querySelector('[data-next]');
    const current = carousel.querySelector('[data-current]');
    if (!items.length) return;

    const last = items.length - 1;
    let pos = 0;   // posición de destino (o actual) del recorrido
    let index = 0; // pieza que se muestra en el contador

    // Posición de cada pieza relativa a la primera (el padding lateral lo resuelve el snap)
    const offsetOf = (i) => items[i].offsetLeft - items[0].offsetLeft;
    const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);
    const nearestTo = (x) => items.reduce((best, _, i) => (Math.abs(offsetOf(i) - x) < Math.abs(offsetOf(best) - x) ? i : best), 0);
    // Las últimas piezas no llegan a alinearse al inicio: el final del recorrido cuenta como la última
    const indexAt = (x) => (x >= maxScroll() - 2 ? last : nearestTo(x));

    const render = () => {
      if (current) current.textContent = String(index + 1);
      if (prev) prev.disabled = pos <= 2;
      if (next) next.disabled = pos >= maxScroll() - 2;
    };
    const scrollToLeft = (left) => {
      const from = track.scrollLeft;
      const target = pos = Math.max(0, Math.min(left, maxScroll()));
      index = indexAt(pos);
      track.scrollTo({ left: pos, behavior: reduced ? 'auto' : 'smooth' });
      render();
      // Red de seguridad: si el scroll suave no arrancó (pestaña sin pintar, navegador sin soporte), posiciona directo
      if (!reduced) setTimeout(() => {
        if (pos === target && Math.abs(track.scrollLeft - from) < 1 && Math.abs(target - from) > 2) track.scrollTo({ left: target, behavior: 'auto' });
      }, 450);
    };
    const goNext = () => {
      const t = items.findIndex((_, i) => offsetOf(i) > pos + 2);
      scrollToLeft(t === -1 ? maxScroll() : offsetOf(t));
    };
    const goPrev = () => {
      let t = -1;
      items.forEach((_, i) => { if (offsetOf(i) < pos - 2) t = i; });
      scrollToLeft(t === -1 ? 0 : offsetOf(t));
    };
    // Deslizamiento manual (touch, trackpad): sincroniza cuando el scroll se asienta
    const sync = () => { pos = track.scrollLeft; index = indexAt(pos); render(); };

    prev?.addEventListener('click', goPrev);
    next?.addEventListener('click', goNext);
    if ('onscrollsnapchange' in window) track.addEventListener('scrollsnapchange', sync);
    if ('onscrollend' in window) track.addEventListener('scrollend', sync);
    else {
      let t;
      track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(sync, 140); }, { passive: true });
    }
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
    });
    window.addEventListener('resize', sync, { passive: true });
    render();
  });

  /* ---------------------------------------------------------------- */
  /* Filtros de trabajos                                              */
  /* ---------------------------------------------------------------- */
  const cases = [...document.querySelectorAll('[data-cases] .caso')];
  const filterBtns = [...document.querySelectorAll('[data-filter]')];
  if (cases.length && filterBtns.length) {
    const shown = document.querySelector('[data-shown]');
    const matches = (c, key) => key === 'all' || (c.dataset.cat || '').split(/\s+/).includes(key);
    filterBtns.forEach((b) => { const s = b.querySelector('sup'); if (s) s.textContent = cases.filter((c) => matches(c, b.dataset.filter)).length; });
    const apply = (key, fromUser) => {
      if (!filterBtns.some((b) => b.dataset.filter === key)) key = 'all';
      let n = 0;
      cases.forEach((c) => { const on = matches(c, key); c.hidden = !on; if (on) n++; });
      filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === key)));
      if (!fromUser) return;
      if (shown) shown.textContent = `${n} proyectos`;
      const url = new URL(window.location.href);
      if (key === 'all') url.searchParams.delete('f'); else url.searchParams.set('f', key);
      url.hash = '';
      history.replaceState(null, '', url);
    };
    filterBtns.forEach((b) => b.addEventListener('click', () => apply(b.dataset.filter, true)));
    const initial = new URLSearchParams(window.location.search).get('f');
    if (initial) apply(initial, false);
  }

  /* ---------------------------------------------------------------- */
  /* Contenido en redes: visor de publicaciones                       */
  /* ---------------------------------------------------------------- */
  const lb = document.querySelector('[data-lightbox]');
  if (lb && typeof lb.showModal === 'function') {
    const img = lb.querySelector('[data-lb-img]');
    const title = lb.querySelector('[data-lb-title]');
    const count = lb.querySelector('[data-lb-count]');
    const caption = lb.querySelector('[data-lb-caption]');
    const stage = lb.querySelector('[data-lb-stage]');
    let seq = [];
    let at = 0;
    let opener = null;

    const show = (i) => {
      at = (i + seq.length) % seq.length;
      const s = seq[at];
      img.src = s.src;
      img.alt = `${s.title}: imagen ${s.n} de ${s.total}, @${s.handle}`;
      title.textContent = `@${s.handle}, ${s.kind.toLowerCase()}`;
      count.textContent = `${s.n} de ${s.total}`;
      caption.textContent = s.title;
      const upcoming = seq[(at + 1) % seq.length];
      if (upcoming) new Image().src = upcoming.src; // precarga la siguiente
    };

    // Cada perfil es una secuencia continua: al terminar un carrusel sigue la próxima publicación
    document.querySelectorAll('[data-ig]').forEach((profile) => {
      const handle = profile.dataset.handle;
      const flat = [];
      [...profile.querySelectorAll('.ig-tile')].forEach((tile) => {
        const start = flat.length;
        const slides = (tile.dataset.slides || '').split('|').filter(Boolean);
        slides.forEach((src, k) => flat.push({ src, handle, kind: tile.dataset.kind, title: tile.dataset.title, n: k + 1, total: slides.length }));
        tile.addEventListener('click', () => {
          seq = flat;
          opener = tile;
          show(start);
          lb.showModal();
          root.classList.add('lb-open');
        });
      });
    });

    lb.querySelector('[data-lb-prev]')?.addEventListener('click', () => show(at - 1));
    lb.querySelector('[data-lb-next]')?.addEventListener('click', () => show(at + 1));
    lb.querySelector('[data-lb-close]')?.addEventListener('click', () => lb.close());
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    });
    // Tocar el fondo (fuera de la imagen) cierra
    stage?.addEventListener('click', (e) => { if (e.target === stage) lb.close(); });
    lb.addEventListener('close', () => {
      root.classList.remove('lb-open');
      img.removeAttribute('src');
      opener?.focus();
    });
    // Deslizar en pantallas táctiles
    let x0 = null;
    stage?.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    stage?.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1));
    });
  }

  /* ---------------------------------------------------------------- */
  /* Formulario: arma el mail listo para enviar                       */
  /* ---------------------------------------------------------------- */
  const form = document.querySelector('[data-contact-form]');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const type = String(data.get('type') || 'Sin definir');
    const message = String(data.get('message') || '').trim();
    const subject = `Consulta JFL Studio 360 — ${type}`;
    const body = `Hola JFL Studio 360,\n\n${message}\n\n—\nNombre: ${name}\nEmail: ${email}\nNecesita: ${type}`;
    const status = form.querySelector('[data-form-status]');
    if (status) status.textContent = 'Abriendo tu correo con el mensaje listo…';
    window.location.href = `mailto:jflstudio360@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  /* ---------------------------------------------------------------- */
  /* Año del pie y protección básica de imágenes                      */
  /* ---------------------------------------------------------------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  document.querySelectorAll('main img').forEach((img) => img.setAttribute('draggable', 'false'));
  ['contextmenu', 'dragstart'].forEach((evt) => document.addEventListener(evt, (e) => {
    if (e.target.closest?.('.marco, .foto, .paso-img, .ig-tile, .lb-stage')) e.preventDefault();
  }));
})();
