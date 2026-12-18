(() => {
  'use strict';

  const view = document.querySelector('#intro-onboarding');
  const readScreen = () => {
    const value = new URL(location.href).searchParams.get('introScreen');
    return value === '2' || value === '3' ? Number(value) : 1;
  };

  function progress(screen) {
    const titles = ['Get started with Owl', 'Let Owl work toward your goals', 'Hand off work to Owl'];
    return `<ol class="owl-intro-claude-progress" aria-label="Introduction">
      ${[1, 2, 3].map(number => `<li class="owl-intro-claude-progress-item${screen === number ? ' is-current' : ''}"><button type="button" data-claude-screen="${number}" aria-label="Go to screen ${number}: ${titles[number - 1]}"${screen === number ? ' aria-current="step"' : ''}><span aria-hidden="true"></span></button></li>`).join('')}
    </ol>`;
  }

  function firstScreen() {
    return `
      <div class="owl-intro-claude-layout">
        <header class="owl-intro-claude-hero">
          <h1 id="intro-title" tabindex="-1">Get started with Owl</h1>
          <p>Your Owl proactively keeps you informed about what matters most.</p>
        </header>
        <figure class="owl-intro-claude-chat" aria-label="An animated Owl chat showing saved context, priorities, and a recommended routine.">
          <div class="owl-intro-interface-window">
            <iframe data-intro-interface-frame src="../lean-out-ui/v5/?introPreview=1&amp;previewVersion=shared-playback-21&amp;theme=${window.OwlIntroTheme?.read() || 'light'}" title="Owl chat animation preview" tabindex="-1" aria-hidden="true" inert></iframe>
          </div>
        </figure>
      </div>`;
  }

  function illustratedScreen(screen, mobile) {
    const title = screen === 2 ? 'Let Owl work toward<br>your goals' : 'Hand off work to Owl';
    const description = screen === 2 ? 'It learns what you\'re working toward, then makes progress across Wisdom and your connected tools. You review as it goes.' : 'Reports, apps, and domains your owl built for you and your team.';
    const theme = window.OwlIntroTheme?.read() || 'light';
    const artwork = screen === 2
      ? window.OwlIntroGoalDemo.render()
      : `<figure class="owl-intro-claude-artwork"><object data-intro-workflow-image type="image/svg+xml" data="assets/claude-style/${theme === 'dark' ? 'task-workflow-dark.svg' : 'task-workflow-blue.svg'}?v=task-card-position-7${mobile ? '#mobile' : ''}" role="img" aria-label="Blue Owl working across reports, apps, and domains, completing the budget task for upcoming renewals." tabindex="-1"></object></figure>`;
    return `
      <div class="owl-intro-claude-layout owl-intro-claude-illustrated-layout">
        <header class="owl-intro-claude-hero">
          <h1 id="intro-title" tabindex="-1">${title}</h1>
          <p>${description}</p>
        </header>
        ${artwork}
      </div>`;
  }

  function renderScreen(screen) {
    const mobile = window.OwlOnboardingDevice?.read() === 'mobile';
    const actionLabel = screen < 3 ? 'Next' : 'Get started';
    const actionContent = mobile ? `<span class="owl-intro-button-label">${actionLabel}</span>` : actionLabel;
    const content = `<div class="owl-intro-claude-content${mobile ? ' owl-intro-mobile-content' : ''}" data-claude-screen="${screen}">
      ${mobile ? '<div class="owl-intro-mobile-status" aria-hidden="true"><span>9:41</span><img src="assets/claude-style/mobile-status-icons.svg" alt=""></div>' : ''}
      ${progress(screen)}
      ${screen === 1 ? firstScreen() : illustratedScreen(screen, mobile)}
      ${mobile ? '<footer class="owl-intro-mobile-footer">' : ''}
      ${screen < 3
        ? `<button class="owl-intro-continue owl-intro-claude-next" type="button" data-claude-next="${screen + 1}">${actionContent}</button>`
        : `<a class="owl-intro-continue owl-intro-claude-next" data-intro-continue href="?version=grok-style&amp;introVersion=claude-style&amp;introScreen=3&amp;step=connections">${actionContent}</a>`}
      ${mobile ? '<div class="owl-intro-mobile-home" aria-hidden="true"></div></footer>' : ''}
    </div>`;
    return mobile ? `<div class="owl-intro-mobile-preview">${content}</div>` : content;
  }

  // Fit the 430 × 935 Pen canvas on desktop; phones use their native width.
  function fitMobilePreview() {
    const scale = Math.min(1, Math.max(.45, (innerHeight - 96) / 935), (innerWidth - 48) / 430);
    document.documentElement.style.setProperty('--intro-mobile-scale', String(scale));
  }
  window.addEventListener('resize', fitMobilePreview);
  fitMobilePreview();

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['claude-style'] = renderScreen(1);
  window.OwlIntroRenderers ||= {};
  window.OwlIntroRenderers['claude-style'] = () => {
    return renderScreen(readScreen());
  };

  view.addEventListener('click', event => {
    const button = event.target.closest('button[data-claude-next], button[data-claude-screen]');
    if (!button || !view.contains(button)) return;
    const screen = Number(button.dataset.claudeScreen ?? button.dataset.claudeNext);
    if (![1, 2, 3].includes(screen) || screen === readScreen()) return;
    const url = new URL(location.href);
    url.searchParams.set('introVersion', 'claude-style');
    url.searchParams.set('introScreen', String(screen));
    history.pushState(history.state, '', url.pathname + url.search + url.hash);
    window.dispatchEvent(new CustomEvent('owl-intro:screen-change', {detail: {version: 'claude-style', screen}}));
  });
})();
