(() => {
  const COLORS = [
    { value: '#ef4444', name: 'Màu đỏ' },
    { value: '#f97316', name: 'Màu cam' },
    { value: '#facc15', name: 'Màu vàng' },
    { value: '#22c55e', name: 'Màu xanh lá' },
    { value: '#3b82f6', name: 'Màu xanh dương' },
    { value: '#a855f7', name: 'Màu tím' },
    { value: '#92400e', name: 'Màu nâu' },
    { value: '#111827', name: 'Màu đen' }
  ];
  const SIZES = [8, 16, 28];
  const TEMPLATES = [
    { id: 'star', name: 'Ngôi sao', src: 'templates/template_star.png' },
    { id: 'heart', name: 'Trái tim', src: 'templates/template_heart.png' },
    { id: 'sun', name: 'Mặt trời', src: 'templates/template_sun.png' },
    { id: 'flower', name: 'Bông hoa', src: 'templates/template_flower.png' },
    { id: 'house', name: 'Ngôi nhà', src: 'templates/template_house.png' },
    { id: 'apple', name: 'Quả táo', src: 'templates/template_apple.png' },
    { id: 'fish', name: 'Con cá', src: 'templates/template_fish.png' },
    { id: 'car', name: 'Xe ô tô', src: 'templates/template_car.png' }
  ];

  const canvas = document.getElementById('drawCanvas');
  const ctx = canvas.getContext('2d');
  const canvasStack = document.getElementById('canvasStack');
  const templateImage = document.getElementById('templateImage');
  const templateName = document.getElementById('templateName');
  const palette = document.getElementById('palette');
  const sizesEl = document.getElementById('sizes');
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const penBtn = document.getElementById('penBtn');
  const eraserBtn = document.getElementById('eraserBtn');
  const templateBtn = document.getElementById('templateBtn');
  const clearBtn = document.getElementById('clearBtn');
  const saveBtn = document.getElementById('saveBtn');
  const zoomInBtn = document.getElementById('zoomInBtn');
  const zoomOutBtn = document.getElementById('zoomOutBtn');
  const zoomResetBtn = document.getElementById('zoomResetBtn');
  const toggleToolbarBtn = document.getElementById('toggleToolbarBtn');
  const appEl = document.querySelector('.app');
  const canvasCard = document.getElementById('canvasCard');
  const templateModal = document.getElementById('templateModal');
  const templateGrid = document.getElementById('templateGrid');
  const closeTemplateModal = document.getElementById('closeTemplateModal');
  const confirmModal = document.getElementById('confirmModal');
  const confirmTitle = document.getElementById('confirmTitle');
  const confirmMessage = document.getElementById('confirmMessage');
  const confirmIcon = document.getElementById('confirmIcon');
  const confirmOk = document.getElementById('confirmOk');
  const confirmCancel = document.getElementById('confirmCancel');
  const parentGateModal = document.getElementById('parentGateModal');
  const holdBtn = document.getElementById('holdBtn');
  const holdProgress = document.getElementById('holdProgress');
  const closeParentGate = document.getElementById('closeParentGate');
  const toast = document.getElementById('toast');

  const state = {
    tool: 'pen',
    color: COLORS[0].value,
    size: SIZES[1],
    drawing: false,
    hasDrawn: false,
    currentTemplate: null,
    history: [],
    redo: [],
    lastPoint: null,
    holdTimer: null,
    holdStart: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
    pointers: new Map(),
    pinchStartDist: 0,
    pinchStartZoom: 1,
    pinchStartPan: { x: 0, y: 0 },
    pinchStartMid: { x: 0, y: 0 }
  };

  function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.add('hidden'), 2200);
  }

  function setTool(tool) {
    state.tool = tool;
    penBtn.classList.toggle('active', tool === 'pen');
    eraserBtn.classList.toggle('active', tool === 'eraser');
  }

  function resizeCanvas(preserve = true) {
    const rect = canvasStack.getBoundingClientRect();
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    const snapshot = preserve ? canvas.toDataURL() : null;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (snapshot) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = snapshot;
    } else {
      ctx.clearRect(0, 0, rect.width, rect.height);
    }
  }

  function clampZoom(z) {
    return Math.min(4, Math.max(1, z));
  }

  function applyZoom() {
    canvasStack.style.transformOrigin = 'center center';
    canvasStack.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
  }

  function setZoom(nextZoom, center) {
    const prev = state.zoom;
    const z = clampZoom(nextZoom);
    if (center && prev !== z) {
      const rect = canvasCard.getBoundingClientRect();
      const cx = center.x - rect.left - rect.width / 2;
      const cy = center.y - rect.top - rect.height / 2;
      const ratio = z / prev;
      state.panX = cx - (cx - state.panX) * ratio;
      state.panY = cy - (cy - state.panY) * ratio;
    }
    state.zoom = z;
    if (state.zoom === 1) { state.panX = 0; state.panY = 0; }
    applyZoom();
  }

  function resetZoom() {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    applyZoom();
  }

  function getPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    return {
      x: (e.clientX - rect.left) * (canvas.width / dpr) / rect.width,
      y: (e.clientY - rect.top) * (canvas.height / dpr) / rect.height
    };
  }

  function pointerDistance() {
    const pts = [...state.pointers.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  function pointerMidpoint() {
    const pts = [...state.pointers.values()];
    if (pts.length < 2) return { x: 0, y: 0 };
    return { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
  }

  function beginDraw(e) {
    e.preventDefault();
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.pointers.size >= 2) {
      if (state.drawing) {
        state.drawing = false;
        state.lastPoint = null;
      }
      state.pinchStartDist = pointerDistance();
      state.pinchStartZoom = state.zoom;
      state.pinchStartPan = { x: state.panX, y: state.panY };
      state.pinchStartMid = pointerMidpoint();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    state.drawing = true;
    state.lastPoint = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(state.lastPoint.x, state.lastPoint.y);
    drawDot(state.lastPoint);
  }

  function drawDot(point) {
    ctx.save();
    ctx.globalCompositeOperation = state.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.fillStyle = state.color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, state.size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function moveDraw(e) {
    if (state.pointers.has(e.pointerId)) {
      state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (state.pointers.size >= 2) {
      e.preventDefault();
      const dist = pointerDistance();
      const mid = pointerMidpoint();
      if (state.pinchStartDist > 0) {
        const nextZoom = clampZoom(state.pinchStartZoom * (dist / state.pinchStartDist));
        const rect = canvasCard.getBoundingClientRect();
        const c0x = state.pinchStartMid.x - rect.left - rect.width / 2;
        const c0y = state.pinchStartMid.y - rect.top - rect.height / 2;
        const c1x = mid.x - rect.left - rect.width / 2;
        const c1y = mid.y - rect.top - rect.height / 2;
        const ratio = nextZoom / state.pinchStartZoom;
        state.zoom = nextZoom;
        state.panX = c1x - (c0x - state.pinchStartPan.x) * ratio;
        state.panY = c1y - (c0y - state.pinchStartPan.y) * ratio;
        if (state.zoom === 1) { state.panX = 0; state.panY = 0; }
        applyZoom();
      }
      return;
    }
    if (!state.drawing) return;
    e.preventDefault();
    const point = getPoint(e);
    ctx.save();
    ctx.globalCompositeOperation = state.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = state.color;
    ctx.lineWidth = state.size;
    ctx.beginPath();
    ctx.moveTo(state.lastPoint.x, state.lastPoint.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.restore();
    state.lastPoint = point;
    state.hasDrawn = true;
  }

  function endDraw(e) {
    if (e) state.pointers.delete(e.pointerId);
    if (state.pointers.size < 2) {
      state.pinchStartDist = 0;
    }
    if (state.pointers.size === 1 && !state.drawing) {
      // Remaining finger after pinch should not draw unexpectedly.
      return;
    }
    if (!state.drawing) return;
    if (e) e.preventDefault();
    state.drawing = false;
    state.lastPoint = null;
    state.hasDrawn = !isCanvasBlank();
    pushHistory();
  }

  function isCanvasBlank() {
    const blank = document.createElement('canvas');
    blank.width = canvas.width;
    blank.height = canvas.height;
    return canvas.toDataURL() === blank.toDataURL();
  }

  function pushHistory() {
    const url = canvas.toDataURL();
    const last = state.history[state.history.length - 1];
    if (last === url) return;
    state.history.push(url);
    if (state.history.length > 40) state.history.shift();
    state.redo = [];
    updateUndoRedo();
  }

  function restoreFromDataUrl(url) {
    const rect = canvas.getBoundingClientRect();
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.drawImage(img, 0, 0, rect.width, rect.height);
      state.hasDrawn = !isCanvasBlank();
      updateUndoRedo();
    };
    img.src = url;
  }

  function updateUndoRedo() {
    undoBtn.disabled = state.history.length <= 1;
    redoBtn.disabled = state.redo.length === 0;
  }

  function undo() {
    if (state.history.length <= 1) return;
    const current = state.history.pop();
    state.redo.push(current);
    restoreFromDataUrl(state.history[state.history.length - 1]);
  }

  function redo() {
    if (state.redo.length === 0) return;
    const next = state.redo.pop();
    state.history.push(next);
    restoreFromDataUrl(next);
  }

  function clearDrawing(push = true) {
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    state.hasDrawn = false;
    if (push) pushHistory();
    else updateUndoRedo();
  }

  function applyTemplate(template) {
    state.currentTemplate = template;
    if (template) {
      templateImage.src = template.src;
      templateImage.classList.remove('hidden');
      templateName.textContent = template.name;
    } else {
      templateImage.removeAttribute('src');
      templateImage.classList.add('hidden');
      templateName.textContent = 'Trang trắng';
    }
    clearDrawing(false);
    state.history = [];
    state.redo = [];
    pushHistory();
    renderTemplateGrid();
  }

  function requestTemplateChange(template) {
    const same = (state.currentTemplate?.id || null) === (template?.id || null);
    if (same) { closeModal(templateModal); return; }
    if (state.hasDrawn) {
      showConfirm({
        icon: '🖼️',
        title: 'Bắt đầu tranh mới?',
        message: 'Tranh hiện tại sẽ bị xóa để mở tranh mới.',
        okText: 'Đổi tranh',
        okClass: 'ok',
        onOk: () => { applyTemplate(template); closeModal(templateModal); }
      });
    } else {
      applyTemplate(template);
      closeModal(templateModal);
    }
  }

  function showConfirm({ icon, title, message, okText, okClass, onOk }) {
    confirmIcon.textContent = icon || '❓';
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOk.textContent = okText || 'Có';
    confirmOk.className = `confirm-btn ${okClass || 'ok'}`;
    confirmOk.onclick = () => { closeModal(confirmModal); onOk && onOk(); };
    confirmCancel.onclick = () => closeModal(confirmModal);
    openModal(confirmModal);
  }

  function openModal(el) { el.classList.remove('hidden'); }
  function closeModal(el) { el.classList.add('hidden'); }

  function renderPalette() {
    palette.innerHTML = '';
    COLORS.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'color-btn' + (c.value === state.color ? ' selected' : '');
      btn.style.background = c.value;
      btn.title = c.name;
      btn.setAttribute('aria-label', c.name);
      btn.addEventListener('click', () => {
        state.color = c.value;
        setTool('pen');
        renderPalette();
      });
      palette.appendChild(btn);
    });
  }

  function renderSizes() {
    sizesEl.innerHTML = '';
    SIZES.forEach((s) => {
      const btn = document.createElement('button');
      btn.className = 'size-btn' + (s === state.size ? ' selected' : '');
      btn.setAttribute('aria-label', `Cỡ nét ${s}`);
      const dot = document.createElement('span');
      dot.className = 'size-dot';
      dot.style.width = s + 'px';
      dot.style.height = s + 'px';
      btn.appendChild(dot);
      btn.addEventListener('click', () => { state.size = s; renderSizes(); });
      sizesEl.appendChild(btn);
    });
  }

  function renderTemplateGrid() {
    templateGrid.innerHTML = '';
    const blank = document.createElement('button');
    blank.className = 'template-card blank' + (!state.currentTemplate ? ' selected' : '');
    blank.innerHTML = '<div class="blank-preview">⬜</div><span>Trang trắng</span>';
    blank.addEventListener('click', () => requestTemplateChange(null));
    templateGrid.appendChild(blank);

    TEMPLATES.forEach((tpl) => {
      const card = document.createElement('button');
      card.className = 'template-card' + (state.currentTemplate?.id === tpl.id ? ' selected' : '');
      card.innerHTML = `<img src="${tpl.src}" alt="${tpl.name}"><span>${tpl.name}</span>`;
      card.addEventListener('click', () => requestTemplateChange(tpl));
      templateGrid.appendChild(card);
    });
  }

  async function saveImage() {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ex = exportCanvas.getContext('2d');
    ex.fillStyle = '#ffffff';
    ex.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    if (state.currentTemplate) {
      const img = templateImage;
      await ensureImageLoaded(img);
      const cw = exportCanvas.width;
      const ch = exportCanvas.height;
      const padding = Math.round(Math.min(cw, ch) * 0.03);
      const boxW = cw - padding * 2;
      const boxH = ch - padding * 2;
      const iw = img.naturalWidth || 1024;
      const ih = img.naturalHeight || 1024;
      const scale = Math.min(boxW / iw, boxH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;
      ex.drawImage(img, dx, dy, dw, dh);
    }

    ex.drawImage(canvas, 0, 0);

    const blob = await new Promise((resolve) => exportCanvas.toBlob(resolve, 'image/png'));
    if (!blob) { showToast('Không thể tạo ảnh.'); return; }
    const file = new File([blob], `be-ve-${Date.now()}.png`, { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Bé Vẽ' });
        showToast('Đã chia sẻ/lưu tranh!');
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Đã tải tranh xuống!');
  }

  function ensureImageLoaded(img) {
    if (img.complete && img.naturalWidth) return Promise.resolve();
    return new Promise((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('load'));
    });
  }

  function setupParentGate() {
    const resetHold = () => {
      clearInterval(state.holdTimer);
      state.holdTimer = null;
      holdProgress.style.width = '0%';
    };
    const startHold = (e) => {
      e.preventDefault();
      resetHold();
      state.holdStart = Date.now();
      state.holdTimer = setInterval(() => {
        const elapsed = Date.now() - state.holdStart;
        const pct = Math.min((elapsed / 3000) * 100, 100);
        holdProgress.style.width = pct + '%';
        if (elapsed >= 3000) {
          resetHold();
          closeModal(parentGateModal);
          saveImage();
        }
      }, 30);
    };
    holdBtn.addEventListener('pointerdown', startHold);
    holdBtn.addEventListener('pointerup', resetHold);
    holdBtn.addEventListener('pointerleave', resetHold);
    holdBtn.addEventListener('pointercancel', resetHold);
    closeParentGate.addEventListener('click', () => { resetHold(); closeModal(parentGateModal); });
  }

  function wireEvents() {
    canvas.addEventListener('pointerdown', beginDraw);
    canvas.addEventListener('pointermove', moveDraw);
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);
    canvas.addEventListener('pointerleave', endDraw);

    penBtn.addEventListener('click', () => setTool('pen'));
    eraserBtn.addEventListener('click', () => setTool('eraser'));
    undoBtn.addEventListener('click', undo);
    redoBtn.addEventListener('click', redo);
    clearBtn.addEventListener('click', () => {
      showConfirm({
        icon: '🗑️',
        title: 'Xóa hết tranh?',
        message: 'Tranh đang vẽ sẽ bị xóa.',
        okText: 'Xóa',
        okClass: 'ok',
        onOk: () => { clearDrawing(true); showToast('Đã xóa tranh.'); }
      });
    });
    saveBtn.addEventListener('click', () => openModal(parentGateModal));
    zoomInBtn.addEventListener('click', () => {
      const r = canvasCard.getBoundingClientRect();
      setZoom(state.zoom + 0.25, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
    zoomOutBtn.addEventListener('click', () => {
      const r = canvasCard.getBoundingClientRect();
      setZoom(state.zoom - 0.25, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
    zoomResetBtn.addEventListener('click', resetZoom);
    toggleToolbarBtn.addEventListener('click', () => {
      const collapsed = appEl.classList.toggle('toolbar-collapsed');
      toggleToolbarBtn.classList.toggle('active', collapsed);
      toggleToolbarBtn.setAttribute('aria-label', collapsed ? 'Hiện công cụ' : 'Ẩn công cụ');
      setTimeout(() => resizeCanvas(true), 50);
    });
    templateBtn.addEventListener('click', () => { renderTemplateGrid(); openModal(templateModal); });
    closeTemplateModal.addEventListener('click', () => closeModal(templateModal));

    [templateModal, confirmModal, parentGateModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal && modal !== parentGateModal) closeModal(modal);
      });
    });

    window.addEventListener('resize', () => resizeCanvas(true));
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  }

  function init() {
    renderPalette();
    renderSizes();
    renderTemplateGrid();
    wireEvents();
    setupParentGate();
    requestAnimationFrame(() => {
      resizeCanvas(false);
      applyTemplate(null);
    });
    const onLoad = () => {
      resizeCanvas(true);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    };
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
