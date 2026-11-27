import gsap from 'gsap';
import { soundEngine, showToast, saveLocal, loadLocal, setForwardGate, updateReport } from './main.js';
import { isReducedMotion } from './transitions.js';

const COLS = 4;
const ROWS = 3;
const TOTAL = COLS * ROWS;
const MASTERPIECE_URL = './assets/images/gallery-masterpiece.jpg';
const LOCAL_ART_KEY = 'creator_puzzle_art_dataurl';

// Launch celebratory canvas confetti on puzzle completion
function launchConfetti() {
  if (isReducedMotion()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'puzzle-confetti-canvas';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.scale(dpr, dpr);

  const colors = ['#D59B38', '#1E4638', '#7BBFB8', '#E46E5A', '#C8BDDB', '#F6E299'];
  const pieces = Array.from({ length: 110 }, () => ({
    x: window.innerWidth * (0.2 + Math.random() * 0.6),
    y: window.innerHeight * 0.35 + (Math.random() - 0.5) * 80,
    vx: (Math.random() - 0.5) * 11,
    vy: -6 - Math.random() * 9,
    size: 5 + Math.random() * 6,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.25,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  let frame = 0;
  function tick() {
    frame += 1;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    let active = false;
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.vx *= 0.99;
      p.rot += p.vr;
      if (p.y < window.innerHeight + 30) active = true;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      ctx.restore();
    });
    if (active && frame < 190) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(tick);
}

async function resolveArtworkUrl() {
  // 1. Check creator-uploaded disk asset served by Vite (works across laptop & mobile & restarts)
  try {
    const res = await fetch(`${MASTERPIECE_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith('image/')) {
        return URL.createObjectURL(blob);
      }
    }
  } catch {
    // Fallback below
  }

  // 2. Fallback to browser localStorage backup
  const stored = loadLocal(LOCAL_ART_KEY, null);
  if (stored && typeof stored === 'string' && stored.startsWith('data:image/')) {
    return stored;
  }
  return null;
}

function initCreatorSetupMode(onArtworkSaved) {
  const panel = document.getElementById('creator-panel');
  if (!panel) return;
  panel.classList.add('is-visible');

  const fileInput = document.getElementById('creator-file-input');
  const aspectSelect = document.getElementById('creator-aspect-select');
  const zoomInput = document.getElementById('creator-zoom-input');
  const resetBtn = document.getElementById('creator-reset-crop');
  const saveBtn = document.getElementById('creator-save-art');
  const clearBtn = document.getElementById('creator-clear-art');
  const cropCanvas = document.getElementById('creator-crop-canvas');
  const ctx = cropCanvas.getContext('2d');

  let loadedImg = null;
  let panX = 0;
  let panY = 0;
  let zoom = 1;
  let dragging = false;
  let dragStart = null;

  function getOutputDimensions() {
    if (!loadedImg) return { w: 720, h: 960 };
    const mode = aspectSelect.value;
    if (mode === 'landscape') return { w: 960, h: 720 };
    if (mode === 'portrait') return { w: 720, h: 960 };
    if (mode === 'square') return { w: 800, h: 800 };
    // Original proportions capped cleanly at 1000px
    const maxSide = 960;
    const ratio = loadedImg.naturalWidth / loadedImg.naturalHeight;
    return ratio >= 1
      ? { w: maxSide, h: Math.round(maxSide / ratio) }
      : { w: Math.round(maxSide * ratio), h: maxSide };
  }

  function renderPreview() {
    const { w, h } = getOutputDimensions();
    cropCanvas.width = w;
    cropCanvas.height = h;

    ctx.fillStyle = '#FAF7F0';
    ctx.fillRect(0, 0, w, h);

    if (!loadedImg) {
      ctx.fillStyle = '#5A6D65';
      ctx.font = '600 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Select JPG, PNG, or WebP to preview', w / 2, h / 2);
      return;
    }

    const baseScale = Math.max(w / loadedImg.naturalWidth, h / loadedImg.naturalHeight);
    const drawW = loadedImg.naturalWidth * baseScale * zoom;
    const drawH = loadedImg.naturalHeight * baseScale * zoom;
    const dx = (w - drawW) / 2 + panX;
    const dy = (h - drawH) / 2 + panY;

    ctx.drawImage(loadedImg, dx, dy, drawW, drawH);

    // Subtle 4x3 grid overlay preview
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo((w / COLS) * c, 0);
      ctx.lineTo((w / COLS) * c, h);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, (h / ROWS) * r);
      ctx.lineTo(w, (h / ROWS) * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Load current saved artwork into preview if present
  resolveArtworkUrl().then((url) => {
    if (!url) {
      renderPreview();
      return;
    }
    const img = new Image();
    img.onload = () => {
      loadedImg = img;
      renderPreview();
    };
    img.src = url;
  });

  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      showToast('Please select a JPG, JPEG, PNG, or WebP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        loadedImg = img;
        panX = 0;
        panY = 0;
        zoom = 1;
        if (zoomInput) zoomInput.value = '1';
        renderPreview();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  aspectSelect?.addEventListener('change', () => {
    panX = 0;
    panY = 0;
    renderPreview();
  });

  zoomInput?.addEventListener('input', (e) => {
    zoom = Number(e.target.value);
    renderPreview();
  });

  resetBtn?.addEventListener('click', () => {
    panX = 0;
    panY = 0;
    zoom = 1;
    if (zoomInput) zoomInput.value = '1';
    renderPreview();
  });

  cropCanvas?.addEventListener('pointerdown', (e) => {
    if (!loadedImg) return;
    dragging = true;
    dragStart = { x: e.clientX, y: e.clientY, ox: panX, oy: panY };
    cropCanvas.setPointerCapture?.(e.pointerId);
  });

  cropCanvas?.addEventListener('pointermove', (e) => {
    if (!dragging || !dragStart) return;
    const scaleRatio = cropCanvas.width / (cropCanvas.clientWidth || cropCanvas.width);
    panX = dragStart.ox + (e.clientX - dragStart.x) * scaleRatio;
    panY = dragStart.oy + (e.clientY - dragStart.y) * scaleRatio;
    renderPreview();
  });

  const endCropDrag = () => {
    dragging = false;
    dragStart = null;
  };
  cropCanvas?.addEventListener('pointerup', endCropDrag);
  cropCanvas?.addEventListener('pointercancel', endCropDrag);

  saveBtn?.addEventListener('click', async () => {
    if (!loadedImg) {
      showToast('Choose an image first!');
      return;
    }
    // Render clean ungridded cropped export
    const { w, h } = getOutputDimensions();
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const octx = outCanvas.getContext('2d');
    octx.fillStyle = '#FAF7F0';
    octx.fillRect(0, 0, w, h);
    const baseScale = Math.max(w / loadedImg.naturalWidth, h / loadedImg.naturalHeight);
    const drawW = loadedImg.naturalWidth * baseScale * zoom;
    const drawH = loadedImg.naturalHeight * baseScale * zoom;
    octx.drawImage(loadedImg, (w - drawW) / 2 + panX, (h - drawH) / 2 + panY, drawW, drawH);

    const dataUrl = outCanvas.toDataURL('image/jpeg', 0.92);
    saveLocal(LOCAL_ART_KEY, dataUrl);

    try {
      await fetch('/__creator/puzzle-art', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
    } catch {
      // Static build fallback already saved to localStorage
    }

    showToast('Saved puzzle artwork! Ready for Varshaa ✨');
    onArtworkSaved();
  });

  clearBtn?.addEventListener('click', async () => {
    localStorage.removeItem(`stf_${LOCAL_ART_KEY}`);
    loadedImg = null;
    try {
      await fetch('/__creator/puzzle-art', { method: 'DELETE' });
    } catch {
      // Ignore if running static build
    }
    renderPreview();
    showToast('Cleared puzzle artwork.');
    onArtworkSaved();
  });
}

export function initGalleryPuzzle() {
  const isCreator = new URLSearchParams(window.location.search).get('creator') === '1';

  const studioShell = document.getElementById('puzzle-studio-shell');
  const missingNotice = document.getElementById('puzzle-missing-notice');
  const frameOuter = document.getElementById('puzzle-frame-outer');
  const boardWrap = document.getElementById('puzzle-board-wrap');
  const gridEl = document.getElementById('puzzle-grid');
  const hintOverlay = document.getElementById('puzzle-hint-overlay');
  const hintImg = document.getElementById('puzzle-hint-img');
  const fullReveal = document.getElementById('puzzle-full-reveal');
  const fullImg = document.getElementById('puzzle-full-img');
  const movesEl = document.getElementById('puzzle-moves');
  const placedEl = document.getElementById('puzzle-placed');
  const solvedBanner = document.getElementById('puzzle-solved-banner');

  const rotateBtn = document.getElementById('btn-puzzle-rotate');
  const hintBtn = document.getElementById('btn-puzzle-hint');
  const restartBtn = document.getElementById('btn-puzzle-restart');

  let slots = []; // slots[slotIdx] = { pieceId, rotDeg }
  let tileCanvases = []; // 12 sliced offscreen canvases (index = correct pieceId 0..11)
  let selectedSlotIdx = null;
  let moves = 0;
  let hintsUsed = 0;
  let isSolved = false;
  let hasArtwork = false;
  let tileAspectRatio = 1;
  let hintTimer = null;

  updateReport({ galleryVisited: true });

  function sliceArtworkIntoTiles(img) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const pieceW = w / COLS;
    const pieceH = h / ROWS;
    tileAspectRatio = pieceW / pieceH;

    boardWrap.style.aspectRatio = `${w} / ${h}`;
    frameOuter.classList.toggle('is-landscape', w / h >= 1.05);

    tileCanvases = [];
    for (let idx = 0; idx < TOTAL; idx++) {
      const r = Math.floor(idx / COLS);
      const c = idx % COLS;
      const cnv = document.createElement('canvas');
      cnv.width = Math.max(120, Math.round(pieceW));
      cnv.height = Math.max(120, Math.round(pieceH));
      const tctx = cnv.getContext('2d');
      tctx.drawImage(img, c * pieceW, r * pieceH, pieceW, pieceH, 0, 0, cnv.width, cnv.height);
      tileCanvases.push(cnv);
    }
  }

  function shufflePuzzle() {
    isSolved = false;
    moves = 0;
    selectedSlotIdx = null;
    solvedBanner?.classList.remove('is-visible');
    fullReveal?.classList.remove('is-visible');
    gridEl?.classList.remove('is-solved');

    const order = Array.from({ length: TOTAL }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    // Guarantee never starting already solved
    if (order.every((v, idx) => v === idx)) {
      [order[0], order[1]] = [order[1], order[0]];
    }

    const rots = [0, 90, 180, 270];
    slots = order.map((pieceId, idx) => ({
      pieceId,
      // Medium difficulty: ~75% start rotated
      rotDeg: idx % 4 === 0 ? 0 : rots[1 + Math.floor(Math.random() * 3)],
    }));

    renderBoard();
    updateCounters();
  }

  function countPlaced() {
    return slots.reduce((acc, s, idx) => (s.pieceId === idx && s.rotDeg % 360 === 0 ? acc + 1 : acc), 0);
  }

  function updateCounters() {
    const placed = countPlaced();
    if (movesEl) movesEl.textContent = `Moves: ${moves}`;
    if (placedEl) placedEl.textContent = `${placed} / ${TOTAL} placed`;
  }

  function applyTileRotationStyle(canvasEl, rotDeg) {
    const mod = ((rotDeg % 360) + 360) % 360;
    const needsShrink = mod === 90 || mod === 270;
    const scale = needsShrink ? Math.min(tileAspectRatio, 1 / tileAspectRatio) * 0.94 : 1;
    canvasEl.style.transform = `rotate(${rotDeg}deg) scale(${scale})`;
  }

  function triggerWinCelebration(viaSkip = false) {
    if (isSolved) return;
    isSolved = true;
    selectedSlotIdx = null;
    gridEl.classList.add('is-solved');
    fullReveal.classList.add('is-visible');
    solvedBanner.classList.add('is-visible');

    if (!isReducedMotion()) {
      gsap.fromTo(
        fullReveal,
        { opacity: 0, scale: 0.97 },
        { opacity: 1, scale: 1, duration: 0.75, ease: 'power3.out' }
      );
      gsap.fromTo(
        solvedBanner,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5, delay: 0.25, ease: 'back.out(1.6)' }
      );
    } else {
      fullReveal.style.opacity = '1';
    }

    soundEngine.playSfx(viaSkip ? 'chime' : 'envelope');
    if (!viaSkip) launchConfetti();
    updateCounters();
    updateReport({ gallerySolved: true, galleryMoves: moves, galleryHintsUsed: hintsUsed });
  }

  function checkSolved() {
    if (countPlaced() === TOTAL) {
      triggerWinCelebration(false);
    }
  }

  function rotateSlot(slotIdx) {
    if (isSolved || slotIdx == null || !slots[slotIdx]) return;
    const slot = slots[slotIdx];
    // Keep perfectly snapped pieces locked
    if (slot.pieceId === slotIdx && slot.rotDeg % 360 === 0) return;

    slot.rotDeg += 90;
    moves += 1;
    soundEngine.playSfx('flip');

    const tileCanvas = gridEl.querySelector(`.puzzle-slot[data-slot="${slotIdx}"] canvas`);
    if (tileCanvas) applyTileRotationStyle(tileCanvas, slot.rotDeg);

    if (slot.pieceId === slotIdx && slot.rotDeg % 360 === 0) {
      soundEngine.playSfx('sparkle');
      renderBoard();
    }
    updateCounters();
    checkSolved();
  }

  function swapSlots(aIdx, bIdx) {
    if (isSolved || aIdx === bIdx || aIdx == null || bIdx == null) return;
    const a = slots[aIdx];
    const b = slots[bIdx];
    if ((a.pieceId === aIdx && a.rotDeg % 360 === 0) || (b.pieceId === bIdx && b.rotDeg % 360 === 0)) {
      showToast('That piece is already locked in its right spot!');
      return;
    }
    [slots[aIdx], slots[bIdx]] = [slots[bIdx], slots[aIdx]];
    moves += 1;
    selectedSlotIdx = bIdx;
    soundEngine.playSfx('click');

    if (
      (slots[aIdx].pieceId === aIdx && slots[aIdx].rotDeg % 360 === 0) ||
      (slots[bIdx].pieceId === bIdx && slots[bIdx].rotDeg % 360 === 0)
    ) {
      soundEngine.playSfx('bloom');
    }

    renderBoard();
    updateCounters();
    checkSolved();
  }

  function renderBoard() {
    if (!gridEl) return;
    gridEl.innerHTML = '';

    slots.forEach((slot, slotIdx) => {
      const slotEl = document.createElement('div');
      slotEl.className = 'puzzle-slot';
      slotEl.dataset.slot = String(slotIdx);

      const isLocked = slot.pieceId === slotIdx && slot.rotDeg % 360 === 0;
      const tileEl = document.createElement('div');
      tileEl.className = `puzzle-tile ${isLocked ? 'is-locked' : ''} ${
        selectedSlotIdx === slotIdx ? 'is-selected' : ''
      }`;
      tileEl.dataset.slot = String(slotIdx);

      // Clone visual canvas bitmap for this tile
      const srcCnv = tileCanvases[slot.pieceId];
      const viewCnv = document.createElement('canvas');
      viewCnv.width = srcCnv.width;
      viewCnv.height = srcCnv.height;
      viewCnv.getContext('2d').drawImage(srcCnv, 0, 0);
      applyTileRotationStyle(viewCnv, slot.rotDeg);
      tileEl.appendChild(viewCnv);

      // Unified Mouse & Touch Drag-and-Drop + Tap-to-Rotate
      tileEl.addEventListener('pointerdown', (e) => {
        if (isSolved || isLocked) return;
        e.preventDefault();

        const startX = e.clientX;
        const startY = e.clientY;
        let isDragging = false;
        let ghost = null;
        let currentTargetSlot = null;

        const rect = tileEl.getBoundingClientRect();

        const onMove = (ev) => {
          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (!isDragging && dist > 8) {
            isDragging = true;
            tileEl.classList.add('is-dragging-source');

            ghost = document.createElement('div');
            ghost.className = 'puzzle-drag-ghost';
            ghost.style.width = `${rect.width}px`;
            ghost.style.height = `${rect.height}px`;
            const gCnv = document.createElement('canvas');
            gCnv.width = viewCnv.width;
            gCnv.height = viewCnv.height;
            gCnv.style.width = '100%';
            gCnv.style.height = '100%';
            gCnv.style.objectFit = 'contain';
            gCnv.getContext('2d').drawImage(viewCnv, 0, 0);
            applyTileRotationStyle(gCnv, slot.rotDeg);
            ghost.appendChild(gCnv);
            document.body.appendChild(ghost);
          }

          if (isDragging && ghost) {
            ghost.style.left = `${ev.clientX - rect.width / 2}px`;
            ghost.style.top = `${ev.clientY - rect.height / 2}px`;

            ghost.style.display = 'none';
            const elBelow = document.elementFromPoint(ev.clientX, ev.clientY);
            ghost.style.display = '';
            const hoveredSlotEl = elBelow?.closest('.puzzle-slot');
            const hoveredIdx = hoveredSlotEl ? Number(hoveredSlotEl.dataset.slot) : null;

            gridEl.querySelectorAll('.puzzle-slot').forEach((s) => s.classList.remove('is-drop-target'));
            if (hoveredIdx !== null && hoveredIdx !== slotIdx) {
              const targetLocked =
                slots[hoveredIdx].pieceId === hoveredIdx && slots[hoveredIdx].rotDeg % 360 === 0;
              if (!targetLocked) {
                hoveredSlotEl.classList.add('is-drop-target');
                currentTargetSlot = hoveredIdx;
              } else {
                currentTargetSlot = null;
              }
            } else {
              currentTargetSlot = null;
            }
          }
        };

        const cleanup = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          tileEl.classList.remove('is-dragging-source');
          gridEl.querySelectorAll('.puzzle-slot').forEach((s) => s.classList.remove('is-drop-target'));
          ghost?.remove();
        };

        const onUp = () => {
          cleanup();
          if (isDragging) {
            if (currentTargetSlot !== null) {
              swapSlots(slotIdx, currentTargetSlot);
            }
          } else {
            selectedSlotIdx = slotIdx;
            rotateSlot(slotIdx);
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });

      slotEl.appendChild(tileEl);
      gridEl.appendChild(slotEl);
    });
  }

  rotateBtn?.addEventListener('click', () => {
    if (isSolved) return;
    if (selectedSlotIdx === null) {
      const firstUnplaced = slots.findIndex((s, i) => !(s.pieceId === i && s.rotDeg % 360 === 0));
      selectedSlotIdx = firstUnplaced >= 0 ? firstUnplaced : 0;
    }
    rotateSlot(selectedSlotIdx);
  });

  hintBtn?.addEventListener('click', () => {
    if (isSolved) return;
    hintsUsed += 1;
    updateReport({ galleryHintsUsed: hintsUsed });
    hintOverlay?.classList.add('is-visible');
    if (hintTimer) clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => {
      hintOverlay?.classList.remove('is-visible');
    }, 1800);

    const misplacedIdx = slots.findIndex((s, i) => !(s.pieceId === i && s.rotDeg % 360 === 0));
    if (misplacedIdx >= 0) {
      const slotEl = gridEl.querySelector(`.puzzle-slot[data-slot="${misplacedIdx}"]`);
      slotEl?.classList.remove('is-hint-pulse');
      void slotEl?.offsetWidth;
      slotEl?.classList.add('is-hint-pulse');
    }
    soundEngine.playSfx('chime');
  });

  restartBtn?.addEventListener('click', () => {
    shufflePuzzle();
    soundEngine.playSfx('flip');
  });

  async function bootPuzzle() {
    const url = await resolveArtworkUrl();
    if (!url) {
      hasArtwork = false;
      studioShell.style.display = 'none';
      missingNotice?.classList.add('is-visible');
      return;
    }

    const img = new Image();
    img.onload = () => {
      hasArtwork = true;
      missingNotice?.classList.remove('is-visible');
      studioShell.style.display = 'flex';
      if (hintImg) hintImg.src = url;
      if (fullImg) fullImg.src = url;
      sliceArtworkIntoTiles(img);
      shufflePuzzle();
    };
    img.onerror = () => {
      hasArtwork = false;
      studioShell.style.display = 'none';
      missingNotice?.classList.add('is-visible');
    };
    img.src = url;
  }

  setForwardGate(
    () => {
      if (!hasArtwork || isSolved) return { allowed: true };
      return {
        allowed: false,
        message: `Art gallery se bina painting fix kiye escape allowed nahi hai! ${12 - countPlaced()} pieces abhi bhi bache hain 🎨😂`,
      };
    },
    (msg) => showToast(msg, 3400)
  );

  if (isCreator) {
    initCreatorSetupMode(bootPuzzle);
  }
  bootPuzzle();
}
