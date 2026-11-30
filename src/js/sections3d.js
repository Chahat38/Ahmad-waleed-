import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* ============ CERTIFICATES — SCROLL-DRIVEN DNA HELIX ============
   Adapted from the Certificate Helix design: each credential is one
   turn of a 3D spiral, climbed by page scroll (no pin, no overlap). */
export function initCertHelix() {
  const wrap = document.getElementById('certScroll');
  const stage = document.getElementById('certStage');
  const ring = document.getElementById('certRing');
  if (!wrap || !stage || !ring) return;

  const cards = [...ring.querySelectorAll('.cert-face')];
  const N = cards.length;
  if (!N) return;

  const countEl = document.getElementById('certCount');
  const capEl = document.getElementById('certCaption');
  const subEl = document.getElementById('certSub');
  const fillEl = document.getElementById('certFill');
  const hintEl = document.getElementById('certHint');
  const dotsWrap = document.getElementById('certDots');
  const viewBtn = document.getElementById('certViewBtn');

  const STEP = 22;   // degrees between certificates — tighter spiral, more cards in view
  const RISE = 28;   // vertical climb per certificate
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = n => String(n).padStart(2, '0');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

  const data = cards.map(card => ({
    title: card.dataset.detailTitle || card.querySelector('h4')?.textContent || '',
    issuer: card.querySelector('.cert-org')?.textContent.trim() || card.dataset.detailTag || '',
    date: card.querySelector('.cert-year')?.textContent.trim() || card.dataset.detailIssued || ''
  }));

  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    data.forEach((d, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', d.title);
      b.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(b);
    });
  }
  const dots = dotsWrap ? [...dotsWrap.children] : [];

  /* Full index — every credential stays visible at once, outside the spiral. */
  const indexWrap = document.getElementById('certIndex');
  let indexCards = [];
  if (indexWrap) {
    indexWrap.innerHTML = '';
    indexCards = cards.map((card, i) => {
      const src = card.querySelector('.cert-img')?.getAttribute('src') || '';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cert-index-card';
      b.setAttribute('aria-label', `Open ${data[i].title}`);

      const thumb = document.createElement('span');
      thumb.className = 'cert-index-thumb';
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.loading = 'lazy';
      thumb.appendChild(img);

      const text = document.createElement('span');
      text.className = 'cert-index-text';
      const title = document.createElement('b');
      title.textContent = data[i].title;
      const meta = document.createElement('small');
      meta.textContent = `${data[i].date} · ${data[i].issuer}`;
      text.append(title, meta);

      b.append(thumb, text);
      b.addEventListener('click', () => openDetail(card));
      indexWrap.appendChild(b);
      return b;
    });
  }

  let target = 0, cur = 0, tx = 0, ty = 0, mx = 0, my = 0, last = -1, R = 0;

  function openDetail(card) {
    /* popup.js already listens for clicks on each card's .cert-cta */
    card.querySelector('.cert-cta')?.click();
  }
  cards.forEach((card, i) => {
    card.addEventListener('click', e => {
      if (e.target.closest('.cert-cta')) return;
      if (i === clamp(Math.round(cur), 0, N - 1)) openDetail(card);
      else goTo(i);
    });
  });
  viewBtn?.addEventListener('click', () => openDetail(cards[clamp(Math.round(cur), 0, N - 1)]));

  function goTo(i) {
    const max = Math.max(1, wrap.offsetHeight - innerHeight);
    const top = wrap.getBoundingClientRect().top + scrollY + (N > 1 ? (i / (N - 1)) * max : 0);
    scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }

  function layout() {
    const w = Math.min(520, innerWidth * (innerWidth < 640 ? 0.82 : 0.72));
    R = (w / (2 * Math.tan((STEP * Math.PI) / 360))) * 1.08;
    wrap.style.height = `${(N - 1) * 62 + 110}vh`;
  }

  function onScroll() {
    const r = wrap.getBoundingClientRect();
    const max = Math.max(1, wrap.offsetHeight - innerHeight);
    target = clamp(-r.top / max, 0, 1) * (N - 1);
    if (hintEl) hintEl.style.opacity = r.top < -40 ? 0 : 1;
  }

  layout();
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { layout(); onScroll(); }, { passive: true });

  /* reduced motion — skip the spiral entirely, show an upright stack */
  if (reduced) {
    wrap.classList.add('helix-static');
    cards.forEach(card => {
      card.style.transform = '';
      card.style.opacity = '1';
      card.style.visibility = 'visible';
    });
    if (countEl) countEl.textContent = `${pad(1)}/ ${pad(N)}`;
    if (capEl) capEl.textContent = data[0].title;
    if (subEl) subEl.textContent = `${data[0].issuer} · ${data[0].date}`;
    return;
  }

  if (fine) {
    addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      tx = (e.clientX / innerWidth - 0.5) * 8;
      ty = (e.clientY / innerHeight - 0.5) * -6;
    }, { passive: true });
  }

  function frame() {
    cur += (target - cur) * 0.075;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;

    ring.style.transform =
      `rotateX(${my.toFixed(2)}deg) rotateY(${mx.toFixed(2)}deg) ` +
      `translateZ(${-R}px) rotateY(${(-cur * STEP).toFixed(2)}deg) translateY(${(-cur * RISE).toFixed(1)}px)`;

    const active = clamp(Math.round(cur), 0, N - 1);
    cards.forEach((el, i) => {
      const d = i - cur;
      const a = Math.abs(d);
      el.style.transform =
        `translate(-50%, -50%) rotateY(${i * STEP}deg) translateZ(${R}px) translateY(${i * RISE}px)`;
      el.style.opacity = String(clamp(1 - a * 0.14, 0.22, 1));
      el.style.visibility = a > 6.2 ? 'hidden' : 'visible';
      el.style.setProperty('--sh', `${(50 - d * 70).toFixed(1)}%`);
      el.classList.toggle('is-active', i === active);
    });

    if (fillEl) fillEl.style.height = `${N > 1 ? (cur / (N - 1)) * 100 : 100}%`;

    if (active !== last) {
      last = active;
      if (countEl) countEl.innerHTML = `${pad(active + 1)}<small>/ ${pad(N)}</small>`;
      if (capEl) capEl.textContent = data[active].title;
      if (subEl) subEl.textContent = `${data[active].issuer} · ${data[active].date}`;
      dots.forEach((d, i) => d.classList.toggle('on', i === active));
      indexCards.forEach((c, i) => c.classList.toggle('on', i === active));
    }
    requestAnimationFrame(frame);
  }
  frame();

  /* awards stay hidden until the helix has been fully climbed */
  const strip = document.getElementById('awardsStrip');
  if (strip) {
    gsap.from(strip, {
      y: 48, opacity: 0, duration: 0.8, ease: 'power3.out',
      scrollTrigger: {
        trigger: wrap,
        start: 'bottom 62%',
        toggleActions: 'play none none reverse',
        invalidateOnRefresh: true
      }
    });
  }
}
/* ============ VOLUNTEERING — MISSION DOSSIERS (no pin) ============
   Each folder's flap unseals as its card passes through the viewport.
   Pure scrub, no pinning → sections stay strictly sequential. */
export function initDossiers() {
  const field = document.getElementById('dosField');
  if (!field) return;

  const cards = gsap.utils.toArray('.dos-card', field);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desk = matchMedia('(min-width: 1025px)');
  if (!cards.length) return;

  if (reduced || !desk.matches) {
    gsap.set('.dos-flap', { rotationY: -150 });
    gsap.set('.dos-content', { opacity: 1, y: 0, scale: 1 });
    cards.forEach(card => {
      gsap.from(card, {
        y: 56, opacity: 0, duration: 0.75, ease: 'power3.out',
        scrollTrigger: { trigger: card, start: 'top 90%', toggleActions: 'play none none reverse' }
      });
    });
    return;
  }

  cards.forEach(card => {
    const flap = card.querySelector('.dos-flap');
    const content = card.querySelector('.dos-content');
    if (!flap || !content) return;

    gsap.timeline({
      scrollTrigger: {
        trigger: card,
        start: 'top 88%',
        end: 'center 46%',
        scrub: 0.6,
        invalidateOnRefresh: true
      }
    })
      .fromTo(flap,
        { rotationY: 14 },
        { rotationY: -150, ease: 'power1.inOut' })
      .fromTo(content,
        { y: 30, scale: 0.97, opacity: 0.25 },
        { y: 0, scale: 1, opacity: 1, ease: 'power1.out' },
        0.12);
  });
}
