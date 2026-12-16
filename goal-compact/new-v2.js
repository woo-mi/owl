(() => {
  'use strict';
  const descriptions = {
    adoption: 'Agent usage across customers is tracked consistently, with practical ideas to improve it.',
    renewals: 'Dec 15 early afternoon: no new activity report or substantive app change since midday.',
    interfaces: 'Dec 15 early afternoon: no tracked interface change since midday.',
    reporting: 'Dec 15 early afternoon: no new activity report or substantive app change since midday.',
    apac: 'Progress is paused. Review coverage and next steps in Owl Chat.'
  };
  window.goalNewV2 = {
    render: context => window.goalNewV1.render({ ...context, variant: 'new-v2', descriptions })
  };
})();
