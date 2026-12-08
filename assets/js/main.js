/* Bugsy Pest Exclusion — interacciones y transiciones */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(min-width: 861px)');
  $('#y').textContent = new Date().getFullYear();

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = target => lenis ? lenis.scrollTo(target, { offset: -88, duration: 1.4 }) : $(target)?.scrollIntoView({ behavior: 'smooth' });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2 || !$(id)) return;
    e.preventDefault(); closeMenu(); closeDropdowns();
    const dd = a.closest('.dd'); if (dd) { dd.classList.add('is-done'); dd.addEventListener('mouseleave', () => dd.classList.remove('is-done'), { once: true }); }
    if (a.dataset.svc && window.bugsySelectService) window.bugsySelectService(a.dataset.svc);
    a.blur(); scrollTo(id);
  }));

  /* ---------- split headings into words ---------- */
  $$('.split .line').forEach(line => {
    const wrap = document.createElement('span');
    wrap.innerHTML = line.innerHTML; line.innerHTML = ''; line.appendChild(wrap);
  });

  /* ---------- preloader ---------- */
  const loader = $('.loader');
  const video = $('.loader__video');
  const count = $('.loader__count span');
  const tl = gsap.timeline({ paused: true });
  let finished = false;

  function exitLoader() {
    if (finished) return; finished = true;
    gsap.timeline({ onComplete: () => { loader.remove(); document.body.classList.remove('is-loading'); lenis?.start(); ScrollTrigger.refresh(); } })
      .to('.loader__count', { yPercent: 100, opacity: 0, duration: .4, ease: 'power2.in' }, 0)
      .to('.curtain--lime', { yPercent: -100, duration: .9, ease: 'expo.inOut' }, 0)
      .to('.curtain--forest', { yPercent: -100, duration: .9, ease: 'expo.inOut' }, .12)
      .set('.loader__stage', { opacity: 0 })
      .set(loader, { background: 'transparent' })
      .to('.curtain', { yPercent: -200, duration: .9, ease: 'expo.inOut', stagger: .1 })
      .add(heroIntro(), '-=.65');
  }

  const counter = { v: 0 };
  function runCounter(duration) {
    gsap.to(counter, { v: 100, duration, ease: 'power2.inOut', onUpdate: () => count.textContent = Math.round(counter.v) });
  }

  if (reduce) {
    loader.remove(); document.body.classList.remove('is-loading');
  } else {
    // Intro con el video del logo (Higgsfield); si no arranca, animacion propia del logo
    let started = false;
    const markVideo = () => {
      if (started) return; started = true;
      loader.classList.add('has-video');
      runCounter(Math.max(1.2, (video.duration || 5) / 1.5 - .2));
    };
    const useFallback = () => {
      if (started) return; started = true;
      loader.classList.remove('has-video');
      runCounter(2.2);
      gsap.timeline({ onComplete: () => setTimeout(exitLoader, 350) })
        .fromTo('.lf-gecko', { x: '-60vw', opacity: 1, rotate: -20 }, { x: '-50%', rotate: 0, duration: 1.1, ease: 'power3.out' })
        .to('.lf-gecko', { opacity: 0, duration: .25 }, '+=.05')
        .to('.lf-logo', { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'expo.inOut' }, '-=.35');
    };
    const startVideo = () => {
      if (started) return;
      video.muted = true; video.playbackRate = 1.5;
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };
    video.addEventListener('playing', markVideo, { once: true });
    ['loadeddata', 'canplay'].forEach(ev => video.addEventListener(ev, startVideo, { once: true }));
    video.addEventListener('ended', exitLoader);
    video.addEventListener('timeupdate', () => { if (video.duration && video.currentTime > video.duration - .35) exitLoader(); });
    video.addEventListener('error', useFallback, true);
    if (video.readyState >= 2) startVideo();
    setTimeout(() => { if (!started) useFallback(); }, 3000);   // el video no arranco: animacion propia
    setTimeout(exitLoader, 6000);                               // tope
    loader.addEventListener('click', exitLoader);
  }

  /* ---------- hero intro ---------- */
  function heroIntro() {
    return gsap.timeline()
      .from('.hero__video', { scale: 1.45, duration: 2.2, ease: 'expo.out' }, 0)
      .from('.hero__title .line > span', { yPercent: 110, rotate: 4, duration: 1.2, ease: 'expo.out', stagger: .1 }, .1)
      .from('.hero .eyebrow', { opacity: 0, y: 20, duration: .8 }, .3)
      .from('.hero__lead, .hero__ctas', { opacity: 0, y: 30, duration: 1, ease: 'expo.out', stagger: .1 }, .45)
      .from('.stat', { opacity: 0, y: 30, duration: .9, ease: 'expo.out', stagger: .08 }, .6)
      .add(() => $$('.stat b').forEach(b => gsap.to(b, { innerText: +b.dataset.count, duration: 1.6, snap: { innerText: 1 }, ease: 'power2.out' })), .7)
      .from('.nav', { y: -90, opacity: 0, duration: 1, ease: 'expo.out', clearProps: 'transform' }, .4);
  }
  if (reduce) $$('.stat b').forEach(b => b.textContent = b.dataset.count);

  /* ---------- nav behaviour ---------- */
  const nav = $('.nav');
  const burger = $('.nav__burger'), menu = $('.menu');
  // menu siempre visible; se vuelve solido al salir de la portada
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => nav.classList.toggle('is-solid', self.scroll() > innerHeight * .6)
  });
  // submenus: hover con mouse; toque/clic en pantallas tactiles
  $$('.dd').forEach(dd => {
    const t = $('.dd__toggle', dd);
    t.addEventListener('click', e => {
      if (matchMedia('(hover: hover)').matches || dd.classList.contains('is-open')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      closeDropdowns(); dd.classList.add('is-open');
    }, true);
    dd.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDropdowns(); document.activeElement.blur(); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeDropdowns(); });
  // resalta en el menu la seccion visible
  const sections = [['#inicio', '.hero'], ['#nosotros', '#nosotros, #problema, #soluciones'], ['#servicios', '#servicios'], ['#areas', '#areas'], ['#clientes', '#clientes'], ['#contacto', '#cotizar, #contacto']];
  sections.forEach(([href, sel]) => {
    const item = $(`.nav__links .nav__item[href="${href}"]`);
    if (!item) return;
    $$(sel).forEach(sec => ScrollTrigger.create({
      trigger: sec, start: 'top 45%', end: 'bottom 45%',
      onToggle: st => {
        if (st.isActive) { $$('.nav__item.is-active').forEach(x => x.classList.remove('is-active')); item.classList.add('is-active'); }
        else item.classList.remove('is-active');
      }
    }));
  });
  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    open ? lenis?.stop() : lenis?.start();
  });
  function closeDropdowns() { $$('.dd.is-open').forEach(d => d.classList.remove('is-open')); }
  function closeMenu() {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); menu.setAttribute('aria-hidden', true); lenis?.start();
  }

  /* ---------- video de portada: reproduciendo desde que abre la pagina ---------- */
  const hv = $('.hero__video');
  const playHero = () => { hv.muted = true; hv.defaultMuted = true; const p = hv.play(); if (p && p.catch) p.catch(() => {}); };
  playHero();
  ['loadedmetadata', 'canplay'].forEach(ev => hv.addEventListener(ev, playHero));
  hv.addEventListener('pause', () => { if (!document.hidden) setTimeout(playHero, 150); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) playHero(); });
  // el modo ahorro de bateria del iPhone bloquea el autoplay: arranca al primer toque o scroll
  ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(ev => addEventListener(ev, () => { if (hv.paused) playHero(); }, { passive: true }));

  /* ---------- progress gecko ---------- */
  gsap.to('.progress__bar', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
  gsap.to('.progress__gecko', { left: '100%', ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  if (reduce) return;

  /* ---------- hero parallax ---------- */
  gsap.to('.hero__media', { yPercent: 25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__inner', { yPercent: -20, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });

  /* ---------- ticker reacts to scroll velocity ---------- */
  const tick = gsap.to('.ticker__track', { xPercent: -50, duration: 22, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    trigger: '.ticker', start: 'top bottom', end: 'bottom top',
    onUpdate: s => {
      const v = s.getVelocity() / 300;
      gsap.to(tick, { timeScale: gsap.utils.clamp(-6, 6, 1 + v), duration: .2, overwrite: true });
      gsap.to(tick, { timeScale: 1, duration: 1, delay: .25 });
    }
  });

  /* ---------- headings (except hero) ---------- */
  $$('.split').forEach(el => {
    if (el.closest('.hero')) return;
    gsap.from($$('.line > span', el), {
      yPercent: 110, rotate: 3, duration: 1.1, ease: 'expo.out', stagger: .08,
      scrollTrigger: { trigger: el, start: 'top 85%' }
    });
  });
  $$('.reveal-up').forEach(el => {
    if (el.closest('.hero')) return;
    gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('.eyebrow').forEach(el => {
    if (el.closest('.hero')) return;
    gsap.from(el, { x: -20, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });

  /* ---------- image clip reveal + inner parallax ---------- */
  $$('.img-reveal').forEach(fig => {
    gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: fig, start: 'top 80%' } });
    gsap.fromTo($('img', fig), { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- pillars ---------- */
  gsap.from('.pillar', { y: 80, opacity: 0, rotate: 2, duration: 1.1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.pillars', start: 'top 85%' } });

  /* ---------- section rounding: problem slides over ---------- */
  gsap.from('.problem', { borderRadius: '0px', scrollTrigger: { trigger: '.problem', start: 'top bottom', end: 'top 40%', scrub: true } });

  /* ---------- risk rings draw ---------- */
  $$('.risk').forEach((r, i) => {
    const t = gsap.timeline({ scrollTrigger: { trigger: '.risks', start: 'top 80%' } });
    t.from(r, { scale: .7, opacity: 0, duration: 1, ease: 'expo.out', delay: i * .12 })
     .to($('.risk__arc', r), { strokeDashoffset: 327 * (1 - [.72, .58, .85, .66][i]), duration: 1.6, ease: 'power3.inOut' }, '<.1')
     .from($('p', r), { opacity: 0, y: 12, duration: .6 }, '<.4');
  });

  /* ---------- solutions: panel expands from a pill ---------- */
  gsap.fromTo('.solutions__panel',
    { clipPath: 'inset(6% 12% 0% 12% round 80px)' },
    { clipPath: 'inset(0% 0% 0% 0% round 48px)', ease: 'none', scrollTrigger: { trigger: '.solutions', start: 'top 90%', end: 'top 15%', scrub: true } });
  gsap.from('.solutions__tech', { x: 120, opacity: 0, rotate: 8, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.solutions__tech', start: 'top 90%' } });
  $$('.sol').forEach(s => gsap.from(s, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 88%' } }));

  /* ---------- services rows + hover image ---------- */
  gsap.from('.svc__row', { y: 50, opacity: 0, duration: .9, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: '.svc', start: 'top 85%' } });
  const float = $('.svc__float'), fimg = $('img', float);
  const xTo = gsap.quickTo(float, 'left', { duration: .6, ease: 'power3' });
  const yTo = gsap.quickTo(float, 'top', { duration: .6, ease: 'power3' });
  $$('.svc__row').forEach(row => {
    row.addEventListener('mouseenter', () => { fimg.src = row.dataset.img; float.classList.add('is-on'); });
    row.addEventListener('mouseleave', () => float.classList.remove('is-on'));
  });
  $('.svc').addEventListener('mousemove', e => { xTo(e.clientX + 170); yTo(e.clientY); });

  /* ---------- areas: horizontal pinned gallery (desktop) ---------- */
  ScrollTrigger.matchMedia({
    '(min-width: 861px)': () => {
      const track = $('.areas__track');
      const dist = () => track.scrollWidth - innerWidth + $('.areas__intro').offsetWidth * .35;
      const h = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.areas', pin: '.areas__pin', start: 'top top', end: () => '+=' + dist(), scrub: .6, invalidateOnRefresh: true }
      });
      $$('.area').forEach(a => {
        gsap.fromTo($('img', a), { scale: 1.35 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: a, containerAnimation: h, start: 'left right', end: 'right left', scrub: true } });
        gsap.from(a, { y: 80, rotate: 3, opacity: .3, ease: 'none', scrollTrigger: { trigger: a, containerAnimation: h, start: 'left 105%', end: 'left 60%', scrub: true } });
      });
    }
  });

  /* ---------- contact & footer ---------- */
  gsap.from('.qform-wrap, .explorer', { y: 80, opacity: 0, rotate: -2, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.quote__grid', start: 'top 85%' } });
  gsap.from('.ccard', { y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.contact__cards', start: 'top 85%' } });
  gsap.from('.contact__list li', { x: -40, opacity: 0, duration: .9, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.contact__list', start: 'top 85%' } });
  gsap.from('.footer__word', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.from('.permits', { scale: .92, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.permits', start: 'top 90%' } });

  /* ---------- magnetic buttons ---------- */
  if (desktop.matches) $$('.btn, .wa').forEach(b => {
    b.addEventListener('mousemove', e => {
      const r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .5, ease: 'power3' });
    });
    b.addEventListener('mouseleave', () => gsap.to(b, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1,.4)' }));
  });
})();

/* ---------- cotizador ---------- */
(() => {
  const SERVICES = [
    { id: 'cucarachas', name: 'Control de cucarachas', img: 'assets/img/serv-interior.webp',
      desc: 'Eliminación efectiva en áreas residenciales y comerciales con gel, cebos y aplicación residual en puntos críticos.',
      inc: ['Inspección de cocinas, baños y registros', 'Aplicación de gel y cebos de bajo olor', 'Tratamiento residual en grietas y desagües', 'Visita de seguimiento a los 15 días'],
      freq: 'Mensual', resp: '24–48 h', gar: '30 días' },
    { id: 'roedores', name: 'Control de roedores', img: 'assets/img/area-almacenes.webp',
      desc: 'Control y prevención de infestaciones de ratas y ratones con estaciones de cebo seguras y sellado de accesos.',
      inc: ['Identificación de rutas y madrigueras', 'Estaciones de cebo con cierre de seguridad', 'Sellado de puntos de entrada', 'Mapa de estaciones y reporte'],
      freq: 'Mensual', resp: '24 h', gar: '60 días' },
    { id: 'hormigas', name: 'Control de hormigas', img: 'assets/img/serv-plantas.webp',
      desc: 'Control y prevención de infestaciones, atacando la colonia completa y no solo las hormigas visibles.',
      inc: ['Localización de nidos y senderos', 'Cebos de transferencia a la colonia', 'Barrera perimetral exterior', 'Recomendaciones de prevención'],
      freq: 'Trimestral', resp: '48 h', gar: '30 días' },
    { id: 'mosquitos', name: 'Control de mosquitos', img: 'assets/img/serv-exterior.webp',
      desc: 'Reducción y prevención en áreas expuestas: jardines, terrazas, piscinas y áreas comunes de hoteles y residenciales.',
      inc: ['Eliminación de criaderos', 'Nebulización en áreas verdes', 'Larvicida en aguas estancadas', 'Plan para temporada de lluvias'],
      freq: 'Mensual', resp: '24–48 h', gar: '15 días' },
    { id: 'comejen', name: 'Tratamiento contra comején', img: 'assets/img/area-construccion.webp',
      desc: 'Protección estructural en obras y edificaciones, desde la etapa de cimentación hasta estructuras existentes.',
      inc: ['Tratamiento de suelo pre-construcción', 'Inyección en madera y muros afectados', 'Certificado de tratamiento para la obra', 'Monitoreo post-tratamiento'],
      freq: 'Anual', resp: '72 h', gar: 'Hasta 5 años' },
    { id: 'preventivo', name: 'Programas preventivos', img: 'assets/img/inspeccion.webp',
      desc: 'Mantenimiento para evitar futuras infestaciones, ideal para restaurantes, oficinas, almacenes y condominios.',
      inc: ['Calendario de visitas programadas', 'Monitoreo con trampas y estaciones', 'Bitácora para inspecciones sanitarias', 'Técnico asignado a tu cuenta'],
      freq: 'Mensual o trimestral', resp: 'Prioritaria', gar: 'Mientras dure el contrato' }
  ];
  const $ = (s, c = document) => c.querySelector(s);
  const pick = $('#svcPick'), card = $('#svcCard'), fSvc = $('#fServicio');
  pick.innerHTML = SERVICES.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  fSvc.innerHTML = '<option value="">Selecciona…</option>' + SERVICES.map(s => `<option value="${s.id}">${s.name}</option>`).join('') + '<option value="otro">Otro / no estoy seguro</option>';

  function show(id, animate = true) {
    const s = SERVICES.find(x => x.id === id); if (!s) return;
    const fill = () => {
      $('img', card).src = s.img; $('img', card).alt = s.name;
      $('h3', card).textContent = s.name;
      $('.explorer__desc', card).textContent = s.desc;
      $('.explorer__list', card).innerHTML = s.inc.map(x => `<li>${x}</li>`).join('');
      card.querySelector('[data-k=freq]').textContent = s.freq;
      card.querySelector('[data-k=resp]').textContent = s.resp;
      card.querySelector('[data-k=gar]').textContent = s.gar;
    };
    if (!animate || !window.gsap) return fill();
    gsap.timeline()
      .to(card, { opacity: 0, y: 14, duration: .2, ease: 'power2.in', onComplete: fill })
      .to(card, { opacity: 1, y: 0, duration: .5, ease: 'expo.out' })
      .fromTo($('img', card), { scale: 1.15 }, { scale: 1, duration: .9, ease: 'expo.out' }, '<');
  }
  show(SERVICES[0].id, false);
  // usado por el menu: Servicios > [servicio] muestra su ficha en el cotizador
  window.bugsySelectService = id => { if (!SERVICES.some(s => s.id === id)) return; pick.value = fSvc.value = id; show(id); };
  pick.addEventListener('change', () => { show(pick.value); if (!fSvc.value || fSvc.value !== pick.value) fSvc.value = pick.value; });
  fSvc.addEventListener('change', () => { if (SERVICES.some(s => s.id === fSvc.value)) { pick.value = fSvc.value; show(fSvc.value); } });
  // service rows elsewhere preselect the quote
  document.querySelectorAll('.svc__row').forEach((row, i) => {
    row.style.cursor = 'pointer';
    row.addEventListener('click', () => { pick.value = fSvc.value = SERVICES[i].id; show(SERVICES[i].id); document.querySelector('.nav__cta').click(); });
  });

  /* stepper */
  const form = $('#quoteForm'), steps = [...form.querySelectorAll('.qstep')], dots = [...form.querySelectorAll('.qform__steps li')];
  const bPrev = $('[data-prev]', form), bNext = $('[data-next]', form), bSend = $('[data-send]', form), err = $('.qform__err', form);
  let cur = 0;
  function go(n) {
    steps[cur].classList.remove('is-on'); cur = n; steps[cur].classList.add('is-on');
    dots.forEach((d, i) => d.classList.toggle('is-on', i <= cur));
    bPrev.hidden = cur === 0; bNext.hidden = cur === steps.length - 1; bSend.hidden = cur !== steps.length - 1;
    err.textContent = '';
  }
  function valid(step) {
    let ok = true;
    step.querySelectorAll('[required]').forEach(el => {
      const bad = el.type === 'checkbox' ? !el.checked : !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value)) || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 10);
      el.classList.toggle('is-invalid', bad); if (bad) ok = false;
    });
    err.textContent = ok ? '' : 'Revisa los campos marcados en rojo.';
    return ok;
  }
  form.addEventListener('input', e => e.target.classList.remove('is-invalid'));
  bNext.addEventListener('click', () => valid(steps[cur]) && go(cur + 1));
  bPrev.addEventListener('click', () => go(cur - 1));

  /* submit → ticket pendiente de validación */
  const ticket = $('#ticket');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!valid(steps[cur])) return;
    const d = Object.fromEntries(new FormData(form));
    const svcName = (SERVICES.find(s => s.id === d.servicio) || { name: 'Otro / por definir' }).name;
    const ref = 'BUG-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000));
    const record = { ref, estado: 'Pendiente de validación', fecha: new Date().toISOString(), ...d, servicio: svcName };
    try { const all = JSON.parse(localStorage.getItem('bugsy_solicitudes') || '[]'); all.push(record); localStorage.setItem('bugsy_solicitudes', JSON.stringify(all)); } catch (_) {}

    $('[data-t=ref]', ticket).textContent = ref;
    $('[data-t=canal]', ticket).textContent = d.canal.toLowerCase();
    const rows = [['Servicio', svcName], ['Visita', d.visita], ['Espacio', d.espacio + ' · ' + d.tamano], ['Zona', d.zona], ['Nombre', d.nombre + (d.empresa ? ' — ' + d.empresa : '')], ['Contacto', d.telefono]];
    $('.ticket__sum', ticket).innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${String(v).replace(/</g, '&lt;')}</dd></div>`).join('');
    const msg = `Hola Bugsy, envié la solicitud de cotización ${ref}.\n\nServicio: ${svcName}\nVisita: ${d.visita}\nEspacio: ${d.espacio} (${d.tamano})\nZona: ${d.zona}\nNivel: ${d.nivel}\n${d.fecha ? 'Fecha preferida: ' + d.fecha + '\n' : ''}${d.detalles ? 'Detalles: ' + d.detalles + '\n' : ''}\nNombre: ${d.nombre}${d.empresa ? ' (' + d.empresa + ')' : ''}\nTeléfono: ${d.telefono}\nCorreo: ${d.correo}`;
    $('[data-t=wa]', ticket).href = 'https://wa.me/18099917510?text=' + encodeURIComponent(msg);

    form.hidden = true; ticket.hidden = false;
    if (window.gsap) gsap.from('.ticket__badge', { scale: 0, rotate: -90, duration: .8, ease: 'back.out(2)' });
  });
  $('[data-t=new]', ticket).addEventListener('click', () => { form.reset(); go(0); ticket.hidden = true; form.hidden = false; });
})();
