(() => {
  'use strict';

  const rows = [
    {
      icon: 'blocks',
      background: '#F8EBC7',
      title: 'Acts for you, even while you’re away',
      description: 'Some actions always need your OK.',
    },
    {
      icon: 'messages-square',
      background: '#EEEAF5',
      title: 'Uses your Claude activity',
      description: 'It reads your chats, projects, and coding sessions, and can act in some of them.',
    },
    {
      icon: 'sticky-note',
      background: '#E4EFEB',
      title: 'Learns how you like to work',
      description: 'Your Claude model training setting applies.',
    },
    {
      icon: 'users-round',
      background: '#E5EFFB',
      title: 'Shares info when tasks need it',
      description: 'It can send your info to connectors, device apps, websites, and people.',
    },
    {
      icon: 'sliders-horizontal',
      background: '#EEECE6',
      title: 'Your controls',
      description: 'Pause scheduled tasks or disconnect most connectors in Settings.',
    },
  ];

  const view = document.querySelector('#intro-onboarding');
  const preferences = {projectAccess: true, openRows: rows.map(() => true)};
  const readScreen = () => {
    const value = new URL(location.href).searchParams.get('introScreen');
    return value === '2' || value === '3' ? Number(value) : 1;
  };

  function rememberPreferences() {
    const checkbox = view.querySelector('#claude-project-access');
    if (checkbox) preferences.projectAccess = checkbox.checked;
    view.querySelectorAll('[data-claude-feature]').forEach(row => {
      preferences.openRows[Number(row.dataset.claudeFeature)] = row.open;
    });
  }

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
        <section class="owl-intro-claude-card" aria-label="How your Owl works">
          <div class="owl-intro-claude-features">
            ${rows.map((row, index) => `
              <details class="owl-intro-claude-feature" data-claude-feature="${index}"${preferences.openRows[index] ? ' open' : ''}>
                <summary>
                  <span class="owl-intro-claude-icon" style="--claude-icon-background:${row.background}" aria-hidden="true">
                    <span><img src="assets/claude-style/${row.icon}.svg" alt=""></span>
                  </span>
                  <span class="owl-intro-claude-feature-title">${row.title}</span>
                  <span class="owl-intro-claude-chevron" aria-hidden="true"><img src="assets/claude-style/chevron-down.svg" alt=""></span>
                </summary>
                <p>${row.description}</p>
              </details>`).join('')}
          </div>
          <div class="owl-intro-claude-projects">
            <div class="owl-intro-claude-projects-heading">
              <label for="claude-project-access">Allow access to your projects</label>
              <input id="claude-project-access" class="owl-intro-claude-switch" type="checkbox" role="switch"${preferences.projectAccess ? ' checked' : ''} aria-describedby="claude-project-access-description">
            </div>
            <p id="claude-project-access-description">Claude reads your projects, including their tasks and routines.</p>
            <a class="owl-intro-claude-projects-link" data-intro-continue href="?version=grok-style&amp;introVersion=claude-style&amp;step=connections">Choose specific projects</a>
          </div>
        </section>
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
    rememberPreferences();
    return renderScreen(readScreen());
  };

  view.addEventListener('change', event => {
    if (event.target.matches('#claude-project-access')) rememberPreferences();
  });
  view.addEventListener('toggle', event => {
    if (event.target.matches('[data-claude-feature]')) rememberPreferences();
  }, true);
  window.addEventListener('owl-intro:before-render', rememberPreferences);
  view.addEventListener('click', event => {
    const button = event.target.closest('button[data-claude-next]');
    if (!button || !view.contains(button)) return;
    const screen = Number(button.dataset.claudeNext);
    if (screen !== 2 && screen !== 3) return;
    rememberPreferences();
    const url = new URL(location.href);
    url.searchParams.set('introVersion', 'claude-style');
    url.searchParams.set('introScreen', String(screen));
    history.pushState(history.state, '', url.pathname + url.search + url.hash);
    window.dispatchEvent(new CustomEvent('owl-intro:screen-change', {detail: {version: 'claude-style', screen}}));
  });
})();
