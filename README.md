# Owl

Prototype overview: https://woo-mi.github.io/owl/

This repository publishes its `main` branch root through GitHub Pages. No build
step is required.

- `index.html` and `owl-mark.svg` provide the overview page.
- `goal/` is **Goal**, an independent copy of
  `full-page-workspace-layout-including-goals/` with separate saved goals and
  approval preferences. Published at https://woo-mi.github.io/owl/goal/.
- `new-onboarding/` is **New Onboarding**, a standalone copy of the
  `connect-your-apps/v3/` onboarding prototype. It defaults to Grok style
  and retains its screens, animations, and simulated integrations. Published at
  https://woo-mi.github.io/owl/new-onboarding/.
  Its sidebar matches FAB (pet) v3, including expanded/compact navigation,
  recent-chat search, the profile menu, and the fixed Owl icon.
- `being-delightful/` is **Being delightful**, an independent copy of the
  `connect-your-apps/v3/` prototype. It opens the connected appearance step by
  default, retains the onboarding interactions, and saves its appearance separately.
  Published at https://woo-mi.github.io/owl/being-delightful/.
- `floating-action-button-pet/` and `floating-action-button-pet/v4/` open
  **FAB (pet) v3 — side nav only** at `floating-action-button-pet/v4/v3/`
  by default, with the 3D Owl in the sidebar above the new chat button.
  The version selector keeps v1 (before feedback), v2 (no side nav), and
  v4 (v2 + no animation) available. The original v1 is accessible at
  `floating-action-button-pet/v4/?version=v1`.
  Published at https://woo-mi.github.io/owl/floating-action-button-pet/.
- `onbarding-connection/` is **Onbarding connection**, an independent copy of
  `onboarding-loading/` with the connected-apps canvas from `connect-your-apps/v3/`.
  It retains the original sidebar and profile interactions and opens V2 by default
  at `onbarding-connection/v2/`. The version selector keeps the original V1 available
  at `onbarding-connection/?prototype=v1`, with its label struck through.
  Published at https://woo-mi.github.io/owl/onbarding-connection/.
- `onboarding-loading/` is **Onboarding Loading**, an independent copy of
  `floating-action-button-pet/v4/v3/` with the same sidebar and profile interactions.
  Published at https://woo-mi.github.io/owl/onboarding-loading/.
- `ui-optimization/` is **UI optimization**, a responsive copy of the Pen
  **third-party** and **third-party selected** screens, with an animated approval transition. Published at https://woo-mi.github.io/owl/ui-optimization/.
- `reply-ux-pattern/` is **Reply UX Pattern**, an independent static copy of FTUX.
  **color code** matches the updated Pen frame, using topic-colored prompts and connectors.
  The picker shows one topic - time gap, two topics, and more than three topics, in that order.
  Color code and color code · colored ticks remain available by direct link.
  Former V1–V9 links open their current replacement designs.
  All conversations appear in full without animation.
  Published at https://woo-mi.github.io/owl/reply-ux-pattern/.
- `emoji/` is **emoji**, based on the Pen `1 default` screen.
  Published at https://woo-mi.github.io/owl/emoji/.
- `owl-affordance/` is **Owl affordance**, based on the Pen `Owl affordance new`
  frame (`wPX4D`). Its white “Meet your Owl” coach mark introduces Owls from the search home screen.
  “Got it” or Escape dismisses the coach mark; the highlighted rail icon
  opens the FTUX prototype. Published at https://woo-mi.github.io/owl/owl-affordance/.
- `owl-old/` is **Owl old**, a standalone snapshot of the overview and its local
  prototypes at commit `520b976`. Published at https://woo-mi.github.io/owl/owl-old/.
  Existing external prototype links keep their original destinations.
- `full-page-workspace-layout-including-goals/` is **Full-Page Workspace Layout Including Goals**, an independent copy of
  `for-dev/` at commit `e3504ba`. V1 opens the Pen **Workspace Page** layout from the owl profile,
  with a compact application rail, full-page workspace navigation, Goals, and the New goal flow.
  Published at https://woo-mi.github.io/owl/full-page-workspace-layout-including-goals/.
- `mvp-new/` contains the current **MVP NEW** prototype, published at
  https://woo-mi.github.io/owl/mvp-new/.
- `clean-up/` is **clean up**, an independent copy of `mvp-animated/` with the original animations and interactions. Published at https://woo-mi.github.io/owl/clean-up/.
- `mvp-animated/` is the animated copy of For dev, published at
  https://woo-mi.github.io/owl/mvp-animated/. It opens Oct 28 V2.
  The former `mvp-next/` URL redirects to this prototype.
- The MVP, Prototyping 1, and Prototyping 2 links retain their existing destinations
  in `woo-mi/agent-home-versions`.

Make future MVP NEW and overview-page updates in this repository. The previous
MVP NEW address in `agent-home-versions` redirects to the new location, preserving
its view, reply-thread query parameters, and hash.
