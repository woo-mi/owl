# clean up

GitHub Pages: https://woo-mi.github.io/owl/clean-up/

Independent copy of https://woo-mi.github.io/owl/mvp-animated/, created December 18, 2026.

The conversation content and original reply interactions are preserved. The chat input, bottom-origin message animation and smooth scroll following, Minimi identity, sidebar behavior, and full-page workspace match https://woo-mi.github.io/owl/lean-out-ui/v5/.

Messages begin above the composer and move upward as new messages arrive. Scrolling up pauses automatic following; returning to the bottom resumes it. Reduced-motion preferences skip entrance and scroll animation. The input grows for multiline drafts while its attach, microphone, and send controls stay anchored.

The Minimi header opens the workspace. The sidebar Minimi item and the workspace back button return to chat; New Chat resets the conversation. Goals and settings have independent browser-storage keys for this copy.

All runtime assets are local. Static HTML, CSS, and JavaScript; no build step. Serve this directory over HTTP.

Reply-thread behavior follows the Reply UX Pattern while retaining this prototype’s UI and original content. The quoted question jumps to its parent message; Replies opens the existing revenue thread with independent draft, attachment, and reply state. Thread replies stay local to that thread. Close, Escape, outside clicks, and browser Back return to the main chat’s saved reading position and draft. Direct thread links and browser Forward are supported. New Chat clears thread state.

Thread references replace the curved connector lines. Each original question has Unread and Replies controls; related response groups show a plain “replied to a thread:” link back to that question. Revenue and app-delivery replies have separate state. Unread opens the first unread response and clears only that thread’s unread indicator; Replies keeps unread status. Local sends update the corresponding reply count.
