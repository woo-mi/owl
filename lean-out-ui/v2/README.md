# Lean-out UI · v2

Prototype URL: https://woo-mi.github.io/owl/lean-out-ui/v2/

Independent copy of Lean-out UI v1, created December 7, 2026. It starts with one Owl welcome message: “Hi, I'm your Owl. Ask me to look something up, draft something, or keep an eye on something for you.” The greeting uses v1's typing dots, bubble entrance, Pause/Resume/Replay controls, and timestamp styling. A centered date label appears above the greeting in v1's format, such as ‘Mon, Dec 7, 2026’. Both the date and timestamp use the visitor's local date and time when the page opens. The original sample conversation and its unread threads are removed. The layout, composer, workspace, and customization remain available.

Use the bottom-right version selector to return to v1 at https://woo-mi.github.io/owl/lean-out-ui/.

The chat input starts empty. After the welcome animation finishes and a short reading pause, it shows this draft: “Search my Notion for the Owls design doc and read its first section, check my latest open Github PR, and search the web for how other assistants show progress. Then one short line.” The draft sends automatically after 1.2 seconds. Editing the draft or starting a new conversation cancels the pending automatic action. Replay or reloading restarts the entire sequence.

After Send, the user bubble appears without an interim Owl typing bubble. The Owl header cycles through Working → Searching examples → Reviewing Notion → Searching official ... → Gathering Github ..., spending 1.5 seconds on each step. It then shows the scripted response: “Owls' opening promises end-to-end ownership; your latest open PR saves oversized MCP results; other assistants show live research steps as they work.” The status returns to Active now. After a reading pause, the composer shows and automatically sends “Thanks. Anything left to do on that pull request?” The header cycles through Working → Checking pull request → Checking CI results → Reviewing approvals, spending 1.5 seconds on each step. Owl then responds “it's checks are green; it is waiting on review.” and returns to Active now. New cancels an in-progress sequence; Send is unavailable while working. The top-right control retains v1's exact appearance and Pause/Resume/Replay states. Pause freezes the current delay and message animations across the whole conversation; Resume continues from that point, and Replay clears generated turns and restarts from the greeting. These progress labels are a local simulation, with no Notion, GitHub, or web requests.

When text wraps, the composer expands upward with 18px corners and a fixed bottom edge. Text stays between the attachment button on the left and the microphone/send controls on the right, with no separate bottom control row. Height and shape transition over 320ms; reduced motion skips the transition. Sending smoothly collapses it.

This directory owns its prototype files and assets. `welcome-conversation.js` initializes the greeting from `index.html`. The selector loads from `../lean-out-versions.js` and `../lean-out-versions.css`; shared workspace code and styles load from `../../animation-optimization/` and `../../reply-ux-pattern/`.

Static HTML/CSS/JavaScript; no build step. Serve the repository over HTTP. This interaction prototype uses sample content without live AI, accounts, analytics, file upload, or microphone services.
