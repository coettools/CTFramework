// Only a held touch takes over scrolling. Until then the browser owns the gesture.
const HoldTime = 250;
const ScrollMargin = 40;

const ScrollParent = (node) => {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /^(auto|scroll|overlay)$/.test(getComputedStyle(parent).overflowY)) return parent;
  }

  return node.ownerDocument.scrollingElement;
};

export class ReorderDrag {
  constructor(handle, event, { Start, Move, End }) {
    this._events = new AbortController();
    this._move = Move;
    this._startY = event.clientY;
    this._y = this._startY;
    this._active = false;
    const { signal } = this._events;
    const document = handle.ownerDocument;
    const Cancel = () => End(false);
    document.defaultView.addEventListener("blur", Cancel, { signal });
    document.addEventListener(
      "keydown",
      (key) => {
        if (key.key !== "Escape") return;
        key.preventDefault();
        key.stopPropagation();
        Cancel();
      },
      { signal, capture: true },
    );

    const Begin = () => {
      this._parent = ScrollParent(handle);
      this._active = true;
      Start();
    };

    if (event.pointerType === "touch") {
      this._timer = setTimeout(Begin, HoldTime);
      handle.addEventListener("contextmenu", (menu) => menu.preventDefault(), { signal });
      handle.addEventListener(
        "touchmove",
        (move) => {
          if (move.touches.length !== 1) return Cancel();
          const point = move.touches[0];
          if (!this._active) {
            if (Math.hypot(point.clientX - event.clientX, point.clientY - this._startY) > 7) Cancel();

            return;
          }
          if (!move.cancelable) return Cancel();
          move.preventDefault();
          this.Track(point.clientY);
        },
        { signal, passive: false },
      );
      handle.addEventListener("touchend", () => End(this._active), { signal });
      handle.addEventListener("touchcancel", Cancel, { signal });
      document.addEventListener(
        "touchstart",
        (start) => {
          if (start.touches.length > 1) Cancel();
        },
        { signal },
      );

      return;
    }

    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    handle.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        if (!this._active && Math.abs(move.clientY - this._startY) >= 4) Begin();
        if (this._active) this.Track(move.clientY);
      },
      { signal },
    );
    handle.addEventListener(
      "pointerup",
      (up) => {
        if (up.pointerId === event.pointerId) End(this._active);
      },
      { signal },
    );
    handle.addEventListener("lostpointercapture", Cancel, { signal });
    handle.addEventListener("pointercancel", Cancel, { signal });
  }

  Track(y) {
    this._y = y;
    this._move(y);
    if (!this._frame) this._frame = requestAnimationFrame(() => this.Scroll());
  }

  Scroll() {
    this._frame = null;
    const parent = this._parent;
    const document = parent.ownerDocument;
    const viewport = document.documentElement.clientHeight;
    const bounds = parent === document.scrollingElement ? { top: 0, bottom: viewport } : parent.getBoundingClientRect();
    const top = Math.max(bounds.top, 0);
    const bottom = Math.min(bounds.bottom, viewport);
    const margin = Math.min(ScrollMargin, (bottom - top) / 3);
    const distance = this._y < top + margin ? this._y - top - margin : Math.max(0, this._y - bottom + margin);
    if (!distance) return;
    const previous = parent.scrollTop;
    parent.scrollTop += Math.sign(distance) * Math.min(14, Math.ceil(Math.abs(distance) / 3));
    if (parent.scrollTop !== previous) this.Track(this._y);
  }

  Dispose() {
    this._events.abort();
    clearTimeout(this._timer);
    cancelAnimationFrame(this._frame);
  }
}
