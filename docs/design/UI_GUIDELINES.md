# UI guidelines

Rules for the web app (and later Android). The web app is built only from **Mantine** components themed by one theme file, so screens added by different people and agents look the same (ADR-0013). The static prototype in `prototype/` and the screenshots in `ui-screenshots/` show layout and content; this file replaces their visual style, which had several generic AI-generated patterns. Agents building screens follow this file (see `docs/guides/AGENT_RULES.md` section 11).

## 1. What changed from the prototype

| Prototype | Now | Why |
|---|---|---|
| Indigo / purple primary (`#515db2`), earlier teal, mixed | White and neutral grays, plum only for what can be pressed or is chosen | One deliberate accent; everything else stays out of the way |
| Sparkle icon and "RECOMMENDED · SHORTEST WAIT" in caps | No badge: the recommended person is number 1 of the ranking, next to the wait that put them there (UC-18) | The place and the number already say it |
| "~5 min" | The largest text of its row, and again inside every free time: "5 min wait" | The wait is what the product is about, so it is read first and where the choice is made |
| "Lower workload", "Available to select" filler | Removed; workload shown as "6 of 14 booked" | Every line must carry a fact |
| Uppercase letter-spaced labels everywhere | Sentence case everywhere | Easier to read, less noise |
| Everything about a booking on one page, or "Confirm Appointment →" at the end | One question per step: service, day, staff, time, confirm | Each choice narrows the next one, and the last step repeats all of them before "Confirm appointment" |
| Fake phone status bar (9:41, Wi-Fi) | Removed | The web app is not a phone mock-up |
| Metric strip with sample percentages, one card per number | One `Spotlight` for the number the screen is about, the rest as plain rows | No decorative statistics, no rows of identical cards |
| Four font families, text down to 8 px | One family, minimum 12 px, `tabular-nums` for times | Readability (SRS U1–U3) |
| `layout-1` … `layout-41` one-off classes | Mantine components + one theme | Consistency, no magic values |

## 2. UI library and tokens

- Use **Mantine** (`@mantine/core`, `@mantine/dates`, `@mantine/form`, `@mantine/notifications`) and **Tabler icons** (`@tabler/icons-react`). No other UI or CSS framework (no MUI, Chakra, Ant, Tailwind, shadcn, styled-components).
- All visual values live in `web/src/app/theme.ts` (Mantine theme). Components use theme props (`c="dimmed"`, `gap="md"`, `variant="light"`), never raw colours, pixel sizes or inline `style`.
- No `.css` files inside `web/src/features/`; ESLint blocks them. If Mantine cannot express something, add it to the theme or to a shared component in `web/src/components/`.

Token values (as set in `theme.ts`):

| Token | Value | Use |
|---|---|---|
| `ink` | `#1d1f1d` | text |
| `dimmed` | `#565855` | secondary text |
| `line` (`--app-line`) | `#d5d7d3` | hairlines, borders of rows and panels |
| `lineStrong` (`--app-line-strong`) | `#8d908b` | borders of inputs and secondary buttons, the outline of a ticket |
| `wait` (`--app-wait`) | `#eeefed` | the strip an estimated wait stands on |
| `surface` | `#ffffff` | the page and everything on it |
| `primaryColor: accent` | `#63234b` (shade 7) | primary actions, selection, links |
| `accent.0` | `#faf2f6` | selected and hovered backgrounds |
| `green`, `yellow`, `orange` | shade 7 as text, 0 and 1 as background | statuses and services in the team schedule only, never a waiting time or a rating |
| `red` | `#83131b` (shade 7) | no-show, cancel, errors |
| `radius` | inputs `sm` (8px), rows and panels `md` (12px), dialogs and the `Spotlight` `lg` (16px), buttons and chips `xl` (pill) | buttons are the only round shapes, so they stand out from what is only read |
| `spacing` | Mantine `xs`–`xl` | spacing scale |
| `fontFamily` | `"IBM Plex Sans", system-ui, sans-serif` | everything |
| `fontSizes` | `xs 12, sm 14, md 16, lg 19, xl 26`, page title 32 | type scale; nothing below 12px |

**Light and dark.** `palette.ts` holds one ramp per colour and scheme. A step number is a role, not a lightness (0-2 backgrounds, 4-5 marks, 7-9 text), so a screen written with `c="green.7"` or `bg="yellow.0"` works in both schemes. Never pick a colour for one scheme only. Text needs a contrast of at least 4.5:1 in both. `ColorSchemeSwitch` in the header changes the scheme: the thumb slides across while the sun turns into a moon, and the new scheme opens as a circle from the switch and closes back into it (`revealColorScheme`). The switch is left out of the picture the browser takes for the circle, otherwise the thumb would jump. With `prefers-reduced-motion` and in browsers without view transitions the scheme changes at once.

## 3. Components

- **Button:** primary (accent fill) for the one main action of a screen, secondary (outline) for the rest, danger text for destructive actions. Labels are verbs in sentence case: "Book", "Check in", "Mark no-show".
- **Interaction feedback** (set once in `theme.module.css`, never per screen): every surface is flat, without a lower edge, shadow or glow. Hover changes the line or the tone in 140 ms and only on devices with a pointer. A press answers within 60 ms, slightly smaller and darker, and lets go in 200 ms without overshoot. Keyboard focus shows a 2px accent outline. A button keeps its width while it is loading. On touch screens buttons and icon buttons are 44px high. `prefers-reduced-motion` turns the movement off.
- **Navigation and tabs:** plain text with a 2px accent line under the present one. The line glides, nothing else moves.
- **Clickable surfaces that are not buttons:** `UnstyledButton` with `variant="row"` (list row), `"block"` (calendar block), `"tab"` (navigation), `"choice"` (one of a few large options) or `"slot"` (free time), so they get the same feedback.
- **Status chip:** short label in sentence case, colour by meaning only: checked in (warm), in service (solid accent), completed (muted), cancelled / no-show (danger). "Booked" is the normal state and is not repeated on every row of a list.
- **Waiting time** (`WaitFigure`): the largest text of the row or block it belongs to, on the gray strip that closes the row. Every strip in a list has the same colour and the same width, so only the numbers differ.
- **Steps** (`StepBar`, `StepStage`): one question on the page at a time. One bar above it shows the five steps with the choices made so far (only the step names on phones) and an accent line under the present one. Choosing an option goes on to the next step; "Back" and every step already taken stay open, and changing a choice clears only what depends on it.
- **Staff ranking** (`StaffRanking`): one row per staff member, top to bottom, shortest estimated wait first, at every screen width. Each row has its place, name, title, working hours of that day split at the break ("09:00–12:00 13:00–16:00"), rating, workload as "x of y booked" and the wait with the time it applies to. All rows look the same; the place number and the order rank them.
- **Slot grid:** one outlined button per free time with its own wait below the time ("6 min wait", "no wait"), all in one colour, under "Morning" and "Afternoon". Times in 24-hour format with tabular numbers; unavailable slots are not shown instead of struck through.
- **Appointment** (`Ticket`): an open appointment is an outlined ticket: day, time, service and staff member, with the estimated wait on the stub. Confirming a booking tears the stub off along the perforation, only once the server has saved it. The place is shown once beside the tickets (`PlanWindow`). Past appointments are plain rows.
- **Day of a staff member** (`DayTimeline`): appointments on one thin line through the day, free time between them named, the present time marked in the accent. The chosen appointment has an accent frame and is repeated in the `Spotlight` with its next step.
- **Confirmation** (`ConfirmDialog`): every action that changes a status asks first. The question names the person or thing, shows the status before and after, and adds one sentence only when something else follows from it. The buttons repeat the action ("Mark no-show", "Keep booked"), never "Yes" and "No". Red and a focused "keep" button for destructive actions.
- **Calendar** (`MonthCarousel`): one month in focus with the neighbouring months faded at the edges. It slides with the finger, the mouse or the arrow buttons, and with the arrow keys day by day. Months outside the booking window cannot be reached.
- **Figures:** the number a screen is about goes in the `Spotlight`, at most one per screen. Other figures are `Rows`: label, at most one short detail, number at the end. `LeadingFigure` puts the number a row is about at its start.
- **Comparing two durations** (`DurationComparison`): the decision as a headline, then the longest wait now and after the change as two bars, gray and accent. No axis, no per-person chart: the owner needs the outcome, not how the wait builds up.
- **Empty and error states:** one sentence saying what happened and what to do next ("No free slots on this day. Try another date.").

## 4. Copy

- Write for the user's task, in plain English, sentence case.
- Do not explain the screen. No subtitle that repeats the title, no sentence about how a number was calculated, no instruction next to a control that already says what it does.
- Join facts with a comma or put them on two lines, not with a middle dot.
- No "~", no exclamation marks, no emoji, no marketing words ("seamless", "smart", "effortless").
- Errors say what went wrong and how to fix it, without apologising.
- Times as `10:00`, dates as `Tue 27 Oct`, durations as `30 min`.

## 5. Layout and spacing

Every screen is built from the same shared layout components in `web/src/components/layout/`, so spacing is identical across screens. Feature code does not set margins or paddings.

| Component | What it does | Spacing |
|---|---|---|
| `AppFrame` | white page; header with organization name, navigation per role, colour scheme switch and account menu, closed by a hairline on which an accent line glides to the present page; bar with the same line at the bottom on phones | content max 1160px |
| `AuthFrame` (`features/auth/`) | signed-out pages: organization, address, what the product does and the services on a light gray half, the form on the other | half and half on desktop, one above the other on phones |
| `Page` | title, optional subtitle and actions, then content; `isNarrow` for a screen that asks one question | max width 1160px, narrow 880px; title block to content 40px, between sections 48px (24px and 36px on phones) |
| `Section` | a titled group inside a page | title → content `sm` |
| `Panel` | an outlined, light gray surface for a standalone group | radius `md` |
| `Rows` | entries of one list straight on the page, parted by a hairline | 20px above and below, 12px when compact |
| `Spotlight` | the one thing a screen is about, larger text on an outlined panel, at most one per screen | radius `lg` |

Inside those, use Mantine `Stack` / `Group` / `SimpleGrid` with only these gaps:

| Gap | Use |
|---|---|
| `xs` (8px) | text lines inside one item (name + detail) |
| `sm` (12px) | items in a list, form fields, chips |
| `md` (16px) | cards in a grid, blocks inside a panel |
| `lg` (24px) | columns, page title to content |
| `xl` (32px) | sections of a page |

- Navigation per role: Customer (Book appointment, My appointments), Staff (Daily agenda), Owner and Admin later.
- The page is the only container. Group with space and hairlines; use an outlined surface only where something can be pressed or stands alone, never a card inside a card.
- Every interactive element has a visible focus state and works with the keyboard.
