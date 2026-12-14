/* Marketing demo content; timing and motion remain in the native playback engine. */
(() => {
  'use strict';

  function createCard() {
    const message = document.createElement('div');
    message.className = 'ftux-flow reply-timeline marketing-forecast-message';
    message.dataset.demoMessage = 'true';
    message.innerHTML = `
      <div class="timeline-group timeline-stack" style="--timeline-gap:16px">
      <a class="timeline-link-chip marketing-forecast-link" href="../marketing-assets/owl-marketing.mp4"><span class="marketing-forecast-link-icon" aria-hidden="true"></span><span>Forecast track live app</span></a>
      <a class="timeline-card marketing-forecast-card" href="../marketing-assets/owl-marketing.mp4" aria-label="Open Forecast Tracker">
        <span class="timeline-card-details">
          <span class="timeline-card-copy"><strong>Forecast Tracker</strong><span>Next quarter's forecast, pipeline coverage, and the gap to plan.</span></span>
          <span class="timeline-card-meta"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 11h18M10 11v10"/></svg>Live App · Ready to open</span>
        </span>
        <svg class="timeline-card-thumbnail" viewBox="0 0 124 125" role="img" aria-label="Forecast Tracker preview">
          <rect width="124" height="125" fill="#f6f8fb"/>
          <text x="12" y="20" fill="#5e6e86" font-family="Inter, sans-serif" font-size="8" font-weight="600">FORECAST TRACKER</text>
          <rect x="12" y="31" width="87" height="25" rx="7" fill="#e7ebf2"/><rect x="20" y="39" width="71" height="3" rx="1.5" fill="#abb9cd"/><rect x="20" y="46" width="53" height="3" rx="1.5" fill="#c6d0df"/><rect x="35" y="64" width="77" height="22" rx="7" fill="#dcebfb"/><rect x="43" y="74" width="60" height="3" rx="1.5" fill="#79a7d9"/><rect x="12" y="94" width="72" height="19" rx="6" fill="#e7ebf2"/><rect x="20" y="102" width="55" height="3" rx="1.5" fill="#adbbd0"/>
        </svg>
      </a>
      </div>`;
    message.querySelectorAll('a').forEach(link => link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      window.OwlMarketingVideo.open(event.currentTarget);
    }));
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
      'I can build out a forecast app for you and we can dive into the details together to see how we can make up the coverage gap.',
      'Would you like to build a live app?'
    ]),
    confirmationReply: 'Yes',
    declinedReply: 'No problem. We can keep exploring the forecast.',
    buildSteps: Object.freeze([
      { label: 'Working', icon: 'working' },
      { label: 'Building your live app…', icon: 'pipeline', duration: 3000 }
    ]),
    createCard
  });
})();
