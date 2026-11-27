import { soundEngine, showToast, saveLocal } from './main.js';

export function initDrawingStudio({
  canvas,
  colorButtons,
  colorPicker,
  sizeInput,
  sizeLabel,
  eraserBtn,
  undoBtn,
  clearBtn,
  downloadBtn,
}) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const PAPER_COLOR = '#FCF9F4';

  let currentColor = '#1E4638';
  let brushSize = Number(sizeInput?.value || 5);
  let isEraser = false;
  let isDrawing = false;
  let lastPoint = null;
  const undoStack = [];
  const MAX_UNDO = 25;

  let pendingSavedUrl = localStorage.getItem('stf_sketch_data');

  function applyPendingSavedSketch(rect) {
    if (!pendingSavedUrl || rect.width <= 0 || rect.height <= 0) return;
    const url = pendingSavedUrl;
    pendingSavedUrl = null;
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, rect.width, rect.height);
    };
    img.src = url;
  }

  function resizeCanvas(preserve = true) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(300, Math.floor(rect.width * dpr));
    const targetH = Math.max(240, Math.floor(rect.height * dpr));

    if (canvas.width === targetW && canvas.height === targetH) {
      applyPendingSavedSketch(rect);
      return;
    }

    let snapshot = null;
    if (preserve && canvas.width > 0 && canvas.height > 0 && !pendingSavedUrl) {
      snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext('2d').drawImage(canvas, 0, 0);
    }

    canvas.width = targetW;
    canvas.height = targetH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = PAPER_COLOR;
    ctx.fillRect(0, 0, rect.width, rect.height);

    if (snapshot) {
      ctx.drawImage(snapshot, 0, 0, rect.width, rect.height);
    }
    applyPendingSavedSketch(rect);
  }

  function pushUndo() {
    if (canvas.width === 0 || canvas.height === 0) return;
    if (undoStack.length >= MAX_UNDO) undoStack.shift();
    undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  }

  resizeCanvas(false);

  function getPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function startDraw(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    pushUndo();
    isDrawing = true;
    const pt = getPoint(e);
    lastPoint = pt;

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = isEraser ? PAPER_COLOR : currentColor;
    ctx.fill();
  }

  function moveDraw(e) {
    if (!isDrawing || !lastPoint) return;
    e.preventDefault();
    const pt = getPoint(e);
    const midX = (lastPoint.x + pt.x) / 2;
    const midY = (lastPoint.y + pt.y) / 2;

    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.quadraticCurveTo(lastPoint.x, lastPoint.y, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = isEraser ? PAPER_COLOR : currentColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    lastPoint = pt;
  }

  function endDraw() {
    if (!isDrawing) return;
    isDrawing = false;
    lastPoint = null;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      localStorage.setItem('stf_sketch_data', dataUrl);
      saveLocal('gallery_has_drawn', true);
    } catch {
      // Ignore quota exceeded
    }
  }

  canvas.addEventListener('pointerdown', startDraw);
  canvas.addEventListener('pointermove', moveDraw);
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);

  window.addEventListener('resize', () => resizeCanvas(true));

  // Color controls
  colorButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      isEraser = false;
      eraserBtn?.classList.remove('is-active');
      currentColor = btn.dataset.color;
      colorButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      if (colorPicker) colorPicker.value = currentColor;
      soundEngine.playSfx('click');
    });
  });

  colorPicker?.addEventListener('input', (e) => {
    isEraser = false;
    eraserBtn?.classList.remove('is-active');
    currentColor = e.target.value;
    colorButtons.forEach((b) => b.classList.remove('is-active'));
  });

  // Brush size
  sizeInput?.addEventListener('input', (e) => {
    brushSize = Number(e.target.value);
    if (sizeLabel) sizeLabel.textContent = `${brushSize}px`;
  });

  // Eraser
  eraserBtn?.addEventListener('click', () => {
    isEraser = !isEraser;
    eraserBtn.classList.toggle('is-active', isEraser);
    soundEngine.playSfx('click');
  });

  // Undo
  undoBtn?.addEventListener('click', () => {
    if (undoStack.length === 0) {
      showToast('Nothing to undo yet');
      return;
    }
    const prev = undoStack.pop();
    ctx.putImageData(prev, 0, 0);
    soundEngine.playSfx('click');
  });

  // Clear
  clearBtn?.addEventListener('click', () => {
    pushUndo();
    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = PAPER_COLOR;
    ctx.fillRect(0, 0, rect.width, rect.height);
    localStorage.removeItem('stf_sketch_data');
    soundEngine.playSfx('flip');
    showToast('Fresh blank paper ready');
  });

  // Download PNG
  downloadBtn?.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `varshaa-studio-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    soundEngine.playSfx('sparkle');
    showToast('Saved your artwork as PNG 🎨');
  });

  return {
    resizeCanvas,
  };
}
