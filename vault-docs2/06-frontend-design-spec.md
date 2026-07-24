# 06 — Frontend Design Spec (The Study Desk)

## 1. Overall visual direction (REVISED — full-room concept)

**This supersedes the original single-desk illustration.** The homepage is
now one wide, continuous, dark-themed illustrated ROOM — not just a desk —
viewed from a gentle elevated 3/4 angle. Moody night-time lighting: deep
charcoal/navy walls, warm desk-lamp glow and cool monitor glow as the two
main light sources, moonlight through a window. Flat-vector illustration
style, soft shadows, atmospheric but not gloomy.

**Reference asset:** `atmospheric_midnight_study_gaming_room.png` (final
approved version). This single wide image (~21:9) is the entire homepage
background. Current contents, left to right: a single bed + nightstand
(left wall, reserved for future use) → wall shelf with picture frames
(reserved for future use) → desk area with character seated at it, laptop,
secondary monitor, phone, game controllers → wooden 3-drawer unit (right of
desk).

**Room is designed to extend further in both directions later** — more wall
space and floor space exist conceptually beyond the current image edges for
future additions (e.g. more wall photos), without needing to redo this asset.

**Future consideration (not scheped, parking-lot item):** a full conversion
of this scene to real 3D (e.g. via Spline/Three.js) is something Abdul may
want later. Keep this in mind as a "don't build anything that would make a
3D migration harder than necessary" constraint — e.g. keep hotspot logic
decoupled from the image itself (coordinate-based, see section 4 below)
rather than baked into SVG paths, so swapping the 2D image for a 3D scene
later is a rendering-layer change, not a full interaction-logic rewrite.

## 2. Interactive hotspot → data mapping

| Hotspot | Data section | Notes |
|---|---|---|
| Character (the person at the desk) | **Personal info** (`personal_info` table) | Name, email(s), phone |
| Laptop | **Professional** (`professional_info` table) | CV, LinkedIn, GitHub, portfolio |
| Phone (on desk) | **Social** (`social_links` table) | Instagram, Facebook, Snapchat |
| Game controllers | **Gaming** (`game_accounts` table) | PUBG character ID, in-game names, etc. |
| Wooden drawer unit (right of desk) | **Vault** (`vault_items` table) | Replaces the old "safe" concept — a locked drawer is the vault now; still requires the second/stronger password per `07-security-and-vault.md` |
| Secondary monitor | *(decorative only, not clickable in v1)* | Just ambient wallpaper/glow |
| Bed, nightstand, wall picture frames | *(reserved, not wired yet)* | Future ideas: a "dad's info" photo frame, night-mode variant, etc. — do not build interaction for these yet, just keep them visually present and inert |

## 3. Color palette (design tokens — REVISED for dark theme)

| Token | Hex | Use |
|---|---|---|
| `--room-wall-dark` | `#1B2A3D` → `#0F1A28` (gradient) | Background wall, dark navy/charcoal |
| `--room-floor` | `#2A2015` | Dark wood flooring |
| `--desk-wood` | `#B9895C` | Desk surface (warm wood, stands out against dark wall) |
| `--drawer-wood` | `#A9764F` | Vault drawer unit |
| `--drawer-wood-dark` | `#7A5236` | Drawer trim/shadow |
| `--laptop-body` | `#2B2B2E` | Laptop shell |
| `--monitor-glow` | `#3FD1E0` | Cool monitor screen glow (decorative) |
| `--lamp-glow` | `#F2B84B` | Warm desk lamp light |
| `--bed-tone` | `#3A4656` | Bed linens (dark, matches room theme) |
| `--text-light` | `#EDEAE2` | Primary text on dark backgrounds |
| `--text-light-muted` | `#B7B2A6` | Secondary/caption text on dark backgrounds |
| `--accent-success` | `#5DCAA5` | Success states (e.g. copied checkmark) — unchanged |

These are illustration/UI colors and can be hardcoded in component styles
rather than forced through a generic design-token system, since the room
scene is a bespoke illustration, not a component library. Note: since the
theme is now dark, all modal/overlay UI (section 5 below) should use the
light-on-dark text tokens above, not the old warm-light-background tokens.

## 4. Camera-pan mechanic (replaces "clickable spatial regions" from v1)

Since this is one continuous wide image rather than separate icon regions:

- **The room image must be full-bleed** — it fills the entire viewport
  (100% width and height of the visible page area, no padding, no card
  border, no visible dead space around it), at any screen size, on both
  desktop and mobile. It is the page's background, not an image sitting
  inside a container on the page. The header/chrome from section 9 sits on
  top of it (e.g. via a semi-transparent bar), not above it in normal
  document flow.
- Use `object-fit: cover` (or the CSS-in-JS/Tailwind equivalent) so the
  image always fills the viewport completely regardless of the viewport's
  aspect ratio, cropping the image's edges as needed rather than
  letterboxing or leaving visible background around it.
- **Hotspot positioning must account for the cover-fit crop, not just be a
  naive percentage of the container.** This is important: when an image is
  scaled with `object-fit: cover`, the browser scales it up until it fully
  covers the container and then crops the overflow — so a hotspot's
  position as a raw "% of container width/height" will drift away from the
  actual object it's meant to mark whenever the container's aspect ratio
  differs from the image's native aspect ratio (this is almost certainly
  why hotspots currently appear shifted from their intended objects). Fix
  this properly: store each hotspot's position as a fraction of the
  image's *natural* width/height (e.g. based on the original
  room-scene.png's actual pixel dimensions), then compute its on-screen
  position at render time (and on every resize) using the actual
  cover-fit scale factor and crop offset for the current viewport —
  not a fixed percentage assumed to map 1:1 onto the container.
- Each hotspot (section 2) has **fixed x/y coordinates (as fractions of the
  image's natural dimensions) + a zoom level**, defined once as a small
  config object (e.g. `{ id: 'laptop', x: 0.62, y: 0.45, zoom: 1.4 }`) —
  not hardcoded into the image or SVG paths, per the 3D-migration-
  friendliness note in section 1.
- On load, the camera sits at a neutral wide default framing (e.g. showing
  the desk area, since that's the primary "home" focus).
- Clicking a hotspot animates the room layer's CSS `transform` (translate +
  scale) to that hotspot's coordinates over **~500–700ms ease-in-out** —
  slightly slower than the old 300ms drawer-open timing, since this is a
  simulated "camera move" and should feel deliberate, not snappy.
- Immediately opening the data modal after the pan completes (see section 5)
  — don't open the modal mid-pan.
- Closing the modal reverses the pan back to the neutral default framing.
- On mobile, skip the pan entirely (not enough screen space to make it read
  well) — instead show a simplified vertical list of the same hotspots as
  large tappable illustrated cards (cropped close-ups of each hotspot from
  the same source image), consistent with the "mobile fallback" approach
  already specified for the old desk concept. The full-bleed requirement
  above still applies to whatever background treatment is used on mobile
  (e.g. a cropped/blurred version of the room as an ambient backdrop behind
  the card list), so the app never shows a boxed-in image with visible
  empty space around it on any device.

- **Hotspot coordinates must be measured, not eyeballed.** The likely
  reason misalignment has persisted through a prior fix attempt is that the
  fraction values themselves (not the scaling math) were guessed. Before
  writing final coordinates: build a temporary, dev-only "calibration
  mode" (e.g. toggled via a query param like `?calibrate=1`) that shows the
  full room image at its default framing with a mouse-following readout of
  the cursor's position as a fraction of the image's natural width/height.
  Abdul clicks the exact center of each real object (character, laptop,
  phone, controllers, drawer) once in this mode, reads off the precise
  fraction values shown, and those exact numbers go into the hotspot
  config — not estimates. Remove or gate off this calibration mode from
  production once done.

## 5. Responsive art direction (breakpoint-specific compositions)

A single wide (21:9) image cannot stay fully visible AND keep hotspots at
a legible, tappable size across every viewport from a wide desktop down to
a narrow phone — `object-fit: cover` necessarily crops the sides as the
viewport narrows, and shrinking the whole image to fit instead makes
hotspots too small to read or tap accurately. Solve this with **responsive
art direction** (serving a different, purpose-composed image per
breakpoint), not by forcing one image to stretch across all of them:

| Breakpoint | Image used | Behavior |
|---|---|---|
| Desktop (≥1024px) | `room-scene-wide.png` (existing panoramic room) | Full camera-pan experience per section 4 |
| Tablet / narrow desktop (600–1023px) | `room-scene-desk-focus.png` (new — a tighter, more square-ish composition centered on the desk: character, laptop, phone, controllers, drawer all visible; bed/shelf area cropped or de-emphasized) | Simplified pan (fewer/larger hotspots), or static image with tap zones if pan feels cramped at this size |
| Mobile (<600px) | `room-scene-mobile-ambient.png` (new — a softly blurred/darkened crop of the desk area) | Used only as an ambient background behind the existing vertical card list (per section 4's mobile fallback) — not meant to be navigated directly |

Implement via a `<picture>` element (or Next.js `<Image>` with per-breakpoint
`sources`) so the browser loads only the appropriate image per screen size,
rather than one oversized image resized in CSS.

## 6. Typography

| Use | Font | Size | Weight |
|---|---|---|---|
| Page titles / section headers ("Personal drawer", "Game shelf") | A warm serif or rounded sans (e.g. "Fraunces" or "Nunito") | 24–28px | 600 |
| Body text / field labels | System sans-serif stack or "Inter" | 14–16px | 400–500 |
| Field values (the actual copyable data) | Monospace (e.g. "JetBrains Mono") for anything ID-like (CNIC, character IDs); regular sans for names/URLs | 14–15px | 500 |
| Captions / hints (e.g. "tap to copy") | Same sans as body | 12px | 400 |
| Buttons | Same as body | 14–16px | 600 |

Use a monospace font specifically for IDs/numbers (CNIC, PUBG character ID,
phone numbers) — it makes long digit strings easier to read correctly and
signals "this is data to copy," not prose.

## 7. Layout & spacing

- Base spacing unit: **4px**, scale in multiples of 4 (4, 8, 12, 16, 24, 32,
  48, 64) — standard Tailwind spacing scale, no custom scale needed.
- Desk scene container: max-width ~1100px on desktop, centered; scales down
  to full-width single-column on mobile (drawers/laptop/shelf stack
  vertically instead of being spatially arranged).
- Each "drawer" section, when opened, shows a card/modal with:
  - Section title
  - List of fields, each as a row: `[label] [value] [copy icon button]`
  - An "edit" affordance (pencil icon) to update values

## 8. Responsive behavior

- **Desktop (≥1024px):** Full spatial desk illustration, click on
  laptop/drawer/shelf/corkboard/safe to open that section as an overlay.
- **Tablet (768–1023px):** Simplified desk illustration, same interaction
  model, slightly smaller illustration elements.
- **Mobile (<768px):** The desk illustration becomes a simplified "shelf of
  icons" — one big illustrated banner at the top (still on-theme) with the
  same 5 sections presented as a vertical list of large tappable cards below
  it, since a fully spatial scene is hard to interact with precisely on a
  small touchscreen. Preserve the visual theme (wood textures, icons) even in
  this simplified layout.

## 9. Interaction & motion

- Opening a drawer/section: **300ms ease-out** slide/scale-in of the detail
  card.
- Copy button: on click, briefly (800ms) swap the copy icon for a checkmark
  (`--accent-success` color) and show a small "Copied!" toast.
  the icon does not shift layout (no reflow) — swap in place.
- Safe unlock (vault): a short "handle turn" animation (150–300ms rotate) on
  the dial before revealing the password entry form.
- Keep all animations under ~350ms — this is a personal utility app used
  many times a day; delight should never come at the cost of speed.

## 10. Shared chrome for all pre-desk "gate" screens

This applies consistently to **every** screen a visitor sees before reaching
`/desk` — currently `/` (memory game) and `/unlock`, and later `/desk/vault`'s
password prompt. These are visually a family of screens, not one-offs, so
build a single shared layout/wrapper component for them rather than
restyling each page separately.

**Persistent header bar** (same on every gate screen):
- Left: "DESKSIDE" wordmark, warm accent color (`--lamp-glow`), bold,
  small-caps or uppercase tracking.
- Right: a small pill/badge naming the current screen's purpose (e.g. "Site
  Security Gate" on `/unlock`, "Memory Challenge" or similar on `/`) —
  subtle background, muted border, not a full nav menu.
- This header must actually render on every gate screen — if a screen (like
  the memory game) currently only shows a centered title with no persistent
  header bar, that's a gap to fix, not an intentional difference.

**Ambient floating background elements:**
- Increase the count from whatever was just built to roughly **6-10**
  elements on screen at once (desk/office-themed line icons: key, pencil,
  sparkle/star, book, paperclip, small dot clusters), scattered across the
  full viewport, not clustered only in corners.
- Increase drift speed noticeably from the current pass — still gentle and
  ambient, not distracting, but currently reads as nearly static. Vary
  speed/direction slightly per element so they don't all move in sync.
- Keep opacity low (roughly 15-25%) so they stay background texture, not
  competing with the actual UI.

**Color richness (applies to every gate + desk screen, not just this one):**
The current dark palette is reading as flat/dull rather than moody. Keep
the dark navy base (`--room-wall-dark`) but make accent colors noticeably
more saturated/vivid against it — `--lamp-glow` and `--monitor-glow`
specifically should read as genuinely glowing highlights (consider a soft
CSS box-shadow/blur "glow" behind key elements using these colors, not just
flat fill), so the contrast between "dark room" and "warm/cool light
sources" feels intentional rather than everything sitting at similar low
saturation.

## 11. The memory-game gate screen (`/`)

Uses the shared chrome from section 9 above (persistent header bar,
ambient floating elements, richer glow accents) in addition to the
following, game-specific details:

- Grid of 12 or 16 face-down cards, desk/office-themed pairs (e.g. book,
  lamp, pencil, coffee mug, key, clock — thematically consistent with the
  desk).
- **Card backs:** a solid theme-matching color/gradient (e.g. drawer-wood
  or desk-wood tones, or a deep warm-toned fill), no question mark or any
  other placeholder glyph on the hidden face — the back should look like a
  designed card back, not an empty state.
- One card flips per tap; second card flip triggers match check.
- On mismatch: brief pause (~800ms) showing both cards, then flip back down
  — and per the agreed design, the two mismatched cards' underlying images
  are randomly reassigned among all hidden cards before the next flip (see
  `07-security-and-vault.md` for the exact mechanic and why this is
  intentional).
- On match: cards fade out / get "collected" with a small particle-ish
  flourish, removed from the grid.
- The **hidden bypass** lives within the header wordmark from section 9 (not
  a separate title) — see `07-security-and-vault.md` for exact spec;
  visually it's just a small decorative dot or flourish character within
  that styling, with zero visual feedback on click.
- No visible "you win" state is expected in normal use (this is intentionally
  a near-unwinnable decoy for strangers) — but do still implement a genuine
  win condition (all pairs cleared) that redirects to `/unlock`, for
  completeness/fairness of the game itself and in case the random swap
  happens to let someone win legitimately.

## 12. Iconography

Use a single consistent icon set throughout (e.g. `lucide-react`, already
available in this build environment) rather than mixing icon styles. Icons
should be line-style, warm-toned (not pure black), consistent stroke width.

## 13. Accessibility baseline

- All copy buttons must have `aria-label`s (e.g. "Copy email address").
- Color contrast for text on the wood/warm backgrounds must meet at least
  WCAG AA (4.5:1 for body text) — check `--text-warm-dark` against
  `--wall-bg`/`--desk-wood` combinations specifically once real colors are
  finalized in code.
- The memory game and safe-dial interactions should be operable via
  keyboard (tab + enter/space), not just mouse/touch, even though this is a
  personal single-user app — good practice and occasionally useful (e.g.
  using a trackpad-only laptop).
