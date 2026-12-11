/* Connected-apps welcome and Domain follow-ups on the native V5 playback clock. */
(() => {
  'use strict';
  if (new URL(location.href).searchParams.get('introPreview') !== '1') return;

  const messages = document.getElementById('messages');
  if (!messages) return;
  // Preview copy only: the standalone prototype keeps its original conversation.
  window.OwlIntroPreviewTurns = [
    {
      question: 'Which deals in the Sales domain need attention this week?',
      steps: [
        { label: 'Working', icon: 'working' },
        { label: 'Reading Sales domain', icon: 'domains' },
        { label: 'Checking stalled deals', icon: 'pipeline' },
        { label: 'Summarizing risks', icon: 'summary' }
      ],
      answer: 'Wells Fargo ($1.5M) has a stale next step. BMO and Davis Polk ($500K each) are stalled. I’d prioritize owner follow-ups on those three deals.',
      reaction: 'thumbs-up'
    },
    {
      question: 'What’s driving the pipeline changes in that domain?',
      steps: [
        { label: 'Working', icon: 'working' },
        { label: 'Comparing pipeline stages', icon: 'pipeline' },
        { label: 'Reviewing deal activity', icon: 'pipeline' },
        { label: 'Preparing your summary', icon: 'summary' }
      ],
      answer: 'The pipeline is still weighted toward early stages: $10.91M is in Discovery, compared with $5.84M in Decision Making. Stage movement and overdue next steps are the key signals to watch.',
      reaction: 'eyes'
    },
    {
      question: 'Add those risks to my morning brief and keep an eye on changes.',
      steps: [
        { label: 'Working', icon: 'working' },
        { label: 'Updating Morning brief', icon: 'routine' },
        { label: 'Adding Sales domain signals', icon: 'domains' }
      ],
      answer: 'Done. Your morning brief will include stalled deals, stage changes, and overdue follow-ups from the Sales domain. I’ll flag important changes as they happen.',
      reaction: 'thumbs-up'
    }
  ];
  const input = document.getElementById('message-input');
  if (input) {
    input.dataset.prefill = window.OwlIntroPreviewTurns[0].question;
    input.value = '';
  }

  // Keep five top-level message units. The native engine pairs the date with
  // the first unit, then gives each bubble and the complete card one entrance.
  messages.innerHTML = `
    <div class="ftux-flow reply-timeline intro-preview-opening">
      <div class="timeline-section timeline-stack">
        <time id="welcome-date" class="timeline-date"></time>
        <div class="timeline-message timeline-stack" aria-label="Message from Owl">
          <article class="message assistant-message ftux-bubble timeline-bubble">
            <p class="message-copy timeline-text">Hi Woomi, I have saved your context and setup.</p>
          </article>
        </div>
        <div class="timeline-message timeline-stack" aria-label="Message from Owl">
          <section class="message assistant-message ftux-bubble timeline-bubble intro-preview-context" aria-label="Personal identity">
            <h2>Personal identity</h2>
            <p>Product at WisdomAI</p>
            <div class="intro-preview-bullet"><span aria-hidden="true">•</span><p>Working on launch readiness and customer follow-ups</p></div>
            <p>You can review it on <button class="intro-preview-link" data-chat-action="profile" type="button" aria-haspopup="dialog">profile</button>.</p>
          </section>
        </div>
        <div class="timeline-message timeline-stack" aria-label="Message from Owl">
          <section class="message assistant-message ftux-bubble timeline-bubble intro-preview-context" aria-label="What matters now">
            <h2>What matters now</h2>
            <p>Wednesday’s launch review</p>
            <div class="intro-preview-bullet"><span aria-hidden="true">•</span><p>Get Wednesday’s launch review ready. Bring positioning, demo readiness and next owners together.</p></div>
            <p>I can do more when you connect more apps <button class="intro-preview-link" data-chat-action="connections" type="button">here</button>.</p>
          </section>
        </div>
        <div class="timeline-message timeline-stack" aria-label="Message from Owl">
          <article class="message assistant-message ftux-bubble timeline-bubble">
            <p class="message-copy timeline-text">Would you like to start with setting up the recommended routine?</p>
          </article>
        </div>
        <div class="timeline-message timeline-stack" style="--timeline-gap:4px" aria-label="Recommended routine from Owl">
          <div class="owl-chat-approval-slot">
            <article class="owl-chat-approval-card" aria-labelledby="chat-approval-title">
              <header class="request-source"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16"/></svg><span>Routine</span></header>
              <div class="request-body">
                <dl class="request-fields">
                  <div class="request-field"><dt>Type</dt><dd><h2 id="chat-approval-title">Morning brief</h2></dd></div>
                  <div class="request-field"><dt>Description</dt><dd>Today’s priorities and follow-ups. Review your commitments and open action items to plan the day.</dd></div>
                  <div class="request-field"><dt>Schedule</dt><dd>Weekdays · 9 AM IST</dd></div>
                  <div class="request-field"><dt>Visibility</dt><dd>Only you</dd></div>
                </dl>
                <div class="request-actions" aria-label="Routine controls"><button class="action secondary" data-chat-action="skip-routine" type="button">Skip</button><button class="action primary" data-chat-action="use-routine" type="button">Use</button></div>
              </div>
            </article>
          </div>
          <time id="welcome-timestamp" class="timeline-stamp"></time>
        </div>
      </div>
    </div>`;
})();
