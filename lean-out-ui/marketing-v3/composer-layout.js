/* Measure the space occupied by the composer as its height changes. */
(() => {
  'use strict';
  let measurementInput;

  function resize(input) {
    const form = input?.closest('#message-form');
    if (!form) return;
    const width = form.getBoundingClientRect().width;
    if (!width) return;
    const style = getComputedStyle(input);
    const lineHeight = parseFloat(style.lineHeight) || 17;
    if (!measurementInput) {
      measurementInput = document.createElement('textarea');
      measurementInput.tabIndex = -1;
      measurementInput.setAttribute('aria-hidden', 'true');
      measurementInput.style.cssText = 'position:fixed;left:-10000px;top:0;height:0;min-height:0;max-height:none;padding:0;border:0;box-sizing:content-box;overflow:hidden;visibility:hidden;pointer-events:none;resize:none;';
      document.body.append(measurementInput);
    }
    for (const key of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'wordSpacing', 'textIndent', 'tabSize']) {
      measurementInput.style[key] = style[key];
    }
    measurementInput.value = input.value || ' ';
    const measure = targetWidth => {
      measurementInput.style.width = `${Math.max(1, targetWidth)}px`;
      return Math.max(lineHeight, measurementInput.scrollHeight);
    };
    // Keep every line between the attachment and action buttons.
    const naturalHeight = measure(width - 150);
    const expanded = Boolean(input.value) && naturalHeight > lineHeight + 1;
    const maximum = Math.min(140, parseFloat(style.maxHeight) || 140);
    const textHeight = Math.min(naturalHeight, maximum);
    const introPreview = document.documentElement.dataset.introPreview === '1';
    const minimumHeight = introPreview ? 48 : 56;
    const verticalPadding = introPreview ? 20 : expanded ? 32 : 28;
    form.classList.toggle('is-expanded', expanded);
    form.style.height = `${Math.max(minimumHeight, textHeight + verticalPadding)}px`;
    input.style.height = `${textHeight}px`;
    input.style.overflowY = naturalHeight > maximum ? 'auto' : 'hidden';
  }

  window.LeanOutComposer = Object.freeze({ resize });

  function start() {
    const scroll = document.getElementById('chat-scroll');
    const dock = document.querySelector('.main > .composer-dock');
    if (!scroll || !dock) return;
    const input = document.getElementById('message-input');
    const form = document.getElementById('message-form');
    let clearance = -1;
    let measuredWidth = -1;

    function update() {
      const scrollRect = scroll.getBoundingClientRect();
      const dockRect = dock.getBoundingClientRect();
      if (!scrollRect.height || !dockRect.height) return;
      const next = Math.max(0, scrollRect.bottom - dockRect.top);
      if (Math.abs(next - clearance) < .5) return;
      const atBottom = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 2;
      clearance = next;
      scroll.style.setProperty('--lean-out-composer-clearance', `${next}px`);
      if (atBottom) scroll.scrollTop = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
    }

    const observer = new ResizeObserver(update);
    observer.observe(dock);
    observer.observe(scroll);
    const widthObserver = new ResizeObserver(() => {
      const width = form.getBoundingClientRect().width;
      if (Math.abs(width - measuredWidth) <= .5) return;
      measuredWidth = width;
      resize(input);
    });
    widthObserver.observe(form);
    window.addEventListener('resize', update);
    resize(input);
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
