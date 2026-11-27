import gsap from 'gsap';
import { soundEngine, updateReport, showToast } from './main.js';
import { isReducedMotion } from './transitions.js';

export function initFinalLetter() {
  const reduced = isReducedMotion();
  updateReport({ letterVisited: true });
  const branchPaths = document.querySelectorAll('.corner-botanical path');
  const flowerBuds = document.querySelectorAll('.corner-botanical circle');
  const petalLayer = document.getElementById('floating-petal-layer');
  const envelopeScene = document.getElementById('envelope-scene');
  const envelopeCard = document.getElementById('envelope-card');
  const heartHotspot = document.getElementById('btn-heart-hotspot');
  const clickCue = document.getElementById('click-heart-cue');
  const prefaceEl = document.getElementById('letter-preface');
  const letterWrap = document.getElementById('letter-paper-wrapper');
  const letterParagraphs = document.querySelectorAll('.letter-body p');
  const thatsItWrap = document.getElementById('thats-it-wrap');
  const thatsItBtn = document.getElementById('btn-thats-it');
  const ratingCard = document.getElementById('letter-rating-card');
  const rateBtns = document.querySelectorAll('.letter-rate-btn');
  const ratingReply = document.getElementById('rating-verdict-reply');
  const endActions = document.getElementById('letter-end-actions');
  const submitBtn = document.getElementById('btn-submit-exit');
  const exitScreen = document.getElementById('letter-exit-screen');
  let selectedRating = null;

  function showThatsItButton() {
    if (!thatsItWrap) return;
    thatsItWrap.classList.add('is-visible');
    if (!reduced) {
      gsap.fromTo(
        thatsItWrap,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
      );
    }
  }

  thatsItBtn?.addEventListener('click', () => {
    soundEngine.playSfx('chime');
    thatsItWrap?.classList.remove('is-visible');
    ratingCard?.classList.add('is-visible');
    endActions?.classList.add('is-visible');
    if (!reduced) {
      gsap.fromTo(
        [ratingCard, endActions],
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.12, ease: 'power2.out' }
      );
    }
  });

  rateBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      rateBtns.forEach((b) => b.classList.toggle('is-picked', b === btn));
      selectedRating = btn.dataset.rate;
      const reply = btn.dataset.reply;
      if (ratingReply) {
        ratingReply.textContent = reply;
        ratingReply.classList.add('is-visible');
        if (!reduced) {
          gsap.fromTo(ratingReply, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35 });
        }
      }
      updateReport({
        finalRating: selectedRating,
        finalRatingAt: new Date().toISOString(),
      });
      soundEngine.playSfx('sparkle');
    });
  });

  submitBtn?.addEventListener('click', () => {
    if (!selectedRating) {
      soundEngine.playSfx('flip');
      showToast('Pehle koi ek rating toh choose karo 😂');
      return;
    }

    updateReport({
      finalRating: selectedRating,
      finalRatingSubmitted: true,
      finalRatingAt: new Date().toISOString(),
    });
    soundEngine.playSfx('envelope');

    const finishExit = () => {
      letterWrap?.classList.remove('is-open');
      if (letterWrap) letterWrap.style.display = 'none';
      const footer = document.getElementById('page-footer-nav');
      if (footer) footer.style.display = 'none';
      exitScreen?.classList.add('is-visible');
      if (!reduced) {
        gsap.fromTo(
          exitScreen,
          { opacity: 0, y: 16, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out' }
        );
      }
      // Attempt native close if browser permits; otherwise peaceful closing screen stays
      try {
        window.close();
      } catch {
        // Ignored when browser blocks script-closing user-opened tabs
      }
    };

    if (reduced) {
      finishExit();
      return;
    }

    gsap.to(letterWrap, {
      opacity: 0,
      y: -16,
      duration: 0.45,
      ease: 'power2.in',
      onComplete: finishExit,
    });
  });

  function spawnFloatingPetals(count = 14) {
    if (!petalLayer || reduced) return;
    const colors = ['#DFABA9', '#CBBEDB', '#9FB8A4', '#F6E299'];
    for (let i = 0; i < count; i++) {
      const petal = document.createElement('span');
      petal.className = 'ambient-petal';
      petal.style.background = colors[i % colors.length];
      petal.style.left = `${Math.random() * 100}%`;
      petal.style.top = `${Math.random() * 100}%`;
      petalLayer.appendChild(petal);

      gsap.to(petal, {
        y: -70 - Math.random() * 80,
        x: (Math.random() - 0.5) * 90,
        rotation: 120 + Math.random() * 180,
        duration: 6 + Math.random() * 6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: Math.random() * 2,
      });
    }
  }

  // Split letter text into animatable word spans so it flows smoothly on open
  function prepareWordSpans() {
    letterParagraphs.forEach((p) => {
      const text = p.textContent.trim();
      p.textContent = '';
      text.split(/\s+/).forEach((word, idx, arr) => {
        const span = document.createElement('span');
        span.className = 'letter-word';
        span.textContent = word;
        p.appendChild(span);
        if (idx < arr.length - 1) {
          p.appendChild(document.createTextNode(' '));
        }
      });
    });
  }
  prepareWordSpans();

  // Single smooth opening choreography (no double transition glitch!)
  if (!reduced) {
    branchPaths.forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set(flowerBuds, { scale: 0, transformOrigin: 'center center' });

    const introTl = gsap.timeline();
    introTl
      .to(branchPaths, {
        strokeDashoffset: 0,
        duration: 1.05,
        stagger: 0.08,
        ease: 'power2.out',
      })
      .to(
        flowerBuds,
        {
          scale: 1,
          duration: 0.42,
          stagger: 0.06,
          ease: 'back.out(2)',
        },
        0.45
      )
      .fromTo(
        envelopeCard,
        { opacity: 0, y: 24, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.75, ease: 'power3.out' },
        0.2
      )
      .fromTo(
        clickCue,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' },
        0.65
      );

    gsap.to(envelopeCard, {
      y: -7,
      rotation: 0.6,
      duration: 3.1,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: 1.0,
    });

    spawnFloatingPetals(12);
  }

  let hasOpened = false;

  heartHotspot?.addEventListener('click', () => {
    if (hasOpened) return;
    hasOpened = true;
    updateReport({ letterOpened: true });
    soundEngine.playSfx('envelope');

    if (reduced) {
      if (envelopeScene) envelopeScene.style.display = 'none';
      if (prefaceEl) prefaceEl.style.display = 'none';
      letterWrap?.classList.add('is-open');
      window.setTimeout(showThatsItButton, 10000);
      return;
    }

    gsap.killTweensOf(envelopeCard);

    const openTl = gsap.timeline();
    openTl
      .to(heartHotspot, { scale: 1.4, opacity: 0, duration: 0.28, ease: 'back.in(2)' })
      .to(
        [envelopeCard, clickCue, prefaceEl],
        {
          y: -18,
          scale: 0.95,
          opacity: 0,
          duration: 0.45,
          ease: 'power2.in',
        },
        0.18
      )
      .add(() => {
        if (envelopeScene) envelopeScene.style.display = 'none';
        if (prefaceEl) prefaceEl.style.display = 'none';
        letterWrap?.classList.add('is-open');
        spawnFloatingPetals(10);
        // Wait 10 seconds while she reads only the letter, then reveal "That's it"
        window.setTimeout(showThatsItButton, 10000);
      })
      .fromTo(
        letterWrap,
        { opacity: 0, y: 42, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.65, ease: 'power3.out' }
      )
      .fromTo(
        '.letter-word',
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          stagger: 0.032,
          ease: 'power2.out',
        },
        '-=0.25'
      );
  });
}
