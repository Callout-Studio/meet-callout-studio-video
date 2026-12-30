# Look and motion measured from the first reference film

Measured from its stills (one a second), used as grammar only. The contact sheets the cell numbers point to are not kept here. Where [DIRECTION.md](../DIRECTION.md) says something else, DIRECTION.md wins.

## layout
- Method and margin of error: the contact sheets are 480x270 px per cell, 6x5 cells per sheet. I measured in cells and converted to 1920x1080 (x4), so sizes are good to about 4-8 px at 1080p. Cells are cited as sheet.row.column, starting from 0.
- The film uses three scales only. WIDE: whole app window, 73% of frame width x 83% of height (x 13-87%, y 8-91%) in 1.3.0; body text there is about 1.5% of frame height, texture and not meant to be read. MEDIUM: one component, 50-55% wide. CLOSE: one control or a few words fill the frame and the window bleeds off 2-3 edges (2.0.2, 2.1.1, 3.1.2). Most reading happens in MEDIUM and CLOSE.
- MEDIUM component: the prompt box is 53% wide (x 24-76%). It starts at y 38% and grows from about 15% to 35% of frame height as the file and text land (1.1.0 to 1.1.5). Its greeting sits at y 28-34%. The group is centred horizontally and its top edge is in the upper 30%.
- CLOSE card: the comment card is 54% wide and runs from y 5% to past the bottom edge (2.1.1). The compose card is 52% wide, y 7-56% (2.0.5). Popover menu: 23.5% wide x 60% high, y 6-66% (1.4.1). Large windows therefore start at 5-10% from the top, never at 28%.
- Large single object: the slide is 88% wide and about 88% high (1.3.3). Even here a 5-6% strip of background stays visible with a soft shadow.
- Text sizes as share of frame height, with the 1080p font size: hero sentence about 12% (130 px, line pitch 16.5% = about 178 px, 1.0.0); document title in close-up about 10% (108 px, 3.1.2); button label in the hero button about 10.7% (115 px, 3.3.4); closing line about 8% (88 px, 3.4.3); greeting about 7% (74 px, 1.1.0); text in a close-up card about 4.4% (46-48 px, 2.1.1, 1.2.1); text in a medium component about 2.8% (30 px, 1.1.0).
- Working rule for my 1080p frames: any word the viewer must read is at least 30 px, and at least 44 px in a push-in. Obsidian UI text is 13-16 px, so readable windows need about 1.9-2.3x scale and push-ins 3-4x.
- Hero text is left-aligned inside a centred block: x 21-78%, y 20-76% (1.0.0). The closing line is centred and one line high: y 47-53% (3.4.3).
- Focal point: horizontally between 25% and 60%, vertically between 35% and 55%. In chat and document shots it sits on the left third with an empty right half (2.4.4, 3.0.1), and the empty side is where the next thing arrives.
- Air: on type and component frames only 1.5-5% of pixels differ from the background (1.0.0 5.2%, 1.0.4 1.9%, 3.3.4 1.2%). Outside margin is at least 20% left and right for type and 13% for a full window.
- Elements at once: one hero object, one active detail and one cursor. The busiest text frame has three chips and one sentence (1.0.2). Everything else in the frame is dimmed, cropped or blurred.
- Inline chips in the hero sentence: chip about 19% wide x 15.5% high for a short word, so slightly taller than the text line. Icon tile is about 9% of frame height, corner radius about 3% (30 px) (1.0.2).
- Hero button: about 37% wide x 23% high, optically centred (3.3.4).

## grammar
- Limit of the evidence: these are 1-fps stills, so direction and before/after states are visible, but easing curves, exact durations and exact cut frames are not. Those are inferred where noted.
- Words become objects: the plain sentence (1.0.0, 1.0.1) reopens its gaps and Docs, Slides and Design turn into white chips with tinted icon tiles (1.0.2, 1.0.3). The icons draw themselves in: the Design palette glyph is only partly drawn in 1.0.2 and finished in 1.0.3.
- Interface assembles from parts: placeholder text fades in letter by letter, 'Output' is still pale and the menu opens as a narrow column of icon + name (1.0.4), then widens and gains Beta tags and helper text (1.0.5). A container arrives before its details.
- Hover travels: the grey highlight slides from row to row with the pointer (1.0.5 to 1.1.0). Same in the question list (3.0.1 to 3.0.2).
- Typing drives the layout: the box grows, text wraps, the send button lights when there is text (1.1.3 to 1.2.0, 2.3.5 grey button to 2.4.0 red button).
- Fresh text has a state of its own: new letters are the writer's colour, then turn black (3.1.3 to 3.1.5, 3.4.1, 3.4.2). Fast text enters as horizontally smeared words that sharpen from left to right (3.2.0). Status text carries a soft light band moving through it (1.2.2, 1.2.3).
- Several writers at once: Claude and You carets with name flags type in the same line at the same time (3.4.1, 3.4.2); Zak and Jenn edit the document in parallel (3.3.1).
- Push-in on the action: wide window (1.3.2) to slide (1.3.3) to toolbar and menu cropped by the frame (1.4.1). Also full slide (2.0.4) to the comment card (2.0.5), and window to the corner with two buttons (2.0.2).
- Pull-back as reveal of result: colour is chosen in close-up (1.4.3), then the whole slide is seen in cyan (1.4.4, 1.4.5). Detail edit (2.4.0) is followed by all sizes updated (2.4.1, 2.4.2).
- One change spreads to many: a single edit is repeated across four formats in 2.4.1 to 2.4.3.
- Camera follows the writing: the frame scrolls up with the thread so the active line stays in the same zone (2.1.1 to 2.1.5, 3.1.0, 3.1.1, 3.2.0 to 3.2.3).
- Lateral pan along a row of objects with neighbours cropped at both edges, which promises more (2.2.5 to 2.3.0, 2.4.2 to 2.4.3).
- Cut on the same object or shape at another scale: small text selected on the slide (2.3.3) becomes the giant orange line with the same blue handles (2.3.5). Send in the prompt box (1.2.0) becomes the bubble on pure white (1.2.1).
- Mid-motion cut with smear: horizontal motion blur of whole coloured cards (3.4.0), with the first card already entering at the right edge during the previous shot (3.3.5). The next image is visible before the cut.
- Data and lists grow in sequence: chart bars grow from the axis top to bottom at different stages, with a coloured leading edge and counting labels (3.2.1). Slide thumbnails drop in one after another, the last still pale and low (1.3.0).
- Focus by removal: on file drag the interface blurs and fades to about 10% and only the target line, the file and the cursor stay sharp (1.1.2).
- Payoff moment: one button on an empty ground, pressed, coral glow plus a few thin outlined confetti shapes (3.3.4, 3.3.5). It happens once in the whole film.
- Ending: the closing line typed, resting, selected with handles, then leaving word by word to the left while the cursor remains (3.4.1 to 3.4.5).

## details
- Background is warm off-white #FAF9F5 for type and window shots, pure white for document shots and pale grey #EFEFED inside the app canvas. For my film keep the project ground #F8F7FC and place pure white windows on it, so windows separate by tone and need little shadow.
- Arrow cursor: pale off-white fill, near-black outline about 5-6 px at 1080p, rounded joins, very slight shadow. Height is about 6% of the frame in medium shots (65-70 px, 1.1.0), about 9% in clean type shots (100 px, 3.4.3), about 12% beside the hero button (130 px, 3.3.4) and up to 18% in extreme close-up (200 px, 2.3.5). It scales with the camera.
- Hand cursor: chunky cartoon hand with the same outline, 17-21% of frame height in close-up (180-230 px; 1.4.3, 2.0.2). It appears only over clickable things and otherwise turns back to the arrow.
- The arrow tilts while travelling (1.3.2, 1.3.5, 2.0.1, 3.0.3 show different angles). Tilt it up to about 15 degrees toward travel and settle upright before the click.
- Shadow under windows: wide and very faint, roughly 6-10% black at the bottom edge fading over about 60 px at 1080p, offset downward (measured under 1.3.0). Small cards use a tighter one. No hard shadows and no visible side shadow.
- Borders: 1 px light grey hairlines on buttons and toolbars (2.0.2), usually no border on floating cards. Radius rises with scale: about 16-20 px on windows, 28-32 px on cards in close-up, fully round on toolbars.
- Colour restraint: black text, two greys and one accent (coral) for send, mark and glow. Tints appear only on 45 px icon tiles. My equivalent: ink #1F1B2E, muted #8A83A0, accent #7852EE; every other colour belongs to a callout and so means something.
- Highlights are pale: hover row about 5% grey, mention chip light blue, text highlight soft yellow (3.2.3).
- Typography: a serif for the voice and a clean sans for interface, tight tracking on large text. I use Inter for both; get the contrast from weight and size, 700 with about -2.5% tracking for hero lines, 400-500 for UI.
- Caret: thin, about 3-4 px at 1080p, as high as the ascenders, in the writer's colour with a small flag above it (3.1.2, 3.4.1). For mine: solid while typing, starts blinking about 400 ms after the last key, about 530 ms on and 530 ms off, offset per note so they never blink together.
- Selection frame: 2 px coloured line with four white square handles, coloured outline, grabbed by the cursor at a corner (1.3.3, 2.3.3, 3.4.4).
- Confetti: about 25 small shapes, outlined and not filled, in three muted colours, spread to the frame edges (3.3.5).
- Partly loaded items are shown on purpose: a card at 30% opacity (2.2.2), a last thumbnail still grey (1.3.0), a last bar label half visible (3.2.1). A still taken at any moment should contain one such unfinished item.
- Real content: names, dates and sentences that make sense together through the whole film (Varde 2.0). Mine should reuse the same notes: Monday, Send the deck by Friday, Project note, Launch plan.
