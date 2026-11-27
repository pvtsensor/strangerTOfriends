import gsap from 'gsap';
import { createIcons, ArrowLeft, ArrowRight } from 'lucide';
import { navigateWithTransition } from './transitions.js';
import { soundEngine } from './audio.js';

export const CHAPTERS = [
  { id: 'welcome', index: 1, file: 'index.html', transitionToNext: 'bloom' },
  { id: 'garden', index: 2, file: 'garden.html', transitionToNext: 'stars' },
  { id: 'gallery', index: 3, file: 'gallery.html', transitionToNext: 'frame' },
  { id: 'compliments', index: 4, file: 'compliments.html', transitionToNext: 'cream-fade' },
  { id: 'letter', index: 5, file: 'letter.html', transitionToNext: 'bloom' },
];

let forwardGateFn = null;
let onGateBlockedFn = null;

export function setForwardGate(checkFn, onBlocked) {
  forwardGateFn = checkFn;
  onGateBlockedFn = onBlocked;
}

export function hydrateIcons() {
  createIcons({
    icons: {
      ArrowLeft,
      ArrowRight,
    },
  });
}

export function initNavigation(currentPageId) {
  const currentIdx = CHAPTERS.findIndex((c) => c.id === currentPageId);
  const currentChapter = CHAPTERS[currentIdx] || CHAPTERS[0];

  const header = document.getElementById('top-nav');
  if (header) {
    header.remove();
  }

  // Bottom bar: ONLY clean forward / backward arrow buttons with zero text
  const footer = document.getElementById('page-footer-nav');
  if (footer) {
    const prev = currentIdx > 0 ? CHAPTERS[currentIdx - 1] : null;
    const next = currentIdx < CHAPTERS.length - 1 ? CHAPTERS[currentIdx + 1] : null;
    footer.innerHTML = `
      <div>
        ${
          prev
            ? `<a href="${prev.file}" class="footer-arrow-btn" data-nav-file="${prev.file}" data-dir="prev" data-transition="fade" aria-label="Previous page"><i data-lucide="arrow-left"></i></a>`
            : ''
        }
      </div>
      <div>
        ${
          next
            ? `<a href="${next.file}" class="footer-arrow-btn" data-nav-file="${next.file}" data-dir="next" data-transition="${currentChapter.transitionToNext}" aria-label="Next page"><i data-lucide="arrow-right"></i></a>`
            : ''
        }
      </div>
    `;
  }

  hydrateIcons();

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-nav-file], button[data-nav-file]');
    if (!link) return;
    const file = link.dataset.navFile;
    if (!file) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();

    const targetIdx = CHAPTERS.findIndex((c) => c.file === file);
    const isForward =
      link.dataset.dir === 'next' || (targetIdx > currentIdx && currentIdx !== -1);

    if (isForward && typeof forwardGateFn === 'function') {
      const result = forwardGateFn();
      if (result && result.allowed === false) {
        soundEngine.playSfx('flip');
        gsap.fromTo(link, { x: -5 }, { x: 0, duration: 0.35, ease: 'elastic.out(1, 0.3)' });
        onGateBlockedFn?.(result.message || 'Complete this step before moving forward!');
        return;
      }
    }

    const transitionType = link.dataset.transition || currentChapter.transitionToNext || 'fade';
    navigateWithTransition(file, transitionType);
  });
}
