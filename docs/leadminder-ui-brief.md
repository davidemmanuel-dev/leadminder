# LeadMinder UI/UX brief: the WhatsApp-led look

Chosen by David on 23 December 2026. Replaces the earlier calm Things 3 look for colours, type and shapes. Layout ideas, screens and polish rules from Step 3 still apply.

Pictures: https://claude.ai/artifact/427eeAGPc5bYCALEx6zzhi#artboard-MixToday and #artboard-MixEmpty

## The idea
Like a WhatsApp chat list that remembers who you owe a reply, made by a Nigerian designer, not a template. WhatsApp Business leads the feel (a strong header bar, chat-style rows, round avatars, coloured labels, bottom menu with a soft pill behind the active icon). Bumpa lends the words (plain, direct, friendly). Paystack lends the shapes (round and soft for people, steadier rectangles for money and deals). Yellow Card lends the drawings (real Nigerian people in shops, offices, markets, Ankara-style patterns; only on empty screens, first-time help and celebrations). Inspirations only: our own colours, drawings and names. The colours are black and white: light pages with a black bar and black main buttons; in dark, near-black pages with a black bar and white main buttons.

## Colours (one theme file; token: light / dark)
header #0A0A0A / #000000; on-header #FFFFFF / #F5F5F5; header-sub #A3A3A3 / #A3A3A3; header-current (menu item you are on) #262626 / #FAFAFA, its text #FFFFFF / #0A0A0A; bg #F6F6F4 / #0D0D0D; surface #FFFFFF / #171717; raised #FFFFFF / #1F1F1F; soft #EFEFEF / #262626; line ink at 10%; ink #0A0A0A / #F5F5F5; ink-2 #525252 / #C4C4C4; ink-3 #737373 / #A3A3A3; accent (main action) #171717 / #FAFAFA; on-accent #FFFFFF / #0A0A0A; accent-100 #E5E5E5 / #262626; late #B3450F / #F28B5B; gold #F4C56A / #F4C56A. Clay and gold are the only colours, kept for late, warnings and labels. In code the grey scale keeps the names green-50 to green-900 (app/theme.css).
Label dots (always with words): New lead #C98A0B, Waiting on payment #C2511A, Paid #1B794D.
Avatar tints (background / letters): terracotta #FCE9D9 / #8E3A0C, grey #E5E5E5 / #262626, purple #F1E4F8 / #5E2F87, yellow #FFF1CC / #6E4D00.

## Type
Nunito for big and medium text: title 22/900, names 17/800, body 15-16/600, list headings 13/900 capitals with slight letter spacing. System font for small text (12-13). Tabular numbers with slashed zeros.

## Shapes and spacing
Steps of 4. Page edges 16-24. Row padding 10-12 vertical, 16 sides. Avatars 50, fully round. Chips and buttons pill-shaped. + button a rounded square (radius 18). Touch targets 44+. Rows separated by space, not dividers; one line above the bottom menu only. Shadows only under main buttons, soft and neutral.

## Building blocks
- Top bar on phones and tablets: black, LeadMinder left, search and business avatar right, one greeting line like "Good evening, Tolu. 2 people have been waiting on you since last week."
- Side bar on computers (1024px and wider): black, fixed on the left, with LeadMinder, the menu with icons (labels from 1280px), search, and the business at the bottom. The page you are on gets a pill (dark grey in light, white in dark). The greeting sits on the page under it.
- Filter chips: All, Late, Today, Coming up, with counts. Chosen chip accent-50 with accent-700 text.
- Client row: avatar, bold name, when on the right ("2 days late" in late colour, "10:00 am" in ink, "Saturday" grey), what to do on line 2, label dot + label on line 3.
- Tap a row: opens in place with WhatsApp (filled black, white in dark), Call, Done. Done slides the row away with "Chidi marked done. Undo".
- Group headings LATE, TODAY, COMING UP in their colours.
- Bottom menu: Today, Clients, Deals, More.
- Sheets slide up, paper-white, top corners 20, small handle. Toasts dark and rounded, above the menu, with Undo.

## Moment art
Small animated scenes in LeadMinder's own black and white, never cartoons of people (David, 28 Dec): a little client list filling in, a reminder bell, a WhatsApp bubble typing, a "Won" stamp with confetti, rows ticked off with a sun rising. Only on empty screens, first-time help, a won deal, "All done for today" and import success (`MomentArt`, `components/follow-ups/moment-art.tsx`). Tapping or pointing at one plays it again; with reduced motion it stays still. Decorative: the heading says it all.

## Words
Friendly business owner, short sentences, no jargon. Say who and why ("Chidi is waiting for your quote since Monday"). Urgency in words, not only colour. Buttons say what happens ("Add a client", "Pick from my phone contacts", "Open WhatsApp").

## Polish rules (keep)
Animate only transform and opacity; button text never wraps; eased gradients; slashed zeros; fade sheet and backdrop together; never remove the focus ring; nothing scrolls sideways; svh for full-height screens; tinted shadows; respect reduced motion. Every screen has empty, loading, error and offline states, light and dark.

## Avoid (generic look)
Grey cards with grey shadows, same corner size everywhere, purple or blue gradients, glassy blur, emoji headings, stock icons everywhere, words like "Dashboard" or "Leads pipeline", mixing all inspirations equally.

## Who it's for
Small Nigerian businesses, real estate agents first. On phones, busy, not technical. One main action per screen, very interactive, Undo after actions.

## How to work
One screen at a time: foundation, Today, Clients and client page, Deals and More, templates, import and morning summary, final check. Per screen: build with impeccable, run vectorlab-ux-skills:anti-slop, preview at localhost:3100 at phone and computer sizes in light and dark with screenshots, run ui-design-review:review, run design:accessibility-review, then stop for my OK. If a skill isn't installed, say so and carry on.

## Rules
Keep all Step 3 features and tests passing. One theme file for colours. Ask before any database change, new account or cost. No Claude author or co-author lines, branch names or PR notes.

## UX laws and motion
Layout and choices
- Proximity and common region: group a client's name, label and next step in one row or card.
- Similarity: the same kind of thing always looks the same (all labels are pills, all main actions are black pills (white in dark)).
- Hick's law and progressive disclosure: one main action per screen; extra options go in a sheet or "More".
- Miller's law: chunk long lists (Late / Today / Coming up) and long numbers (080 1234 5678).
- Serial position: most important item first, second most important last.
- Von Restorff: only one thing on a screen stands out (the main button or a Late label).
- Recognition over recall: show ready-made messages and recent clients instead of asking people to type.
- Default effect: sensible defaults (morning email at 7:00, WhatsApp first).
- Jakob's law: work like WhatsApp and other apps agents already use.
- Tesler's law: the app handles the hard parts (matching import columns, filling names into messages).
- Postel's law: accept messy input (phone numbers with spaces, +234 or 0), save it clean.
- Goal gradient and Zeigarnik: show progress ("3 of 8 done today").
- Peak-end rule: finishing the day feels good (a small celebration when Today is cleared).
- Fitts's law and bigger hit areas: tap targets at least 44px, tap zone bigger than the visible button where space allows.
- Cognitive load, Occam's razor, Pareto: cut anything most agents won't use often.

Speed and motion
- Doherty threshold: respond within 400ms; show a skeleton or spinner if longer.
- Snappy timing: most animations under 300ms; animate only transform and opacity.
- Slow in, slow out: always ease, never one flat speed.
- Anticipation and follow-through: a tiny pull back before a row slides away on Done, then it settles.
- Squash and stretch, exaggerated feedback: subtle only (a button squishes slightly when tapped). Calm, not bouncy.
- Arcs: sheets and the + button move on curves where natural.
- Staging: one thing moves at a time.
- Secondary action: a check mark pops as the row slides away.
- Frequency of use: the more often something is used, the less it animates.
- Respect reduced motion.

## Colour and craft rules
- 60-30-10: off-white background 60%, black and ink 30%, one accent 10%, used only on the main action of each screen.
- Shades: each colour has a 50 to 900 scale. 900 pressed buttons and dark text, 700 buttons, 500 icons, 300 borders, 100 backgrounds, 50 cards.
- Define colours in OKLCH; mix gradients in OKLCH so they don't go grey in the middle.
- Nested corners: inner radius = outer radius minus the padding between them.
- Borders use alpha (for example ink at 10%), not solid hex.
- Dark mode: show depth with lighter surfaces, not shadows.
- Icons match the weight of the text next to them.
- When an icon swaps, add a short blur and fade.
- Scrolling rows of chips fade at the edges with a mask.
- Full-height screens use svh or dvh, never 100vh.

## Added for the whole app (December 2026)

Four more laws, used together with the ones above:

- **Aesthetic-usability:** things that look cared for feel easier. This includes what only shows after a tap: drop-downs, calendars, folded parts and sheets.
- **Uniform connectedness:** what belongs together shares one card or one line, like the rows of a saved contact.
- **Simplest shape wins (Prägnanz):** one clear shape per job. People are round, deals are cards, the + is a rounded square.
- **Choice overload:** about five usual choices at most, then "Other" or a search.

Which part to use for a choice:

- **Up to about five choices:** buttons you tap once (`ChoiceField`, `chip`), never a drop-down.
- **More, all short:** the drop-down (`SelectField`, `select.field`). It is the browser's own, dressed, so keyboards and screen readers keep working. Older browsers show their normal menu.
- **A choice that needs explaining, or a person:** a sheet of large rows (`SheetRow`, `ClientPicker`), with a search box when the list is long.
- **A date:** the usual days as buttons, then the phone's own calendar (`DateField`).
- **Rarely needed:** `Fold`, with an arrow that turns. Deleting lives under "More options".

Moving a deal always offers Undo. Winning one is a special moment, with its own animated scene. On computers from 1024px wide, the list stays on the left and the open client or deal is on the right.
