// src/scripts/pan-zoom-modal.ts
// Shared interactive pan, cursor-anchored wheel zoom, two-finger pinch-to-zoom,
// click-and-drag, and keyboard shortcut controller for <dialog> lightbox viewers.

export interface PanZoomModalElements {
  dialog: HTMLDialogElement;
  /** Element whose bounding rect center is the zoom origin (#lightbox-img or #mermaid-canvas) */
  zoomTarget: HTMLElement;
  /** Element that receives click-to-zoom and mouse drag (#lightbox-img or #mermaid-stage) */
  pointerTarget: HTMLElement;
  /** Element that receives touch pinch/pan events (#image-lightbox or #mermaid-stage) */
  touchTarget: HTMLElement;
  /** Element that receives .is-zoomed and .is-dragging classes */
  cursorStateTarget: HTMLElement;
  /** Element whose bounding rect center is used for toolbar button / keyboard zoom */
  centerRefTarget: HTMLElement;
  closeBtn: HTMLButtonElement;
  zoomInBtn: HTMLButtonElement;
  zoomOutBtn: HTMLButtonElement;
  zoomResetBtn: HTMLButtonElement;
  zoomFitBtn?: HTMLButtonElement | null;
  zoomReadout: HTMLElement;
}

export interface PanZoomTransformParams {
  scale: number;
  translateX: number;
  translateY: number;
  baseWidth: number;
  baseHeight: number;
}

export interface PanZoomModalConfig {
  elements: PanZoomModalElements;
  minScale?: number;
  maxScale: number;
  clickZoomScale: number;
  stepFactor: number;
  wheelSensitivity?: number;
  getBaseDimensions: () => { width: number; height: number };
  renderTransform: (params: PanZoomTransformParams) => void;
  onFit?: () => void;
  onResize?: () => void;
  onCloseCleanup?: () => void;
  shouldCloseOnBackdropClick: (e: MouseEvent) => boolean;
}

export interface PanZoomModalController {
  open: (prepareContent: () => void, afterOpen?: () => void) => void;
  close: () => void;
  resetTransform: () => void;
  applyTransform: () => void;
  updateZoomUI: () => void;
  getScale: () => number;
  destroy: () => void;
}

const DRAG_THRESHOLD_PX = 5;

function getTouchDistance(t0: Touch, t1: Touch): number {
  return Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
}

export function createPanZoomModalController(
  config: PanZoomModalConfig
): PanZoomModalController {
  const {
    elements,
    minScale = 1,
    maxScale,
    clickZoomScale,
    stepFactor,
    wheelSensitivity = 0.002,
    getBaseDimensions,
    renderTransform,
    onFit,
    onResize,
    onCloseCleanup,
    shouldCloseOnBackdropClick,
  } = config;

  const {
    dialog,
    zoomTarget,
    pointerTarget,
    touchTarget,
    cursorStateTarget,
    centerRefTarget,
    closeBtn,
    zoomInBtn,
    zoomOutBtn,
    zoomResetBtn,
    zoomFitBtn,
    zoomReadout,
  } = elements;

  const abortController = new AbortController();
  const { signal } = abortController;

  let scale = 1;
  let translateX = 0;
  let translateY = 0;
  let previousBodyOverflow = '';

  let isPointerDown = false;
  let isDraggingMouse = false;
  let didMoveDuringDrag = false;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let dragStartX = 0;
  let dragStartY = 0;

  let initialPinchDistance = 0;
  let initialPinchScale = 1;
  let initialPinchTx = 0;
  let initialPinchTy = 0;
  let initialPinchMidX = 0;
  let initialPinchMidY = 0;
  let initialPinchCenterX = 0;
  let initialPinchCenterY = 0;
  let isTouchDragging = false;
  let touchDownX = 0;
  let touchDownY = 0;
  let touchStartX = 0;
  let touchStartY = 0;

  function updateZoomUI(): void {
    const pct = Math.round(scale * 100);
    zoomReadout.textContent = `${pct}%`;

    const atMin = scale <= minScale + 0.01;
    const atMax = scale >= maxScale - 0.01;
    const activeEl = document.activeElement;

    zoomOutBtn.disabled = atMin;
    zoomResetBtn.disabled =
      atMin && Math.abs(translateX) < 1 && Math.abs(translateY) < 1;
    zoomInBtn.disabled = atMax;

    if (
      dialog.open &&
      ((activeEl === zoomOutBtn && zoomOutBtn.disabled) ||
        (activeEl === zoomResetBtn && zoomResetBtn.disabled) ||
        (activeEl === zoomInBtn && zoomInBtn.disabled))
    ) {
      closeBtn.focus({ preventScroll: true });
    }

    zoomTarget.dataset.zoomScale = scale.toFixed(2);
  }

  function clampTranslation(
    tx: number,
    ty: number,
    s: number,
    baseW: number,
    baseH: number
  ): { x: number; y: number } {
    if (s <= 1.01) {
      return { x: 0, y: 0 };
    }
    const maxX = (baseW * (s - 1)) / 2;
    const maxY = (baseH * (s - 1)) / 2;
    return {
      x: Math.min(maxX, Math.max(-maxX, tx)),
      y: Math.min(maxY, Math.max(-maxY, ty)),
    };
  }

  function applyTransform(): void {
    const { width: baseW, height: baseH } = getBaseDimensions();
    const clamped = clampTranslation(translateX, translateY, scale, baseW, baseH);
    translateX = clamped.x;
    translateY = clamped.y;

    renderTransform({
      scale,
      translateX,
      translateY,
      baseWidth: baseW,
      baseHeight: baseH,
    });

    cursorStateTarget.classList.toggle('is-zoomed', scale > 1.01);
    updateZoomUI();
  }

  function resetTransform(): void {
    scale = 1;
    translateX = 0;
    translateY = 0;
    isPointerDown = false;
    isDraggingMouse = false;
    isTouchDragging = false;
    didMoveDuringDrag = false;
    initialPinchDistance = 0;
    cursorStateTarget.classList.remove('is-zoomed', 'is-dragging');
    applyTransform();
  }

  function zoomAtPoint(
    nextScaleRaw: number,
    clientX: number,
    clientY: number
  ): void {
    const nextScale = Math.min(maxScale, Math.max(minScale, nextScaleRaw));

    if (nextScale <= 1.02) {
      if (scale > 1.01) {
        resetTransform();
      } else {
        updateZoomUI();
      }
      return;
    }

    if (Math.abs(nextScale - scale) < 0.001) return;

    const rect = zoomTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const offsetX = clientX - centerX;
    const offsetY = clientY - centerY;
    const ratio = nextScale / scale;

    translateX = translateX - offsetX * (ratio - 1);
    translateY = translateY - offsetY * (ratio - 1);
    scale = nextScale;
    applyTransform();
  }

  function zoomToCenter(nextScaleRaw: number): void {
    const rect = centerRefTarget.getBoundingClientRect();
    const cx =
      rect.width > 0 ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy =
      rect.height > 0 ? rect.top + rect.height / 2 : window.innerHeight / 2;
    zoomAtPoint(nextScaleRaw, cx, cy);
  }

  function onWindowMouseMove(e: MouseEvent): void {
    if (!isPointerDown) return;
    const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (dist > DRAG_THRESHOLD_PX) {
      didMoveDuringDrag = true;
    }
    if (!isDraggingMouse || !didMoveDuringDrag) return;
    translateX = e.clientX - dragStartX;
    translateY = e.clientY - dragStartY;
    applyTransform();
  }

  function onWindowMouseUp(): void {
    isPointerDown = false;
    isDraggingMouse = false;
    cursorStateTarget.classList.remove('is-dragging');
    window.removeEventListener('mousemove', onWindowMouseMove);
    window.removeEventListener('mouseup', onWindowMouseUp);
  }

  function open(prepareContent: () => void, afterOpen?: () => void): void {
    if (!dialog.open) {
      previousBodyOverflow = document.body.style.overflow;
    }
    prepareContent();
    if (!dialog.open) {
      dialog.showModal();
    }
    document.body.style.overflow = 'hidden';
    if (afterOpen) {
      afterOpen();
    } else {
      resetTransform();
    }
  }

  function close(): void {
    if (dialog.open) {
      dialog.close();
    }
    resetTransform();
    onCloseCleanup?.();
    document.body.style.overflow = previousBodyOverflow;
  }

  // Bind event listeners
  updateZoomUI();

  dialog.addEventListener(
    'wheel',
    (e: WheelEvent) => {
      if (!dialog.open) return;
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * wheelSensitivity);
      zoomAtPoint(scale * factor, e.clientX, e.clientY);
    },
    { passive: false, signal }
  );

  pointerTarget.addEventListener(
    'click',
    (e: MouseEvent) => {
      e.stopPropagation();
      if (didMoveDuringDrag) {
        didMoveDuringDrag = false;
        return;
      }
      if (scale > 1.05) {
        resetTransform();
      } else {
        zoomAtPoint(clickZoomScale, e.clientX, e.clientY);
      }
    },
    { signal }
  );

  pointerTarget.addEventListener(
    'mousedown',
    (e: MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      isPointerDown = true;
      didMoveDuringDrag = false;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      if (scale > 1.01) {
        isDraggingMouse = true;
        dragStartX = e.clientX - translateX;
        dragStartY = e.clientY - translateY;
        cursorStateTarget.classList.add('is-dragging');
      } else {
        isDraggingMouse = false;
      }
      window.addEventListener('mousemove', onWindowMouseMove, { signal });
      window.addEventListener('mouseup', onWindowMouseUp, { signal });
    },
    { signal }
  );

  touchTarget.addEventListener(
    'touchstart',
    (e: TouchEvent) => {
      if (!dialog.open) return;
      if (e.touches.length === 2) {
        isTouchDragging = false;
        didMoveDuringDrag = false;
        initialPinchDistance = getTouchDistance(e.touches[0], e.touches[1]);
        initialPinchScale = scale;
        initialPinchTx = translateX;
        initialPinchTy = translateY;
        initialPinchMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        initialPinchMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const rect = zoomTarget.getBoundingClientRect();
        initialPinchCenterX = rect.left + rect.width / 2;
        initialPinchCenterY = rect.top + rect.height / 2;
      } else if (e.touches.length === 1 && scale > 1.01) {
        isTouchDragging = true;
        didMoveDuringDrag = false;
        touchDownX = e.touches[0].clientX;
        touchDownY = e.touches[0].clientY;
        touchStartX = touchDownX - translateX;
        touchStartY = touchDownY - translateY;
      }
    },
    { passive: true, signal }
  );

  touchTarget.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      if (!dialog.open) return;
      if (e.touches.length === 2 && initialPinchDistance > 0) {
        e.preventDefault();
        didMoveDuringDrag = true;
        const dist = getTouchDistance(e.touches[0], e.touches[1]);
        const nextScale = Math.min(
          maxScale,
          Math.max(minScale, initialPinchScale * (dist / initialPinchDistance))
        );
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const ratio = nextScale / initialPinchScale;

        scale = nextScale;
        translateX =
          initialPinchTx -
          (initialPinchMidX - initialPinchCenterX) * (ratio - 1) +
          (midX - initialPinchMidX);
        translateY =
          initialPinchTy -
          (initialPinchMidY - initialPinchCenterY) * (ratio - 1) +
          (midY - initialPinchMidY);
        applyTransform();
      } else if (e.touches.length === 1 && isTouchDragging && scale > 1.01) {
        const dist = Math.hypot(
          e.touches[0].clientX - touchDownX,
          e.touches[0].clientY - touchDownY
        );
        if (dist > DRAG_THRESHOLD_PX) {
          didMoveDuringDrag = true;
        }
        if (didMoveDuringDrag) {
          e.preventDefault();
          translateX = e.touches[0].clientX - touchStartX;
          translateY = e.touches[0].clientY - touchStartY;
          applyTransform();
        }
      }
    },
    { passive: false, signal }
  );

  touchTarget.addEventListener(
    'touchend',
    (e: TouchEvent) => {
      if (e.touches.length < 2) {
        initialPinchDistance = 0;
      }
      if (e.touches.length === 1 && scale > 1.01) {
        isTouchDragging = true;
        touchDownX = e.touches[0].clientX;
        touchDownY = e.touches[0].clientY;
        touchStartX = touchDownX - translateX;
        touchStartY = touchDownY - translateY;
      } else if (e.touches.length === 0) {
        isTouchDragging = false;
      }
    },
    { passive: true, signal }
  );

  zoomInBtn.addEventListener(
    'click',
    () => zoomToCenter(scale * stepFactor),
    { signal }
  );
  zoomOutBtn.addEventListener(
    'click',
    () => zoomToCenter(scale / stepFactor),
    { signal }
  );
  zoomResetBtn.addEventListener('click', () => resetTransform(), { signal });
  if (zoomFitBtn && onFit) {
    zoomFitBtn.addEventListener('click', () => onFit(), { signal });
  }
  closeBtn.addEventListener('click', close, { signal });

  window.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      if (!dialog.open) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomToCenter(scale * stepFactor);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomToCenter(scale / stepFactor);
      } else if (e.key === '0') {
        e.preventDefault();
        resetTransform();
      } else if ((e.key === 'f' || e.key === 'F') && onFit) {
        e.preventDefault();
        onFit();
      }
    },
    { signal }
  );

  if (onResize) {
    window.addEventListener(
      'resize',
      () => {
        if (!dialog.open) return;
        onResize();
      },
      { passive: true, signal }
    );
  }

  dialog.addEventListener(
    'close',
    () => {
      resetTransform();
      onCloseCleanup?.();
      document.body.style.overflow = previousBodyOverflow;
    },
    { signal }
  );

  dialog.addEventListener(
    'click',
    (e: MouseEvent) => {
      if (didMoveDuringDrag) {
        didMoveDuringDrag = false;
        return;
      }
      if (shouldCloseOnBackdropClick(e)) {
        close();
      }
    },
    { signal }
  );

  function destroy(): void {
    onWindowMouseUp();
    if (dialog.open) {
      dialog.close();
    }
    onCloseCleanup?.();
    document.body.style.overflow = previousBodyOverflow;
    abortController.abort();
    delete dialog.dataset.bound;
  }

  return {
    open,
    close,
    resetTransform,
    applyTransform,
    updateZoomUI,
    getScale: () => scale,
    destroy,
  };
}
