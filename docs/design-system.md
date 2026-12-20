# ColorMatic Web App Design System

This document describes the visual language used across the ColorMatic storefront, authentication screens, checkout flow, and admin console.

## Foundations

### Visual direction

ColorMatic uses a bold, modern print-studio aesthetic:

- Light, calm canvas with crisp white content surfaces.
- Charcoal and soft neutral text instead of pure black where possible.
- Terracotta orange as a restrained brand accent.
- Generous spacing, thin neutral borders, and low-contrast shadows.
- Rounded but not playful surfaces, using 14 px cards and 10 px controls.
- Clear information hierarchy for catalogue browsing, product configuration, cart review, checkout, and administration.

The app uses one visual system for both customer-facing and admin areas. The admin console is denser and more task-oriented, but keeps the same colors, typography, radius, borders, and status patterns.

### Source of truth

- Color and typography CSS variables: [src/styles/index.css](../src/styles/index.css)
- Tailwind theme extensions: [tailwind.config.js](../tailwind.config.js)
- Shared UI primitives: [src/components/ui](../src/components/ui)
- Storefront layout: [src/components/layout](../src/components/layout)
- Admin layout: [src/layouts/AdminLayout.jsx](../src/layouts/AdminLayout.jsx)
- Foundation preview: [src/pages/FoundationPreviewPage.jsx](../src/pages/FoundationPreviewPage.jsx)

## Color Scheme

All theme colors are exposed as Tailwind semantic names backed by CSS custom properties. Prefer semantic classes such as `bg-surface`, `text-muted`, and `border-border` instead of hard-coded colors.

### Core palette

| Purpose | Tailwind name | Hex | Usage |
|---|---|---|---|
| Page canvas | `canvas` | `#F2F4F1` | Page backgrounds and quieter content areas |
| Surface | `surface` | `#FFFFFF` | Cards, panels, headers, dialogs, and form fields |
| Muted surface | `surface-muted` | `#ECEFEA` | Subtle sections, skeletons, and inactive containers |
| Primary text / ink | `ink` | `#121212` | Headings, primary copy, dark buttons, and dark sections |
| Secondary text | `muted` | `#5B605C` | Descriptions, metadata, placeholders, and supporting labels |
| Brand accent | `accent` | `#FF5A0E` | Primary actions and brand emphasis |
| Accent hover | `accent-hover` | `#C83D00` | Hover states, active accents, and strong accent text |
| Accent surface | `accent-soft` | `#FFF0E8` | Selected navigation, subtle accent cards, and badges |
| Accent foreground | `accent-ink` | `#FFFFFF` | Text placed on the brand accent |

### Borders and shadows

| Purpose | Tailwind name | Hex / value |
|---|---|---|
| Standard border | `border` | `#DDE2DC` |
| Strong border | `border-strong` | `#CBD2C9` |
| Subtle shadow | `shadow-subtle` | `0 1px 2px rgba(32, 33, 31, 0.04)` |
| Card shadow | `shadow-card` | `0 4px 16px -4px rgba(32, 33, 31, 0.06)` |
| Elevated shadow | `shadow-elevated` | `0 16px 40px -12px rgba(32, 33, 31, 0.14)` |

### Status colors

Status colors should communicate meaning consistently:

| Status | Base | Soft surface | Common usage |
|---|---|---|---|
| Success | `#246A49` | `#E6F3EC` | In-stock state, confirmation, secure or completed actions |
| Warning | `#8F5B14` | `#F9F0DF` | Quote-required products and caution states |
| Danger | `#A5342A` | `#F8E7E5` | Out-of-stock state, delete actions, and validation errors |

### Semantic color usage

- Use `ink` and `muted` rather than generic gray classes for text.
- Use `accent` for primary actions and `ink` for the secondary high-emphasis action.
- Use outline buttons for secondary actions that should remain visually available.
- Use ghost buttons for low-priority actions and navigation-like actions.
- Use soft status surfaces for badges and feedback blocks.
- Reserve bright or saturated colors for clear meaning; most decorative surfaces stay neutral.
- WhatsApp is the one established brand exception. Its FAB and related icon treatment use `#246A49` / `#1E583C`.
- No separate dark theme is implemented. The app is intentionally light and warm.

## Typography

The app uses a two-font system:

| Role | Font | Fallback | Tailwind name |
|---|---|---|---|
| Headings and display text | Syne Variable | Arial Black/system-ui fallback | `font-heading` |
| Body copy, controls, and interface labels | Inter Variable | system UI, Apple system fonts, sans-serif | `font-sans` |

The HTML and body use Inter Variable. H1 and H2 use Syne Variable with tight geometric tracking and the ink color as their baseline.

### Heading scale

Common sizes observed throughout the app:

- Hero: `text-4xl` on mobile, `text-5xl` on small screens, and `text-[3.4rem]` on large screens.
- Page and major section: `text-3xl` or `text-4xl`.
- Section heading: `text-2xl` or `text-3xl`.
- Card heading: `text-base` or `text-lg`.
- Dialog and compact panel heading: `text-lg` or `text-base`.

Heading weight is normally `font-bold` or `font-extrabold`. Use tight tracking for larger display headings and `-0.02em` global heading tracking for consistency.

### Body scale

- Primary body: `text-base`, generally with `leading-relaxed`.
- Supporting copy and descriptions: `text-sm` with `leading-relaxed`.
- Metadata and form hints: `text-xs`.
- Very small labels and badges: `text-[11px]`.
- Eyebrow and filter labels: `text-xs`, semibold, uppercase, and often tracking-wider or tracking-widest.

Avoid introducing arbitrary font sizes into new components. Reuse the established Tailwind scale and compact `text-[11px]` size only for dense metadata.

### Typographic hierarchy

1. Use one clear H1 per page.
2. Use H2 for major page sections and H3 for cards or repeatable items.
3. Keep paragraph lines short enough to read comfortably.
4. Use muted text for support content, not for critical controls or required values.
5. Use uppercase letter-spaced text only for eyebrows and section labels.

## Spacing and Layout

### Container

The shared `.container` layout is centered and has responsive horizontal padding:

- Default: `1rem`
- `sm`: `1.5rem`
- `lg`: `2rem`
- `xl`: `2.5rem`
- Custom `2xl` container width: `1320px`

Use the container for standard storefront sections and major admin content boundaries.

### Grid and breakpoints

The app uses Tailwind's standard responsive breakpoints, with layout patterns that shift at:

- `sm`: denser forms and 2-column grids.
- `md`: desktop navigation and expanded cart/header controls.
- `lg`: 12-column catalogue/detail layouts and the fixed admin sidebar.
- `xl`: expanded container padding and larger content areas.

Common patterns include:

- 12-column product and checkout layouts.
- 2-column small-screen grids, expanding to 3 or 4 columns on larger screens.
- Sticky sidebars for catalogue filters and administrative content.
- Full-width mobile controls that become inline controls at `sm`.

### Section spacing

- Standard section spacing: `py-16 sm:py-20`.
- Compact storefront headers and catalogue areas: `py-10 sm:py-14` or `py-10 sm:py-12`.
- Cards use `p-5 sm:p-6`.
- Dense forms and panels use `p-4` or `px-5 py-4`.
- Form fields use `space-y-1.5` around labels, inputs, hints, and errors.

Prefer purposeful spacing over dense packing. Cart, checkout, product configuration, and admin detail pages should retain clear grouping between related values.

## Radius, Borders, and Elevation

- `rounded-card`: `0.875rem` for cards, panels, media, dialogs, and major surfaces.
- `rounded-control`: `0.625rem` for buttons, inputs, selects, navigation items, icon shells, and compact controls.
- Fully rounded: `rounded-full` for badges, dots, avatars, and the WhatsApp FAB.
- `rounded-control` is the default for action and form elements.

Use standard `border-border` boundaries and reserve `border-strong` for stronger inputs or secondary outlines.

Shadows are deliberately subtle:

- Cards use `shadow-subtle` by default.
- Hovered cards use `shadow-card`.
- Dialogs and drawers use `shadow-elevated`.
- The header stays mostly flat, with `bg-surface/95` and backdrop blur.

## Components

### Buttons

The button system is defined by [src/components/ui/Button.jsx](../src/components/ui/Button.jsx).

- Primary: terracotta accent with white text.
- Secondary: ink background with surface text.
- Outline: white surface, strong border, and ink text.
- Ghost: transparent until hover.
- Danger: danger color for destructive actions.

Sizes:

- `sm`: 36 px height.
- `md`: 44 px height.
- `lg`: 48 px height.
- `icon`: 40 px square.

Buttons use medium weight, 200 ms color transitions, a smooth easing curve, and `select-none` behavior. Loading buttons show a spinning Lucide `Loader2` icon.

### Inputs, selects, and textareas

Shared form controls use:

- 44 px height for input and select fields.
- 10 px control radius.
- Surface background and standard border.
- 150 ms border/color transitions.
- Strong-border hover state.
- Accent-hover focus border plus a visible 2 px accent focus ring for the page in general.
- Muted placeholders.
- Danger border and a 12 px medium-weight alert message for errors.

Labels are medium-weight 14 px text. Hints are 12 px muted text. Required fields append a danger asterisk.

### Cards

Cards use the surface background, standard border, subtle shadow, 14 px radius, and `p-5 sm:p-6` by default.

Optional card behavior includes:

- 200 ms shadow transitions on hover.
- Slight upward movement for product and category cards.
- Border strengthening on hover.
- Image zoom for catalogue cards.

### Badges

Badges are fully rounded, 12 px text, medium weight, and surrounded by a thin border:

- Neutral: muted surface.
- Accent: accent-soft.
- Success: success-soft.
- Warning: warning-soft.
- Danger: danger-soft.
- Solid: ink background.

Badges communicate status or merchandising labels and should remain compact.

### Overlays

Modals and drawers share these principles:

- 40% ink background with 2 px backdrop blur.
- Elevated shadow.
- Escape-key support.
- Body scroll locking while open.
- White surface and 14 px card radius for dialogs.
- Surface side panels with a maximum width of `24rem`.
- Slide-in/slide-out motion for drawers.
- Fade and subtle scale/translation motion for modals.

### Empty, loading, and feedback states

- Loading: Lucide spinning icon in accent plus a 14 px muted label.
- Skeleton: muted-surface rectangular placeholder with Tailwind pulse animation.
- Empty state: dashed strong border, surface background, circular neutral icon shell, and centered copy/action.
- Toasts: top-right, rich colors, close button, and Inter 14 px text.
- Errors use danger soft surfaces or danger text rather than large all-red panels.

## Iconography

The app uses Lucide React icons consistently.

- Normal action and navigation icons: `h-4 w-4`.
- Prominent feature icons: `h-5 w-5`.
- Smaller status indicators: `h-3.5 w-3.5`.
- Admin and header utility icons: `h-4 w-4` or `h-5 w-5`.
- Decorative icons use `aria-hidden="true"`.

Icons inherit `currentColor` through text classes. Keep icon weight and stroke appearance consistent rather than mixing icon libraries.

## Animation and Motion

Motion is functional and restrained. It should clarify transitions, draw attention to new content, or provide feedback without delaying tasks.

### Shared easing and duration

The custom Tailwind easing curve is:

```text
cubic-bezier(0.22, 1, 0.36, 1)
```

Common durations:

- Form and button color transitions: 150-200 ms.
- Card hover and shadow transitions: 200-300 ms.
- Product image zoom and category-card movement: 300-500 ms.
- Modal entrance/exit: 180-200 ms.
- Drawer entrance/exit: 200-240 ms.
- Homepage content entrance: 450-550 ms.
- WhatsApp hover transform: 200 ms.

### Defined motion patterns

- Homepage fade-up: opacity `0` to `1`, translate from `16px` to `0`, 450 ms.
- Homepage hero image: opacity plus scale from `0.98` to `1`, 550 ms.
- In-view steps: fade-up animation once, when 20% of the element is visible.
- Modals: backdrop fade plus a 97% to 100% scale and 8 px to 0 px vertical movement.
- Drawers: backdrop fade plus 100% left/right translation to `0`.
- Product/category cards: slight `-0.125rem` lift and image zoom to `1.04`.
- Loading and skeleton states: spinner or Tailwind pulse.

Do not add large parallax effects, persistent bouncing, or decorative looping motion. Motion should remain fast and easy to stop.

### Reduced motion

The global reduced-motion media query disables or effectively removes motion:

- Animation duration becomes `0.01ms`.
- Animations run once.
- Transition duration becomes `0.01ms`.
- Smooth scrolling becomes automatic.

Preserve information in static states even when motion is reduced.

## Responsive and Accessibility Principles

### Responsive behavior

- Navigation collapses to a right-side drawer below `md`.
- Catalogue filters move into a drawer on mobile and become a sticky 3-column sidebar at `lg`.
- Cart and checkout layouts switch from stacked sections to 8/4 column arrangements at `lg`.
- Admin navigation becomes a fixed 256 px sidebar at `lg`; smaller screens use a left drawer.
- Dense table and dashboard areas should allow horizontal or stacked overflow rather than squeezing text.
- Hero, page, and section copy becomes larger only at appropriate breakpoints.

### Accessibility

- Preserve the semantic heading hierarchy.
- Use visible `:focus-visible` outlines in accent-hover with 2 px width and 2 px offset.
- Keep form labels connected to inputs through IDs.
- Use `aria-invalid`, `aria-describedby`, and alert roles for validation states.
- Use `aria-live="polite"` for loading status and appropriate toast feedback.
- Include descriptive `aria-label` values for icon-only actions.
- Set `aria-modal="true"` for dialogs and drawers.
- Support Escape-key dismissal for overlays.
- Lock body scrolling while overlays are open and restore the previous overflow state.
- Do not communicate status by color alone: pair color with text, icon, or badge.
- Keep touch targets at least 40 px; 44 px is preferred for primary controls.
- Use lazy-loaded images for catalogue cards and meaningful alt text for product/category images.

## Design Principles

1. **Warm and professional**  
   The interface should feel modern and trustworthy, like a high-quality printing studio rather than a generic marketplace.

2. **Content before decoration**  
   Use hierarchy, spacing, imagery, and borders to make products and actions easy to scan. Avoid decorative surfaces that compete with content.

3. **Clarity for business buyers**  
   Show pricing, MOQ, stock status, custom options, delivery, artwork, and payment information consistently. Important commercial details should never require users to infer meaning.

4. **Consistent semantic states**  
   One success pattern, one warning pattern, and one danger pattern should be reused across catalogue, cart, checkout, and admin views.

5. **Low-friction commerce**  
   Primary actions stay obvious, secondary actions remain available, and forms are grouped in understandable steps.

6. **Progressive density**  
   Start with generous spacing on marketing and catalogue pages, then increase density in admin tables and operational workflows.

7. **Reusable primitives**  
   Add and extend shared UI components instead of recreating button, input, card, badge, modal, drawer, and loading styles.

8. **Responsive without redesigning**  
   Preserve the same hierarchy and interaction model across breakpoints; move layout or navigation rather than changing visual language.

9. **Feedback for every action**  
   Loading, success, error, disabled, and empty states should be explicit and visually consistent.

10. **Accessible by default**  
    Keyboard interaction, labels, focus indicators, reduced motion, and semantic structure are part of implementation, not final polish.

## Slice 1 Print-Studio Redesign

### Revised palette

Slice 1 evolves the existing semantic token system rather than introducing a separate theme:

| Purpose | Token | Hex |
|---|---|---|
| Accent / primary action | `accent` | `#FF5A0E` |
| Accent hover / strong links | `accent-hover` | `#5E1F66` |
| Accent soft surface | `accent-soft` | `#F3E6F4` |
| Primary ink | `ink` | `#24112A` |
| Warm paper canvas | `canvas` | `#F2F4F1` |
| Muted paper surface | `surface-muted` | `#F2EBF1` |
| Border | `border` | `#E9DEE8` |
| Strong border | `border-strong` | `#D8C8D6` |
| Orchid motif | `orchid` | `#B06AB3` |
| Blush surface | `blush` | `#F8EAF3` |
| Foil highlight | `foil` | `#C9A24B` |
| Cyan process | `cmyk-cyan` | `#00A6D6` |
| Magenta process | `cmyk-magenta` | `#D6338A` |
| Yellow process | `cmyk-yellow` | `#F5C400` |
| Key process | `cmyk-key` | `#24112A` |

Keep success, warning, and danger colors unchanged. Use `accent-ink` for text on plum actions and verify every text/background combination. Process colors are decorative CMYK accents only, not status or body-text colors.

### Expressive type

Syne Variable is the self-hosted wide geometric display font, loaded through `@fontsource-variable/syne`. Inter Variable remains the body and UI font through `@fontsource-variable/inter`.

- H1 and H2 use Syne.
- Large numerals and compact display moments may use Syne.
- Controls, labels, metadata, form copy, tables, and dense interface text use Inter.
- Fonts use `font-display: swap` behavior and should remain subsetted by the font packages.
- LCP copy and the hero business-card preview remain fully readable before or without motion.

### Print-native motifs

Reusable decor primitives live in [src/components/decor](../src/components/decor):

- `BotanicalCorner` and `BotanicalDivider` use small inline SVG strokes.
- `HalftoneOverlay` provides a restrained section/card dot texture.
- `RegistrationFrame` adds animated corner crop and registration details.

The page also uses CSS paper grain, a paper-fold shadow, foil-like highlights, and clip-mask-based ink reveal effects. Reuse these utilities before adding a duplicate motif.

### Slice 1 motion

Shared Framer Motion variants, easing, springs, and preference handling live in [src/lib/motion.js](../src/lib/motion.js).

Slice 1 includes:

- CMYK offset headline alignment on load.
- Desktop-only pointer parallax for the hero.
- A spring-tilting live business-card preview.
- Draggable paper-stock swatches.
- A scroll-progress rail and in-view story sequence.
- Animated page entrance/exit, a scroll progress bar, and marquee ticker.
- Spring mobile drawer movement.
- Botanical line-drawing entrance and footer placement.

Use transform, opacity, and clip-path/mask transitions. Do not animate layout properties that cause visual shift.

### Motion safeguards

- Reduced motion disables parallax, tilt, marquee movement, loops, and nonessential entrance movement.
- Decor is not rendered as an LCP dependency.
- Off-screen sections do not continuously animate.
- Marquees pause on hover and become static in reduced-motion mode.
- Ambient botanical motion, if extended later, may only animate decorative leaves and stems at 8-14 second cycles and must observe visibility/tab state.
- The custom ink cursor is disabled by the `ENABLE_CUSTOM_INK_CURSOR` constant until explicitly enabled.
- Interactive controls keep native focus and readable static states.

### Performance budget

- Keep decorative SVGs small and inline.
- Lazy-load heavy route sections and page-level sections as needed.
- Use `LazyMotion` and `domMax` for Framer Motion drag/layout capabilities.
- Avoid GIFs and video.
- Preserve a stable hero container height and image/card dimensions.
- Validate CSS and JavaScript bundle growth after each slice.
- Run lint, tests, and production build before handoff.

## Bold Modern Print-Studio Revision

### Revised color system

The 2026 visual revision keeps the existing semantic Tailwind token API but replaces the warm plum studio palette with a bold black, orange, mint, cobalt, and off-white system:

| Purpose | Token | Hex |
|---|---|---|
| Page canvas | `canvas` | `#F2F4F1` |
| Primary ink | `ink` | `#121212` |
| Brand accent | `accent` | `#FF5A0E` |
| Accent hover | `accent-hover` | `#C83D00` |
| Accent soft | `accent-soft` | `#FFF0E8` |
| Mint tile | `mint` | `#6FE0C4` |
| Cobalt tile | `cobalt` | `#4F86E8` |
| Plum tile | `plum` | `#7B2D82` |
| Standard border | `border` | `#DDE2DC` |
| Strong border | `border-strong` | `#CBD2C9` |
| Muted surface | `surface-muted` | `#ECEFEA` |

Success, warning, and danger semantic colors remain unchanged. Orange is a primary action and highlight color, but long body copy must use `ink` or `muted` for AA contrast. `accent-hover` is used for stronger link and focus states. Decorative cobalt, mint, and plum tiles must not carry critical text unless paired with a sufficient text contrast.

### Display typography

Syne Variable is the self-hosted H1/H2 display font. Inter Variable remains the body and UI font.

- H1: `clamp(3.25rem, 8vw, 6rem)`, tight `-0.055em` tracking, `0.93` leading.
- H2: use the same geometric display style with a tighter large-screen scale.
- H1 and H2 are Syne/Inter subsetted through `@fontsource-variable`.
- All fonts use `font-display: swap` behavior.
- The hero remains text-first and fully visible before motion.

### Mosaic tile language

`src/components/motion/HeroMosaic.jsx` uses a four-column desktop grid and a two-column mobile grid. The first four tiles remain visible on compact screens.

Tile surfaces use:

- Circles for compact category and finish moments.
- Full or partial pill radii for search and interface-like shapes.
- Leaf/quarter-round shapes using asymmetric `border-radius`.
- Rounded tiles for photo and illustration content.
- Orange, mint, cobalt, plum, black, and white fills.
- Real public images or small inline-SVG product illustrations.

Tiles must not include people or names. Category links reveal compact labels on hover/focus and retain their accessible link label.

### Navbar and footer

The customer navbar uses:

- A black or ink brand mark and plain text wordmark.
- Centered plain links with animated underline indicators.
- A light outlined Contact pill.
- A solid ink Call/WhatsApp pill.
- Search and cart actions.
- Sticky canvas blur after scroll.

The footer retains a single small botanical detail only. It must not recreate the former dense floral hero treatment.

### Live card preview

The business-card preview is no longer in the hero. It lives in a separate "Design your card" section with empty-neutral default placeholders:

- `Your Name`
- `Your Title`
- `ColorMatic` brand name

The UI explicitly identifies the card as a preview only and does not save or submit data.

### Motion revision

All component motion uses Framer Motion `m` components under `LazyMotion`.

- Hero headline words reveal individually.
- The inline pill-shaped outline opens after the first headline group.
- Mosaic tiles enter with staggered springs.
- Idle tile float is slow and small, with 8-14 second cycles.
- Tile hover can lift and rotate slightly.
- Desktop pointer parallax is limited to a few pixels.
- Motion stops off-screen and for document visibility through component intersection state.
- Buttons use restrained scale/rotation magnetic hover.
- Reduced motion removes headline movement, tile loops, parallax, tilt, and hover transforms.

Keep animation limited to transform and opacity. The hero text and tile containers maintain stable dimensions to avoid layout shift.

## Orange Glass System — Slice 1

### Semantic palette

Slice 1 replaces mint/cobalt and the prior orange theme. CSS variables remain the source of truth behind existing semantic Tailwind names:

| Purpose | Token | Value |
|---|---|---|
| Orange 400 | `orange400` | `#FF7A3D` |
| Orange 500 / brand | `orange500`, `accent` | `#FF5A1F` |
| Orange 600 | `orange600`, `accent-hover` | `#E8460F` |
| Sun | `sun` | `#FFB347` |
| Ink | `ink` | `#1B0F0B` |
| Plum | `plum` | `#4A1260` |
| Cream | `cream` | `#FFF3E8` |

Mint, cobalt, the old CMYK headline, live-card editor, marquee, draggable stock swatches, scroll story, and custom cursor are removed from Slice 1 imports and UI.

### Shared background and surfaces

`PageBackground` is fixed to the viewport and combines the orange/plum gradient, sun and plum radial lights, and 3% inline-SVG grain. It uses no scroll-attached background behavior.

`GlassPanel` provides `light`, `dark`, and `solid` variants. Cards inside glass sections remain plain 90% white surfaces without nested blur.

Glass blur is capped at 18px desktop and 10px on mobile. Unsupported browsers receive cream or ink solid fallbacks.

### Typography

- Headings: Bricolage Grotesque Variable, weight 800, `-0.03em` tracking, `0.95` line-height.
- H1: `clamp(2.75rem, 7vw, 6rem)`.
- H2: `clamp(2rem, 4vw, 3.5rem)`.
- H3: `1.25rem` to `1.5rem`, weight 700.
- Accent word: Instrument Serif italic 400 at `1.08em`.
- Body/UI: DM Sans Variable, 16px and 18px for hero copy.
- Eyebrows: 12px uppercase Bricolage at `0.18em` tracking.
- Prices: Bricolage weight 700 with tabular numerals.

### Motion

Framer Motion uses only the `m` API under `LazyMotion`. Section reveals are 24px fade-ups over 500ms and run once. Cards lift on hover. The hero mosaic is the only tile system with idle float, limited to 9-13 second cycles when visible. Reduced motion leaves all content static and fully visible.
