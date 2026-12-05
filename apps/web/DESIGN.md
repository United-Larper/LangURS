---
name: LangURS
description: Textbook pages rewritten for how you read, set as the learner's own colour-coded paperback.
colors:
  stock: "#ffffff"
  ink: "#161616"
  ink-soft: "#4a4844"
  rule: "#d9d7d2"
  input-stroke: "#b9b6af"
  muted: "#f1f1ef"
  highlight: "#f2b544"
  band-dyslexia: "#17625d"
  band-dyslexia-ink: "#ffffff"
  band-adhd: "#e0581f"
  band-adhd-ink: "#161616"
  band-esl: "#2b4ba8"
  band-esl-ink: "#ffffff"
  band-custom: "#45474a"
  band-custom-ink: "#ffffff"
  destructive: "#b42318"
  dark-stock: "#131313"
  dark-card: "#1a1a19"
  dark-ink: "#edebe6"
  dark-ink-soft: "#c4c1b9"
  dark-rule: "#34332f"
  tint-paper: "#faf5e8"
  tint-mint: "#eef6f1"
  tint-night: "#141923"
typography:
  display:
    fontFamily: "Cabin, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5vw, 4.25rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Cabin, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Cabin, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  body-min:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  reader-lexend:
    fontFamily: "Lexend, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.9
    letterSpacing: "0.02em"
  label:
    fontFamily: "Cabin, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.14em"
  label-running-head:
    fontFamily: "Cabin, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    letterSpacing: "0.16em"
  wordmark:
    fontFamily: "Cabin, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    letterSpacing: "0.16em"
rounded:
  none: "0px"
  cartouche: "50%"
spacing:
  gutter-mobile: "16px"
  gutter-desktop: "32px"
  panel: "32px"
  panel-mobile: "20px"
  section-y: "80px"
  control-min: "44px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stock}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.band-dyslexia}"
    textColor: "{colors.band-dyslexia-ink}"
  button-outline:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  segment:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "44px"
  segment-checked:
    backgroundColor: "{colors.band-dyslexia}"
    textColor: "{colors.band-dyslexia-ink}"
  toggle-active:
    backgroundColor: "{colors.highlight}"
    textColor: "{colors.ink}"
  field:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "48px"
    padding: "0 12px"
  band:
    backgroundColor: "{colors.band-dyslexia}"
    textColor: "{colors.band-dyslexia-ink}"
  status-chip:
    backgroundColor: "{colors.band-dyslexia}"
    textColor: "{colors.band-dyslexia-ink}"
    typography: "{typography.label}"
    padding: "4px 10px"
  cartouche:
    backgroundColor: "{colors.stock}"
    rounded: "{rounded.cartouche}"
    width: "96px"
    height: "64px"
---

# Design System: LangURS

## Overview

**Creative North Star: "The Learner's Own Paperback"**

Every rewritten page is a self-education paperback whose cover colour is the reader's chosen preset. The world is flat, saturated ink bands on white stock with near-black ink: teal for dyslexia, tangerine for ADHD, cobalt for ESL, graphite for custom. The preset is set once on `html[data-preset]` and the band colour follows it everywhere: header, cover bands, key-idea panels, status chips, the checked preset segment and the untangle illustration's accent.

Structure comes from printing, not from software chrome. Square corners, 2px ink rules that divide panels like the gutter of an open book, running heads in tracked Cabin caps over a hairline, and an oval cartouche holding the langur mark as the imprint. Depth is never simulated; a page is either stock, muted stock, or band. Density is generous because the readers are dyslexic, ADHD and ESL learners: body text never drops below 16px, every control is at least 44px, and reading surfaces cap at 65ch.

One accent ink, the highlight amber, marks the current state and nothing else.

**Key Characteristics:**

- Preset colour as cover colour, propagated by `html[data-preset]`.
- White stock, near-black ink, 2px ink rules as the only structure.
- Square corners everywhere except the oval cartouche.
- Tracked uppercase Cabin for labels and running heads; semibold Cabin display; Atkinson Hyperlegible for reading.
- Highlight amber for the current state only.
- No shadows, gradients, glass or rounded cards.

## Colors

A two-ink print palette (stock and ink) plus one swappable band colour per preset and a single amber for state.

### Primary

- **Preset Band** (dyslexia Deep Library Teal / ADHD Tangerine / ESL Cobalt / custom Graphite; values in frontmatter): the cover colour. Fills the header band, the Index cover's bottom band and back cover, the Reader cover, key-idea panels, "Kept" chips and the checked preset segment. Each band carries its own ink (white, except tangerine which takes near-black ink) and the pair is never split.

### Secondary

- **Current-State Amber** (highlight): the spoken word during audio, the current processing step, an active toggle (Show original, Pause), and text selection.

### Neutral

- **Paper Stock** (stock): page ground and field fill.
- **Press Ink** (ink): text, 2px structural rules, primary button fill, done-step squares.
- **Soft Ink** (ink-soft): secondary prose, field placeholders, original-text column.
- **Hairline** (rule): 1px dividers between list rows and under check-yourself blocks.
- **Muted Stock** (muted): the Meaning Check section ground and hover fill on segments.
- **Dark theme**: stock becomes dark-stock, ink becomes dark-ink, rule becomes dark-rule; bands keep their preset value.
- **Reader tints** (tint-paper, tint-mint, crisp = stock, tint-night): learner-chosen reading surfaces inside the Reader only.

### Named Rules

**The Cover Colour Rule.** The band colour is the preset, never a decorative choice. Read it from `--band` / `--band-ink` (or `PRESET_BANDS` in `lib/preset-colors.ts` for canvas/inline use); never hard-code a fourth accent.

**The One Amber Rule.** Highlight amber means "this, now". Spoken word, current step, active toggle. If nothing is current, no amber is on screen.

**The Band Pair Rule.** A band is always set with its own band-ink. Controls on a band are outlined in band-ink at 45% and invert to band-ink fill on hover.

## Typography

**Display Font:** Cabin, variable with the `wdth` axis (with system-ui)
**Body Font:** Atkinson Hyperlegible 400/700 (with system-ui)
**Reader option:** Lexend (learner-selectable reading face)

**Character:** Cabin gives a humanist paperback-cover voice for headings and tracked imprint labels; Atkinson Hyperlegible carries every sentence a learner must read, chosen for letterform distinction.

### Hierarchy

- **Display** (600, clamp(2.5rem, 5vw, 4.25rem), 1.02, -0.02em, max 16ch): the Index cover headline only.
- **Headline** (600, 2.25rem to 3rem, tight leading, -0.015em): section heads (spread, meaning check, studio, back cover up to 3.75rem).
- **Title** (600, 1.25rem to 1.5rem): verification questions, key-idea panels, panel headings.
- **Body** (400, 1.125rem, 1.625): lead and reading prose, max 54-65ch. Never below 16px (`body-min`).
- **Label** (600, 0.75rem to 0.875rem, 0.14em to 0.16em, uppercase): field labels, running heads, nav, chips, wordmark (0.16em).

### Named Rules

**The Sixteen Floor Rule.** Running prose and controls are at least 16px; the reader size slider bottoms out at 16px.

**The Imprint Caps Rule.** Uppercase only ever appears in Cabin, tracked 0.12em to 0.16em, for labels that name a field, a column or a page. Never on body copy or on headlines.

## Layout

Content sits in a centred column (max-width 72rem) with 16px side gutters on mobile and 32px from `sm`. Sections stack vertically and are separated by full-width 2px ink rules; vertical rhythm is 64px mobile / 80px desktop per section. Panels are bordered grids that split into two columns on `md`/`lg` with a 2px ink gutter (`border-r-2`), collapsing to a single column with a 2px top rule on mobile. The Index cover fills the viewport below the header (100svh minus header) with a band at top and bottom; the header is 96px to 144px tall on the Index (cover weight) and 72px elsewhere. The Reader toolbar is a ruled grid of cells (2, 3, then 6 columns) that sticks to the top on `lg`.

## Elevation & Depth

Flat. No shadows exist in the system. Depth is conveyed by surface swap (stock, muted stock, band) and by 2px ink rules. The one layering device is the cartouche overlapping the edge of a band, centred on its top rule, and the inner pinstripe: a 2px band-ink line at 35% opacity inset 8px from a band's outer edge on the Index header, the cover's bottom band and the Reader cover.

### Named Rules

**The Printed Flat Rule.** If it needs to look raised, it needs a rule or a surface swap instead.

## Shapes

Corners are square (radius 0) on every button, field, panel, chip, dialog trigger and the untangle pause button. The only curve is the cartouche: a 2px near-black ellipse (50% radius, roughly 3:2) on white holding the langur mark at 78% height. Structural borders are 2px ink; row dividers are 1px rule. Preset swatches are small squares (12px) with a 1px current-colour border. Upload drop zones use a 2px dashed ink border.

## Components

### Buttons

- **Shape:** square (0px).
- **Primary:** ink fill, stock text, semibold Atkinson Hyperlegible, 40px default / 48px `lg` / 56px for the Studio submit; hover swaps to the band with band-ink. With the `press` utility it lifts 1px on hover and presses 1px on active (motion-permitted only).
- **Outline:** stock fill, rule border (2px ink border when used as a panel action), hover to muted.
- **On band:** transparent with band-ink 45% border; hover inverts to band-ink fill and band text. On the back cover, primary hovers to stock/ink.
- **Text actions:** underlined at 4px offset, min height 44px ("Show answer", "Reset to preset").
- **Focus:** 2px solid outline in ring (ink, or band-ink on bands), offset 2px.

### Segmented radio (preset picker, source, reading level)

- **Style:** a 2px ink-bordered grid; cells 44px tall split by 2px ink rules.
- **Checked:** filled with the preset's band and band-ink (preset picker), or ink fill for non-preset groups.
- **Focus:** inset 3px current-colour outline (offset -6px) on the cell via `has-focus-visible`.

### Inputs / Fields

- **Style:** 2px ink border on stock, square, 44px to 48px tall, 16px text, semibold for selects.
- **Focus:** global 2px solid ink outline, offset 2px.
- **Error:** `aria-invalid` with a semibold destructive message beneath in `role="alert"`.

### Navigation

- Header is the top band. Cartouche plus wordmark ("LANG" semibold, "URS" bold, tracked 0.16em) at left; nav links in tracked 0.8125rem Cabin caps, 44px tall; current page is underlined 2px at 0.45em offset; hover underlines.

### Running Head

- Paperback running head: tracked 0.16em Cabin caps at 0.75rem over a 1px ink rule, label left, tabular detail right (e.g. "ORIGINAL PAGE / GRADE 17.5", "REWRITING / STEP 2 OF 5").

### Cartouche

- The imprint oval with the langur. Sits in the header, the footer, the Reader cover, and centred astride the top edge of the Index cover's bottom band.

### Processing Stepper

- 2px ink panel; steps are 48px rows over 1px rules with a 28px square number: current is amber fill with ink border, done is ink fill with a check, upcoming is rule-bordered.

### Status Chip

- Band fill, band-ink text, tracked bold caps at 0.75rem, square, with a 14px check icon ("KEPT").

### Untangle Illustration

- A WebGPU canvas in which a dense paragraph untangles into short spaced lines, key line in the band colour. Framed between 2px ink rules on the cover. It carries a 44px square pause/play button bottom-right, stops after three 11.7s loops, and renders the composed still under reduced motion (no button then).

## Do's and Don'ts

### Do:

- **Do** set the preset on `html[data-preset]` and read colour from `--band` / `--band-ink`; switching preset must recolour the whole page.
- **Do** use 2px ink rules for panel edges and gutters, 1px rule for row dividers.
- **Do** keep every control at least 44px and body text at least 16px.
- **Do** reserve highlight amber (#f2b544) for the current state: spoken word, current step, active toggle.
- **Do** use the running head (tracked caps over a rule) to name a column or page.
- **Do** keep motion to one hero entrance (`cover-rise`, 700ms, cubic-bezier(0.16, 1, 0.3, 1), from 0.35 opacity) and the pausable untangle illustration; honour reduced motion with a still.

### Don't:

- **Don't** round corners on anything but the cartouche.
- **Don't** add shadows, gradients, glass or backdrop blur.
- **Don't** put a small tracked-caps kicker or eyebrow above a headline.
- **Don't** use coloured side borders as accents on cards or callouts.
- **Don't** introduce an accent colour outside the four preset bands and amber.
- **Don't** split a band from its band-ink (tangerine takes near-black ink, the others take white).
