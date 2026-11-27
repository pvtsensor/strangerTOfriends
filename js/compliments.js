import gsap from 'gsap';
import { soundEngine, setForwardGate, showToast, updateReport } from './main.js';
import { isReducedMotion } from './transitions.js';

const STEPS = ['intro', 'step1', 'step2', 'step3', 'step4', 'step5'];

export function initInvestigationExperience() {
  const progItems = document.querySelectorAll('.prog-step');
  const screens = new Map();
  STEPS.forEach((id) => {
    const el = document.getElementById(`screen-${id}`);
    if (el) screens.set(id, el);
  });

  let currentIdx = 0;
  let isTransitioning = false;
  let investigationCompleted = false;
  const reduced = isReducedMotion();

  updateReport({ investigationVisited: true, investigationStep: 'INTRO' });

  function updateProgress(activeIdx) {
    progItems.forEach((item, idx) => {
      item.classList.toggle('is-active', idx === activeIdx);
      item.classList.toggle('is-done', idx < activeIdx);
    });
    document.body.classList.toggle('is-step-cinematic', STEPS[activeIdx] === 'step5');
  }

  function enterScreenHooks(stepId) {
    if (stepId === 'step4') {
      const cards = document.querySelectorAll('#results-stack .result-item-card');
      const bonus = document.getElementById('result-bonus-note');
      const nextWrap = document.getElementById('step4-next-wrap');
      if (reduced) {
        cards.forEach((c) => (c.style.opacity = '1'));
        if (bonus) bonus.style.opacity = '1';
        nextWrap?.classList.add('is-visible');
        return;
      }
      gsap.set(cards, { opacity: 0, y: 16 });
      gsap.set(bonus, { opacity: 0, y: 10 });
      nextWrap?.classList.remove('is-visible');

      const tl = gsap.timeline();
      tl.to(cards, {
        opacity: 1,
        y: 0,
        duration: 0.48,
        stagger: 0.58,
        ease: 'power2.out',
        onStart: () => soundEngine.playSfx('chime'),
      })
        .to(bonus, { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' }, '+=0.25')
        .add(() => {
          nextWrap?.classList.add('is-visible');
          gsap.fromTo(nextWrap, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4 });
        });
    }

    if (stepId === 'step5') {
      const lines = document.getElementById('final-reveal-lines');
      const btnFunny = document.getElementById('btn-step5-funny');
      if (reduced) {
        if (lines) lines.style.opacity = '1';
        btnFunny?.classList.add('is-visible');
        return;
      }
      gsap.set(lines, { opacity: 0, y: 12 });
      gsap.timeline({ delay: 0.8 })
        .to(lines, {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: 'power2.out',
          onStart: () => soundEngine.playSfx('envelope'),
        })
        .add(() => {
          btnFunny?.classList.add('is-visible');
          gsap.fromTo(btnFunny, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45 });
        });
    }
  }

  function goToStep(nextIdx) {
    if (isTransitioning || nextIdx === currentIdx || nextIdx < 0 || nextIdx >= STEPS.length) {
      return;
    }
    isTransitioning = true;

    const currentEl = screens.get(STEPS[currentIdx]);
    const nextId = STEPS[nextIdx];
    const nextEl = screens.get(nextId);

    soundEngine.playSfx('click');

    const finishSwap = () => {
      currentEl?.classList.remove('is-active');
      currentEl?.setAttribute('aria-hidden', 'true');
      currentIdx = nextIdx;
      updateReport({ investigationStep: STEPS[nextIdx].toUpperCase() });
      updateProgress(nextIdx);
      nextEl?.classList.add('is-active');
      nextEl?.setAttribute('aria-hidden', 'false');

      if (reduced) {
        isTransitioning = false;
        enterScreenHooks(nextId);
        return;
      }

      gsap.fromTo(
        nextEl,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
          ease: 'power3.out',
          clearProps: 'transform',
          onComplete: () => {
            isTransitioning = false;
            enterScreenHooks(nextId);
          },
        }
      );
    };

    if (reduced || !currentEl) {
      finishSwap();
      return;
    }

    gsap.to(currentEl, {
      opacity: 0,
      y: -14,
      duration: 0.34,
      ease: 'power2.in',
      onComplete: finishSwap,
    });
  }

  // Subtle decorative motion on Intro & Step 1
  if (!reduced) {
    gsap.to('.warning-pulse-icon', {
      scale: 1.16,
      duration: 0.9,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
    gsap.to('.magnifier-badge svg', {
      rotate: 12,
      x: 4,
      y: -3,
      duration: 1.4,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
    document.querySelectorAll('.inv-float-mark').forEach((m, i) => {
      gsap.to(m, {
        y: i % 2 === 0 ? -10 : 10,
        rotation: 15,
        duration: 3 + i * 0.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    });
  }

  // Intro -> Step 1
  document.getElementById('btn-intro-investigate')?.addEventListener('click', () => goToStep(1));

  // Step 1 -> Step 2
  document.getElementById('btn-step1-investigate')?.addEventListener('click', () => goToStep(2));

  // Step 2: Personality Scan reactions (requires click on Continue)
  const scanReactions = {
    A: 'Oho, silent observer. Noted. 👀',
    B: 'Okay, chaos department ki head lagti ho. 😂',
    C: 'Diplomatic answer. Interesting.',
    D: 'System error. Personality not found. 😭',
  };
  const scanBtns = document.querySelectorAll('.scan-option-btn');
  const scanReactionBox = document.getElementById('scan-reaction-box');
  const step2NextWrap = document.getElementById('step2-next-wrap');

  scanBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const opt = btn.dataset.opt;
      updateReport({
        personalityChoice: opt,
        personalityLabel: btn.textContent.trim(),
      });
      scanBtns.forEach((b) => b.classList.toggle('is-selected', b === btn));
      if (scanReactionBox) {
        scanReactionBox.textContent = scanReactions[opt] || '';
        scanReactionBox.classList.add('is-visible');
        if (!reduced) {
          gsap.fromTo(scanReactionBox, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3 });
        }
      }
      if (!step2NextWrap?.classList.contains('is-visible')) {
        step2NextWrap?.classList.add('is-visible');
        if (!reduced) {
          gsap.fromTo(step2NextWrap, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 });
        }
      }
      soundEngine.playSfx('chime');
    });
  });

  document.getElementById('btn-step2-continue')?.addEventListener('click', () => goToStep(3));

  // Step 3: Flip mystery card -> reveal Continue
  const mysteryCard = document.getElementById('mystery-card');
  const step3NextWrap = document.getElementById('step3-next-wrap');
  let cardFlipped = false;

  const flipMysteryCard = () => {
    if (cardFlipped || !mysteryCard) return;
    cardFlipped = true;
    soundEngine.playSfx('flip');

    const revealBtn = () => {
      step3NextWrap?.classList.add('is-visible');
      if (!reduced) {
        gsap.fromTo(step3NextWrap, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 });
      }
    };

    if (reduced) {
      mysteryCard.style.transform = 'rotateY(180deg)';
      revealBtn();
      return;
    }

    gsap.to(mysteryCard, {
      rotateY: 180,
      duration: 0.68,
      ease: 'power2.inOut',
      onComplete: revealBtn,
    });
  };

  mysteryCard?.addEventListener('click', flipMysteryCard);
  mysteryCard?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      flipMysteryCard();
    }
  });

  document.getElementById('btn-step3-next')?.addEventListener('click', () => goToStep(4));

  // Step 4 -> Step 5
  document.getElementById('btn-step4-final')?.addEventListener('click', () => goToStep(5));

  // Step 5: Funny confirmation -> final success message + Back to gallery button
  const btnFunny = document.getElementById('btn-step5-funny');
  const successBlock = document.getElementById('final-success-block');
  btnFunny?.addEventListener('click', () => {
    investigationCompleted = true;
    updateReport({ investigationCompleted: true, investigationStep: 'COMPLETED' });
    soundEngine.playSfx('sparkle');
    btnFunny.style.display = 'none';
    successBlock?.classList.add('is-visible');
    if (!reduced) {
      gsap.fromTo(successBlock, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' });
    }
  });

  setForwardGate(
    () => {
      if (investigationCompleted) return { allowed: true };
      return {
        allowed: false,
        message: 'Investigation beech mein chhod ke bhaag rahi ho? Finish all steps first, detective! 🔍😭',
      };
    },
    (msg) => showToast(msg, 3400)
  );

  updateProgress(0);
}
