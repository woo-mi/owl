/* Keep the last message flush with the composer as its height changes. */
(() => {
  'use strict';

  function start() {
    const scroll = document.getElementById('chat-scroll');
    const dock = document.querySelector('.main > .composer-dock');
    if (!scroll || !dock) return;
    let clearance = -1;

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
    window.addEventListener('resize', update);
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
