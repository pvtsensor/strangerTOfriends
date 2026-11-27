import gsap from 'gsap';
import { initAudio, soundEngine } from './audio.js';
import { initNavigation, setForwardGate } from './navigation.js';
import { initTransitions, navigateWithTransition } from './transitions.js';
import { updateReport } from './tracker.js';

let toastTimer = null;

export function showToast(message, duration = 2600) {
  let toast = document.getElementById('global-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'global-toast';
    toast.className = 'toast-banner';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  if (toastTimer) clearTimeout(toastTimer);

  gsap.killTweensOf(toast);
  gsap.fromTo(
    toast,
    { opacity: 0, y: 18 },
    { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
  );

  toastTimer = window.setTimeout(() => {
    gsap.to(toast, { opacity: 0, y: 12, duration: 0.3, ease: 'power2.in' });
  }, duration);
}

export function saveLocal(key, value) {
  try {
    localStorage.setItem(`stf_${key}`, JSON.stringify(value));
  } catch {
    // Graceful fallback if storage is blocked
  }
}

export function loadLocal(key, fallback = null) {
  try {
    const raw = localStorage.getItem(`stf_${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function initApp(pageId) {
  initAudio();
  initNavigation(pageId);
  initTransitions();
}

export { soundEngine, navigateWithTransition, setForwardGate, updateReport };
