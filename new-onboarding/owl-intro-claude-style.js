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

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['claude-style'] = `
    <div class="owl-intro-claude-content">
      <div class="owl-intro-claude-layout">
        <header class="owl-intro-claude-hero">
          <h1 id="intro-title" tabindex="-1">Get started with Owls</h1>
          <p>Proactively keep you informed about what matter most across the entire Wisdom</p>
        </header>
        <section class="owl-intro-claude-card" aria-label="How your Owl works">
          <div class="owl-intro-claude-features">
            ${rows.map(row => `
              <details class="owl-intro-claude-feature" open>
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
              <input id="claude-project-access" class="owl-intro-claude-switch" type="checkbox" role="switch" checked aria-describedby="claude-project-access-description">
            </div>
            <p id="claude-project-access-description">Claude reads your projects, including their tasks and routines.</p>
            <a class="owl-intro-claude-projects-link" data-intro-continue href="?version=grok-style&amp;introVersion=claude-style&amp;step=connections">Choose specific projects</a>
          </div>
        </section>
      </div>
      <a class="owl-intro-continue owl-intro-claude-next" data-intro-continue href="?version=grok-style&amp;introVersion=claude-style&amp;step=connections">Next</a>
    </div>`;
})();
