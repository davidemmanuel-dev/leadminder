# LeadMinder UI/UX brief: the WhatsApp-led look

Chosen by David on 23 December 2026. Replaces the earlier calm Things 3 look for colours, type and shapes. Layout ideas, screens and polish rules from Step 3 still apply.

Pictures: https://claude.ai/artifact/427eeAGPc5bYCALEx6zzhi#artboard-MixToday and #artboard-MixEmpty

## The idea
Like a WhatsApp chat list that remembers who you owe a reply, made by a Nigerian designer, not a template. WhatsApp Business leads the feel (green header, chat-style rows, round avatars, coloured labels, bottom menu with a soft pill behind the active icon). Bumpa lends the words (plain, direct, friendly). Paystack lends the shapes (round and soft for people, steadier rectangles for money and deals). Yellow Card lends the drawings (real Nigerian people in shops, offices, markets, Ankara-style patterns; only on empty screens, first-time help and celebrations). Inspirations only: our own colours, drawings and names.

## Colours (one theme file; token: light / dark)
header #0F5A40 / #12271F; on-header #FFFDF8 / #ECF1EE; header-sub #DDF0E6 / #C8E6D7; bg #FFFDF8 / #0F1412; surface #FFFFFF / #161C19; soft #F1EEE6 / #1F2622; selected #F3F8F4 / #1A2A22; line #ECE7DC / #26302B; line-2 #C9D3CC / #34403A; ink #1F2421 / #ECF1EE; ink-2 #59605B / #AEB8B2; ink-3 #6A716C / #8E9893; accent #1B794D / #3FBF83; on-accent #FFFDF8 / #0B1A13; accent-50 #DDF0E6 / #1C3A2D; accent-700 #0F5A40 / #7AD9AE; late #B3450F / #F28B5B; gold #F4C56A / #F4C56A.
Label dots (always with words): New lead #C98A0B, Waiting on payment #C2511A, Paid #1B794D.
Avatar tints (background / letters): terracotta #FCE9D9 / #8E3A0C, green #DDF0E6 / #0F5A40, purple #F1E4F8 / #5E2F87, yellow #FFF1CC / #6E4D00.

## Type
Nunito for big and medium text: title 22/900, names 17/800, body 15-16/600, list headings 13/900 capitals with slight letter spacing. System font for small text (12-13). Tabular numbers with slashed zeros.

## Shapes and spacing
Steps of 4. Page edges 16-24. Row padding 10-12 vertical, 16 sides. Avatars 50, fully round. Chips and buttons pill-shaped. + button a rounded square (radius 18). Touch targets 44+. Rows separated by space, not dividers; one line above the bottom menu only. Shadows only under green buttons, tinted green.

## Building blocks
- Top bar: green, LeadMinder left, search and business avatar right, one greeting line like "Good evening, Tolu. 2 people have been waiting on you since last week."
- Filter chips: All, Late, Today, Coming up, with counts. Chosen chip accent-50 with accent-700 text.
- Client row: avatar, bold name, when on the right ("2 days late" in late colour, "10:00 am" green, "Saturday" grey), what to do on line 2, label dot + label on line 3.
- Tap a row: opens in place with WhatsApp (filled green), Call, Done. Done slides the row away with "Chidi marked done. Undo".
- Group headings LATE, TODAY, COMING UP in their colours.
- Bottom menu: Today, Clients, Deals, More.
- Sheets slide up, paper-white, top corners 20, small handle. Toasts dark and rounded, above the menu, with Undo.

## Drawings
Flat shapes, warm skin tones, Nigerian settings, Ankara patterns in green, gold, terracotta. Only on empty screens, first-time help, "All done for today" and import success. Leave a marked placeholder slot for now.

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
- Similarity: the same kind of thing always looks the same (all labels are pills, all main actions are green pills).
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
- 60-30-10: cream background 60%, green and ink 30%, one accent 10%, used only on the main action of each screen.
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

Moving a deal always offers Undo. Winning one is a special moment, with the shopkeeper. On computers from 1024px wide, the list stays on the left and the open client or deal is on the right.
