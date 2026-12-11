# New Onboarding

Public prototype: https://woo-mi.github.io/owl/new-onboarding/?version=connected

The connection screen is copied from [Onbarding connection v2](https://woo-mi.github.io/owl/onbarding-connection/v2/). It includes the single-column current integrations, inline Read/Write controls, permission information, connection settings and disconnection, the Always allow connection option, and the searchable integration catalog. Notion, Google Drive, and Linear start connected; Linear write access starts off. `?version=no` starts with no connections.

The connections version selector also includes **Claude style**, a duplicate of the connected version at `?version=claude-style&step=connections`. It starts with the same layout, integrations, and permissions, with its own version ID for future changes.

The selector also includes **Grok style** at `?version=grok-style&step=connections`. It copies the Connected version's layout, initial integrations, Read/Write controls, and connection dialog, with its own version ID for future changes.

Claude style shows three **Access** columns: **Always confirm** first, **Read**, and **Write**. All three are stored independently per app: any combination, including all on or all off, is supported. The Read column uses disabled switches that preserve each app's current on/off state; Always confirm and Write remain editable. Read and Write have information icons explaining each capability and how confirmation applies when Write is enabled. Each app stays on one row, with a square checkbox for confirmation and switches for Read and Write. Narrow screens scroll the table horizontally. Choices are saved independently for this version and all three can be set when connecting an app; canceling a connection discards those draft choices. Notion and Google Drive initially have only Always confirm selected; Linear initially has only Read selected. Existing single-choice and global preferences are migrated while keeping the previously selected controls checked. This is a prototype preference; the page does not execute writes against connected services.

Continue and Skip for now stay in New Onboarding and advance to the existing Owl customization flow. The existing sidebar, appearance, personality, ready, home, and chat screens remain available. Navigation away from the connection screen closes its dialogs and permission popovers.

Connections and permissions are a local interaction simulation. The copied Manage links retain the source prototype's settings destination. No live service authorization or data access is performed by these controls.

The appearance screen is copied from [Being delightful](https://woo-mi.github.io/owl/being-delightful/?version=connected&step=appearance), including its preview spacing, hidden name row, feature/color choices, and Santa/cowboy hats. The selected appearance continues into the existing personality, ready, home, and chat flow. Its artwork renderer keeps the Owl body steady when trying hats and fits accessories into compact previews.
