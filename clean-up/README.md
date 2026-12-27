# clean up

GitHub Pages: https://woo-mi.github.io/owl/clean-up/

Independent copy of https://woo-mi.github.io/owl/mvp-animated/, created December 18, 2026.

The conversation content and original reply interactions are preserved. The default Owl name is Tommy. The chat input, bottom alignment, and sidebar behavior match https://woo-mi.github.io/owl/lean-out-ui/v5/.

Messages use the [After 3](../animation-optimization/after-3/) motion. Each bubble rises immediately over 360 ms. A single 780 ms glide moves the date and messages up from the composer and continues into scrolling as the conversation fills the screen. Scrolling up pauses automatic following and returning to the bottom resumes it. Reduced-motion preferences skip entrance and scroll animation. The input grows for multiline drafts while its attach, microphone, and send controls stay anchored.

Once the conversation finishes, scrolling up shows a blue chip above the composer. It reads “See more” for one message below the viewport and shows the count for two or more. Selecting it fades the chip and smoothly scrolls to the latest message. Scrolling back up interrupts the glide. With reduced motion enabled, the return is immediate.

The Tommy header opens a centered workspace modal matching the for-dev layout, with Profile selected, left-side tabs, a dimmed chat backdrop, and X/Escape/outside-click dismissal. The sidebar Tommy item returns to chat; New Chat resets the conversation. Goals and settings have independent browser-storage keys for this copy.

All runtime assets are local. Static HTML, CSS, and JavaScript; no build step. Serve this directory over HTTP.

Reply-thread behavior follows the Reply UX Pattern while retaining this prototype’s UI and original content. The quoted question jumps to its parent message; Replies opens the existing revenue thread with independent draft, attachment, and reply state. Thread replies stay local to that thread. Close, Escape, outside clicks, and browser Back return to the main chat’s saved reading position and draft. Direct thread links and browser Forward are supported. New Chat clears thread state.

Thread references replace the curved connector lines. Each original question has Unread and Replies controls; related response groups show a plain “replied to a thread:” link back to that question. Revenue and app-delivery replies have separate state. Unread opens the first unread response and clears only that thread’s unread indicator; Replies keeps unread status. Local sends update the corresponding reply count.

Owl response chunks show one completion timestamp beneath their final bubble or preview card. User bubbles have no timestamps. Quoted thread references use short word-boundary snippets with the full question available on hover; new thread sections use a 32px gap. The NEW separator sits before the delayed revenue update.

The index popover follows the Indexing prototype: live connection status with Manage, two recent conversation topics, and links to the existing revenue analysis chats. The right-side ticks follow the delivered chat timeline: four Owl response chunks and two user turns appear chronologically as their first bubble arrives, followed by local messages. Clicking a tick preserves ongoing playback; the active tick tracks the reading position. Recent topics and artifacts appear only when their content has arrived. Unread and Replies open the focused thread over a frosted snapshot of the main conversation, with a large close control, Escape/outside dismissal, focus containment, and independent drafts. Replies starts at the original question; Unread opens at its NEW boundary. Closing restores the main reading position. Context-specific work progress runs only before the first Owl message containing numbers or links in each response chunk. Morning, revenue, delivery, and drivers chunks each have relevant steps and neutral data, chart, document, app, slide, and checklist icons. The stable row and 1.5-second stage timing follow V5. Local main-chat responses use the full sequence only when their own content contains numbers or links; plain-text responses use typing dots. Duplicate sends are blocked until the answer arrives. Local replies inherit the progress context of their matched report source; unmatched content uses neutral data or linked-detail steps. Background tabs pause the progress clock, and New Chat clears pending work. The sidebar unread badge lists this conversation’s unread threads; opening an entry clears that thread’s unread count.
