# Design guide

Read this before changing what the extension shows. Values such as colors and sizes live in [app.css](./src/app.css) and the Tailwind theme, not here.

## Character

The extension has two surfaces. The **popup** is for one action, starting a sync, and its status. The **options page** is for setup and for checking a sync step by step before it changes any bookmarks. Put anything that needs reading or comparing on the options page.

Both surfaces have a light mode only. Do not add `dark:` styles to a single screen.

## Color

Use Tailwind's palette and the coral `primary` scale from `app.css`.

| Role                                          | Use                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| Options page background                       | `slate-50`                                                               |
| Card, and the popup background                | `white`, with a `gray-200` border on a card                              |
| Panel inside a card                           | `gray-50`                                                                |
| Main action, current tab, and links           | `primary`, through the Flowbite default                                  |
| Starting a sync                               | `blue`, in the popup and in the **Apply** step                           |
| Information or a form to fill in              | `blue-50` panel with a `blue-200` border                                 |
| Setup guide                                   | `green-50` panel with a `green-200` border                               |
| Caution about losing bookmarks                | `amber`                                                                  |
| A choice that can remove bookmarks            | `red-50` panel with a `red-200` border                                   |
| Result of a comparison                        | `green` to add, `red` to remove, `orange` to update, `gray` for the rest |
| Secondary text, and hints or waiting messages | `gray-600`, and `gray-500`                                               |

Text on a tinted panel uses the same color: `900` for the title, and `700` or `800` for the body.

## Type, spacing, and shape

- Use `text-xl font-bold` for a card title, `font-semibold` for a step title, `text-sm font-semibold` for a panel title, `text-sm` for descriptions, and `text-xs` for hints.
- Use `p-6` in a card and `p-4` in a panel, with `space-y-6` between them.
- Use `rounded-lg` for cards, panels, and buttons, and `rounded-md` for a box inside a panel.
- Take icons from `flowbite-svelte-icons`. Use outline icons for navigation and solid ones for results.

## Components

Use [Flowbite Svelte](https://flowbite-svelte.com/) for controls. Reuse these before adding a component.

| Need                       | Use                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| Result of an action        | `putMessage` in [messages.ts](./src/lib/messages.ts), shown as a toast on the options page |
| Client secret or token     | [SecretInput](./src/components/SecretInput.svelte)                                         |
| Bookmark folders and links | [Tree](./src/components/Tree.svelte)                                                       |
| Location of one bookmark   | [PathBreadcrumb](./src/components/PathBreadcrumb.svelte)                                   |
| Counts of planned changes  | [SyncDiffSummary](./src/options/components/SyncDiffSummary.svelte)                         |

## Shared states

- **Waiting for data.** Show a dashed box with one italic line that says what to do next.
- **Not ready yet.** Disable the button and say nearby which step comes first.
- **Working.** Disable the button and show a spinner in it. The popup turns its icon instead.
- **Done or failed.** Show a toast on the options page. It stays until the user closes it. The popup writes one line under the button, in red for a failure.
- **Risk to bookmarks.** Put the warning next to the choice or button that causes it.

## Known differences

These are not rules. Leave them alone unless the task is about them, and do not add another variant.

- Sync steps 1 to 3 use a card with `p-4`, no shadow, and a smaller title. The other cards use `p-6` and a shadow.
- Panels in **Sync Settings** have no border. Panels elsewhere do.
- Card titles are `h5` on the **Bookmarks** tab and `h4` on the other tabs, at the same size.
- Links are `primary` on the **Try It** and **About** tabs, and `blue` in the popup and the bookmark trees. On the **Integration** tab they keep the color of the text around them and are underlined.
- Panel titles on the **Try It**, **Integration**, and **About** tabs start with an emoji. Those on the **Bookmarks** tab do not.
- The tabs are passed `style="underline"`, which Flowbite Svelte does not read. It expects `tabStyle`, so they appear as filled tabs.
- The option is **Force Sync** on the options page and **Force sync** in the popup.
- **Fetch** shows a spinner. **Refresh**, **Send**, and **Authorize** do not.
- A failed **Fetch**, **Refresh**, or **Send** shows no message.
- The status line in the **Apply** step stays gray on a failure. In the popup it turns red.
- The button that reveals a secret has no accessible name and no visible focus.
- White text on a `primary-700` button has a contrast of about 3.7:1, and `primary-600` links on white about 3.5:1. Both are below the 4.5:1 that text of this size needs.

## Mockups

**Design tool: Penpot.** Show and discuss mockups there. Comments on the mockup are the feedback.

- A new page, tab, or dialog, or a change of layout, gets a mockup before code. Anything smaller goes straight to code, with the screen before and after.
- The file `Raindrop Sync for Chrome UI` holds the current screens, drawn from the code, in the light theme only. It is shared as a library, and each screen in it is a component. Change it only when a screen ships. Its tokens carry the theme's names, such as `primary.700`.
- Each piece of work gets its own file in the same project, named after its issue, such as `#210 Two-way sync`, or after the change when there is no issue. Connect it to `Raindrop Sync for Chrome UI`, take its tokens from there, place the closest screen, and detach that copy before editing. The parts inside stay linked. Stacked pull requests for one feature share a file. Use pages for alternatives within that work.
- When two files change the same screen, the one that ships first updates `Raindrop Sync for Chrome UI`. Redraw the other from it before continuing.
- The code is the source of truth. Never change code to match an outdated drawing. The [page snapshots](./e2e/) that the end-to-end tests compare show how the main screens are really built.
- Each screen names the commit it was drawn from. Before copying a screen, list what has changed since its commit:

  ```sh
  git log --oneline <commit>..HEAD -- src/app.css src/components src/options src/popup package-lock.json
  ```

  `package-lock.json` is included because a Flowbite or Tailwind update can change how a screen looks. Redraw only the screen you are about to use. After a mockup ships, replace the current screen in `Raindrop Sync for Chrome UI` with the built one. In both cases, write the new commit beside that screen and leave the others as they are.
