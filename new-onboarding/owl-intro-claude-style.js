(() => {
  'use strict';

  const view = document.querySelector('#intro-onboarding');
  const readScreen = () => {
    const value = new URL(location.href).searchParams.get('introScreen');
    return value === '2' || value === '3' ? Number(value) : 1;
  };

  function progress(screen) {
    return `<ol class="owl-intro-claude-progress" aria-label="Introduction">
      ${[1, 2, 3].map(number => `<li class="owl-intro-claude-progress-item${screen === number ? ' is-current' : ''}" aria-label="Step ${number} of 3"${screen === number ? ' aria-current="step"' : ''}><span aria-hidden="true"></span></li>`).join('')}
    </ol>`;
  }

  function firstScreen() {
    return `
      <div class="owl-intro-claude-layout">
        <header class="owl-intro-claude-hero">
          <h1 id="intro-title" tabindex="-1">Get started with Owls</h1>
          <p>Proactively keep you informed about what matter most across the entire Wisdom</p>
        </header>
        <figure class="owl-intro-claude-chat" aria-label="An animated Owl chat showing saved context, priorities, and a recommended routine.">
          <div class="owl-intro-interface-window">
            <iframe data-intro-interface-frame src="../lean-out-ui/v5/?introPreview=1&amp;previewVersion=snug-user-bubbles-owl-18" title="Owl chat animation preview" tabindex="-1" aria-hidden="true" inert></iframe>
          </div>
        </figure>
      </div>`;
  }

  function illustratedScreen(screen) {
    const title = screen === 2 ? 'Give owl your goals' : 'Have your owl do work for you and your team';
    const description = screen === 2 ? 'Between reviews, it works across Wisdom and your connected tools.' : 'Work including Reports, Apps, and Domains.';
    const asset = screen === 2 ? 'connected-apps' : 'task-workflow';
    const alt = screen === 2 ? 'Connected apps: Blue links in UX design, Upturn, Claude Code, and Gmail, Calendar +5. The project, Upturn, and Google apps are marked Found.' : 'Reports, apps, and task panels with a spring launch task: Plan the spring launch — Put together the budget.';
    return `
      <div class="owl-intro-claude-layout owl-intro-claude-illustrated-layout">
        <header class="owl-intro-claude-hero">
          <h1 id="intro-title" tabindex="-1">${title}</h1>
          <p>${description}</p>
        </header>
        <figure class="owl-intro-claude-artwork"><img src="assets/claude-style/${asset}.svg" alt="${alt}"></figure>
      </div>`;
  }

  function renderScreen(screen) {
    return `<div class="owl-intro-claude-content" data-claude-screen="${screen}">
      ${progress(screen)}
      ${screen === 1 ? firstScreen() : illustratedScreen(screen)}
      ${screen < 3
        ? `<button class="owl-intro-continue owl-intro-claude-next" type="button" data-claude-next="${screen + 1}">Next</button>`
        : '<a class="owl-intro-continue owl-intro-claude-next" data-intro-continue href="?version=grok-style&amp;introVersion=claude-style&amp;introScreen=3&amp;step=connections">Get started</a>'}
    </div>`;
  }

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['claude-style'] = renderScreen(1);
  window.OwlIntroRenderers ||= {};
  window.OwlIntroRenderers['claude-style'] = () => {
    return renderScreen(readScreen());
  };

  view.addEventListener('click', event => {
    const button = event.target.closest('button[data-claude-next]');
    if (!button || !view.contains(button)) return;
    const screen = Number(button.dataset.claudeNext);
    if (screen !== 2 && screen !== 3) return;
    const url = new URL(location.href);
    url.searchParams.set('introVersion', 'claude-style');
    url.searchParams.set('introScreen', String(screen));
    history.pushState(history.state, '', url.pathname + url.search + url.hash);
    window.dispatchEvent(new CustomEvent('owl-intro:screen-change', {detail: {version: 'claude-style', screen}}));
  });
})();
