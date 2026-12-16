(() => {
  'use strict';
  window.goalNewV2 = {
    render: context => window.goalNewV1.render({ ...context, variant: 'new-v2', withDescriptions: true })
  };
})();
