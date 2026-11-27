import gsap from 'gsap';
import { soundEngine } from './audio.js';

const SKIP_MOTION_KEY = 'stf_skip_transitions';
const LAST_TRANSITION_KEY = 'stf_last_transition';

export function isReducedMotion() {
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    localStorage.getItem(SKIP_MOTION_KEY) === 'true'
  );
}

export function setSkipTransitions(val) {
  localStorage.setItem(SKIP_MOTION_KEY, val ? 'true' : 'false');
}

export function getSkipTransitions() {
  return localStorage.getItem(SKIP_MOTION_KEY) === 'true';
}

function buildTransitionStage() {
  let stage = document.getElementById('page-transition');
  if (stage) return stage;

  stage = document.createElement('div');
  stage.id = 'page-transition';
  stage.className = 'transition-stage';
  stage.setAttribute('aria-hidden', 'true');

  // Generate petals & stars markup
  const petalColors = ['#FBE8DA', '#E46E5A', '#7BBFB8', '#F6E299', '#DCE8DC', '#2C5740'];
  const petalsHtml = Array.from({ length: 10 }, (_, idx) => {
    const angle = idx * 36;
    const color = petalColors[idx % petalColors.length];
    return `<div class="bloom-petal" style="background:${color}; transform: rotate(${angle}deg) translateY(-40px) scale(0.1);"></div>`;
  }).join('');

  const starsHtml = Array.from({ length: 18 }, (_, idx) => {
    const angle = (idx / 18) * Math.PI * 2;
    const dist = 12 + (idx % 3) * 14;
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    return `<svg class="transition-star" data-sx="${x}" data-sy="${y}" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 6.8L22 10l-5.5 4.7 1.8 7.3L12 18.2 5.7 22l1.8-7.3L2 10l7.4-1.2z"/></svg>`;
  }).join('');

  stage.innerHTML = `
    <div class="transition-backdrop"></div>

    <div class="transition-layer layer-bloom" style="background: rgba(250, 247, 238, 0.25);">
      <div class="bloom-ring">${petalsHtml}</div>
    </div>

    <div class="transition-layer layer-stars">
      <div class="star-field">${starsHtml}</div>
    </div>

    <div class="transition-layer layer-frame" style="background: rgba(252, 249, 244, 0.88);">
      <div class="zoom-frame-card">
        <span class="zoom-frame-inner">Chapter IV — Observations</span>
      </div>
    </div>

    <div class="transition-layer layer-postcard" style="background: rgba(251, 247, 240, 0.65);">
      <div class="flip-postcard">
        <div class="postcard-face postcard-front">
          <span class="eyebrow" style="color:#5E1E2B;">Postcard — Page 04</span>
          <span class="font-serif" style="font-size:1.65rem; font-style:italic;">Proceeding at your own risk...</span>
          <span class="hand-note" style="color:#C78D94;">next stop: the flirt zone</span>
        </div>
        <div class="postcard-face postcard-back">
          <span class="eyebrow" style="color:#F0A37E;">Chapter V</span>
          <span class="font-serif" style="font-size:1.8rem;">The Flirt Zone</span>
          <span class="hand-note" style="color:#F0A37E;">mildly dramatic</span>
        </div>
      </div>
    </div>

    <div class="transition-layer layer-fold">
      <div class="fold-panel-top"></div>
      <div class="fold-panel-bottom"></div>
    </div>

    <div class="transition-layer layer-botanical cream-botanical-layer">
      <svg class="cream-branch-svg top-left" viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path class="branch-path" d="M10 10 C70 50, 95 115, 175 145" />
        <path class="branch-path" d="M62 54 C95 36, 128 38, 152 24" />
        <path class="branch-path" d="M104 95 C90 132, 85 162, 108 195" />
        <circle class="branch-bud" cx="176" cy="145" r="7" fill="#DFABA9" stroke="none" />
        <circle class="branch-bud" cx="154" cy="24" r="6" fill="#CBBEDB" stroke="none" />
        <circle class="branch-bud" cx="108" cy="195" r="6" fill="#DFABA9" stroke="none" />
      </svg>
      <svg class="cream-branch-svg bottom-right" viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path class="branch-path" d="M10 10 C70 50, 95 115, 175 145" />
        <path class="branch-path" d="M62 54 C95 36, 128 38, 152 24" />
        <path class="branch-path" d="M104 95 C90 132, 85 162, 108 195" />
        <circle class="branch-bud" cx="176" cy="145" r="7" fill="#DFABA9" stroke="none" />
        <circle class="branch-bud" cx="154" cy="24" r="6" fill="#CBBEDB" stroke="none" />
      </svg>
    </div>

    <button type="button" class="transition-skip-btn">Skip →</button>
  `;

  document.body.appendChild(stage);
  return stage;
}

let isNavigating = false;

export function navigateWithTransition(targetUrl, type = 'fade') {
  if (!targetUrl || isNavigating) return;
  isNavigating = true;
  sessionStorage.setItem(LAST_TRANSITION_KEY, type);

  if (isReducedMotion()) {
    gsap.to('body', {
      opacity: 0,
      duration: 0.16,
      onComplete: () => {
        window.location.href = targetUrl;
      },
    });
    return;
  }

  const stage = buildTransitionStage();
  const backdrop = stage.querySelector('.transition-backdrop');
  const skipBtn = stage.querySelector('.transition-skip-btn');
  stage.classList.add('is-active');

  const go = () => {
    window.location.href = targetUrl;
  };

  skipBtn.onclick = go;
  gsap.to(skipBtn, { opacity: 1, duration: 0.25, delay: 0.15 });

  const tl = gsap.timeline({
    onComplete: go,
  });

  soundEngine.playSfx(type === 'stars' ? 'sparkle' : type === 'postcard' ? 'flip' : 'bloom');

  if (type === 'bloom') {
    const layer = stage.querySelector('.layer-bloom');
    const petals = layer.querySelectorAll('.bloom-petal');
    gsap.set(layer, { opacity: 1 });
    gsap.set(backdrop, { background: '#FAF7EE' });

    tl.to(
      petals,
      {
        scale: 3.4,
        rotation: (i) => i * 36 + 22,
        duration: 0.85,
        stagger: 0.03,
        ease: 'power3.out',
      },
      0
    ).to(backdrop, { opacity: 1, duration: 0.55, ease: 'power2.inOut' }, 0.45);
  } else if (type === 'stars') {
    const layer = stage.querySelector('.layer-stars');
    const stars = layer.querySelectorAll('.transition-star');
    gsap.set(layer, { opacity: 0 });
    gsap.set(backdrop, { background: '#FCF9F4' });

    tl.to(layer, { opacity: 1, duration: 0.25 }, 0)
      .to(
        stars,
        {
          x: (i, el) => Number(el.dataset.sx) * 24,
          y: (i, el) => Number(el.dataset.sy) * 24,
          scale: 4.5,
          rotation: 180,
          opacity: 1,
          duration: 0.85,
          stagger: 0.02,
          ease: 'power2.in',
        },
        0.1
      )
      .to(backdrop, { opacity: 1, duration: 0.4, ease: 'power2.inOut' }, 0.68);
  } else if (type === 'frame') {
    const layer = stage.querySelector('.layer-frame');
    const card = layer.querySelector('.zoom-frame-card');
    gsap.set(layer, { opacity: 0 });
    gsap.set(card, { scale: 0.35, opacity: 0 });
    gsap.set(backdrop, { background: '#FBF7F0' });

    tl.to(layer, { opacity: 1, duration: 0.2 }, 0)
      .to(card, { scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.05)
      .to(card, { scale: 6.5, duration: 0.55, ease: 'power3.in' }, 0.5)
      .to(backdrop, { opacity: 1, duration: 0.35 }, 0.72);
  } else if (type === 'postcard') {
    const layer = stage.querySelector('.layer-postcard');
    const card = layer.querySelector('.flip-postcard');
    gsap.set(layer, { opacity: 0 });
    gsap.set(card, { scale: 0.8, rotateY: 0, opacity: 0 });
    gsap.set(backdrop, { background: '#231015' });

    tl.to(layer, { opacity: 1, duration: 0.2 }, 0)
      .to(card, { scale: 1, opacity: 1, duration: 0.35, ease: 'power2.out' }, 0.05)
      .to(card, { rotateY: 180, scale: 1.08, duration: 0.65, ease: 'power2.inOut' }, 0.38)
      .to(backdrop, { opacity: 1, duration: 0.4 }, 0.8);
  } else if (type === 'fold') {
    const layer = stage.querySelector('.layer-fold');
    const top = layer.querySelector('.fold-panel-top');
    const bottom = layer.querySelector('.fold-panel-bottom');
    gsap.set(layer, { opacity: 1 });
    gsap.set(top, { rotateX: -95 });
    gsap.set(bottom, { rotateX: 95 });
    gsap.set(backdrop, { background: '#F2EAD9' });

    tl.to(top, { rotateX: 0, duration: 0.6, ease: 'power3.inOut' }, 0)
      .to(bottom, { rotateX: 0, duration: 0.6, ease: 'power3.inOut' }, 0.08)
      .to(backdrop, { opacity: 1, duration: 0.35 }, 0.65);
  } else if (type === 'botanical-cream') {
    const layer = stage.querySelector('.layer-botanical');
    const paths = layer.querySelectorAll('.branch-path');
    const buds = layer.querySelectorAll('.branch-bud');

    paths.forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set(buds, { scale: 0, transformOrigin: 'center center' });
    gsap.set(layer, { opacity: 0 });

    tl.to(layer, { opacity: 1, duration: 0.45, ease: 'power2.out' }, 0)
      .to(paths, { strokeDashoffset: 0, duration: 0.75, stagger: 0.08, ease: 'power2.out' }, 0.15)
      .to(buds, { scale: 1, duration: 0.4, stagger: 0.06, ease: 'back.out(2)' }, 0.55);
  } else if (type === 'cream-fade') {
    gsap.set(backdrop, { background: '#FDF8EE' });
    tl.to(backdrop, { opacity: 1, duration: 0.55, ease: 'power2.inOut' });
  } else {
    gsap.set(backdrop, { background: 'var(--bg)' });
    tl.to(backdrop, { opacity: 1, duration: 0.55, ease: 'power2.inOut' });
  }
}

export function playPageEntrance() {
  if (isReducedMotion()) return;
  // Let letter.html orchestrate its own entrance without double-animating
  if (document.body.dataset.page === 'letter') return;
  const mainEl = document.querySelector('main');
  if (!mainEl) return;

  gsap.fromTo(
    mainEl,
    { opacity: 0, y: 14 },
    { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out', clearProps: 'transform' }
  );
}

export function initTransitions() {
  playPageEntrance();
}
