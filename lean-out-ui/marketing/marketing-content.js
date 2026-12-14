/* Marketing demo content; timing and motion remain in the native playback engine. */
(() => {
  'use strict';

  function createCard() {
    const message = document.createElement('div');
    message.className = 'ftux-flow reply-timeline marketing-forecast-message';
    message.dataset.demoMessage = 'true';
    message.innerHTML = `
      <section class="timeline-card marketing-forecast-card" aria-label="Forecast Tracker">
        <div class="timeline-card-details">
          <div class="timeline-card-copy"><strong>Forecast Tracker</strong></div>
          <div class="timeline-card-meta"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 11h18M10 11v10"/></svg><span>Live App · Ready to build</span></div>
          <button class="marketing-forecast-build" type="button"><span class="marketing-forecast-build-content"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m9 2 2.2 6.8L18 11l-6.8 2.2L9 20l-2.2-6.8L0 11l6.8-2.2L9 2Zm11 12 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z"/></svg>Build Live app</span></button>
        </div>
        <div class="timeline-card-thumbnail marketing-forecast-thumbnail" aria-hidden="true">
          <div class="marketing-forecast-cockpit"><span class="marketing-forecast-accent"></span><strong>CRO Cockpit</strong><div class="marketing-forecast-tiles"><i></i><i></i><i></i><i></i></div><div class="marketing-forecast-lines"><i></i><i></i><i></i><i></i></div><div class="marketing-forecast-chart"></div></div>
        </div>
      </section>`;
    message.querySelector('button').addEventListener('click', event => {
      window.OwlMarketingVideo.open(event.currentTarget);
    });
    return message;
  }

  window.OwlMarketingContent = Object.freeze({
    question: "I need to dive into next quarter's forecast and what we need to do to make plan.",
    steps: Object.freeze([
      { label: 'Working', icon: 'working' },
      { label: 'Reading forecast target', icon: 'pipeline' },
      { label: 'Reviewing open pipeline', icon: 'pipeline' },
      { label: 'Checking coverage', icon: 'pipeline' },
      { label: 'Preparing forecast summary', icon: 'summary' }
    ]),
    answers: Object.freeze([
      "Got it. Next quarter's target is $345M. Your open pipeline sits at $438M, which is 1.27x coverage. This is below your target coverage of 1.7x.",
      'I can build out a forecast app for you and we can dive into the details together to see how we can make up the coverage gap.'
    ]),
    createCard
  });
})();
