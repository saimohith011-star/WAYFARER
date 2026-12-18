---
name: Wayfarer Travel Dashboard
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#3d4a42'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#6d7a72'
  outline-variant: '#bccac0'
  surface-tint: '#006c4a'
  primary: '#006948'
  on-primary: '#ffffff'
  primary-container: '#00855d'
  on-primary-container: '#f5fff7'
  inverse-primary: '#68dba9'
  secondary: '#855300'
  on-secondary: '#ffffff'
  secondary-container: '#fea619'
  on-secondary-container: '#684000'
  tertiary: '#006860'
  on-tertiary: '#ffffff'
  tertiary-container: '#248279'
  on-tertiary-container: '#f3fffc'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#85f8c4'
  primary-fixed-dim: '#68dba9'
  on-primary-fixed: '#002114'
  on-primary-fixed-variant: '#005137'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#ffb95f'
  on-secondary-fixed: '#2a1700'
  on-secondary-fixed-variant: '#653e00'
  tertiary-fixed: '#9cf2e8'
  tertiary-fixed-dim: '#80d5cb'
  on-tertiary-fixed: '#00201d'
  on-tertiary-fixed-variant: '#00504a'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 44px
    fontWeight: '700'
    lineHeight: 52px
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 34px
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
  mono-data:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  gutter-lg: 2rem
  margin: 2rem
  margin-mobile: 1rem
  margin-desktop: 3rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system projects an outdoor-inspired, utilitarian ethos tempered by clean, modern editorial restraint. Designed for group travelers, expedition planners, and nomadic collectives organizing complex multi-destination trips, the aesthetic emphasizes calm efficiency, effortless wayfinding, and spatial clarity over novelty.

- **Design Philosophy:** Minimalist Utility meets Tactile Modernism. Whitespace is generous and functional, letting logistical data (itineraries, budgets, flight paths) breathe.
- **Atmosphere & Emotional Response:** Crisp, capable, collaborative, and anticipatory. The interface feels like a meticulously curated field notebook engineered into software.
- **Visual Tenets:**
  - Crisp hairline structural borders (`#E2E8F0`) that ground cards and modules without heavy shadow weight.
  - Deep obsidian text contrast ensuring effortless legibility in varied lighting environments.
  - Lush emerald botanical accents signaling action, momentum, and progression, accented by warm sunrise amber for real-time states and alerts.

## Colors

The palette balances clean slate architecture with vibrant alpine foliage and field-marking amber highlights.

- **Primary (`#059669` / `#10B981`):** Alpine Emerald. Reserved for high-priority calls to action, active tab indicators, settled debts, and positive travel milestones.
- **Secondary (`#F59E0B`):** Dawn Amber. Applied sparingly for transient states: pending group approvals, urgent schedule shifts, active flight delays, and pinned live reminders.
- **Tertiary (`#0F766E`):** Deep Spruce. Used for secondary metadata chips, map polygon accents, and data visualization anchors.
- **Neutrals & Surfaces:**
  - Base Canvas: `#F8FAFC` (Slate 50) creates an unglaring, readable ground.
  - Elevated Surface: `#FFFFFF` (Pure White) defines floating cards, panels, and modal trays.
  - Border Hairlines: `#E2E8F0` (Slate 200) sets crisp structure.
  - Text Primary: `#0F172A` (Slate 900) delivers near-print legibility.
  - Text Muted: `#64748B` (Slate 500) separates metadata and secondary itinerary tracks.

## Typography

Typography establishes strict visual hierarchy through the pairing of **Plus Jakarta Sans** for expressive, geometric headers and **Inter** for dense tabular data, expense ledgers, and body content.

- **Headlines:** Use Plus Jakarta Sans with tighter tracking (-0.02em) to render destination titles, trip balances, and section dividers with architectural confidence.
- **Body & Data:** Use Inter for itinerary descriptions, member chats, and settings. Numerical ledgers (splits, flight times, currency conversions) leverage tabular figures (`tnum`) to keep rows aligned across budget lists.
- **Mono Utility:** JetBrains Mono is designated specifically for booking confirmation codes, flight coordinates, invite tokens, and currency tickers.

## Layout & Spacing

The system runs on an 8pt layout grid within a 12-column adaptive fluid architecture.

- **Breakpoints:**
  - `Mobile` (< 768px): 4 columns, `1rem` margin, 1-column stacked flow. Map collapses into an interactive sticky sheet or drawer overlay.
  - `Tablet` (768px - 1024px): 8 columns, `1.5rem` margin, split 5/3 layout between itinerary and secondary ledger modules.
  - `Desktop` (> 1024px): 12 columns, max bounded container of 1440px with `3rem` canvas margins. Enables simultaneous multi-column visibility: persistent navigation, primary activity timeline, and pinned map/ledger sidebar.
- **Component Rhythm:** Interior padding on cards defaults to `space-md` (16px) or `space-lg` (24px) for expansive ledger dashboards. Element gaps within lists scale precisely from `space-xs` (4px between avatar tags) to `space-lg` (24px between itinerary date blocks).

## Elevation & Depth

Depth is established primarily through crisp boundary definitions (`#E2E8F0`) paired with subtle ambient diffusion rather than deep drop shadows.

- **Level 0 (Canvas):** Flat `#F8FAFC`.
- **Level 1 (Card Baseline):** `#FFFFFF` surface bounded by a continuous `1px solid #E2E8F0` border and a diffuse atmospheric drop: `box-shadow: 0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.02)`.
- **Level 2 (Active/Hover Cards & Popovers):** Used for interactive itinerary items, date pickers, and filter menus: `box-shadow: 0 4px 6px -1px rgba(15, 23, 42, 0.06), 0 2px 4px -2px rgba(15, 23, 42, 0.04)`, border darkens to `#CBD5E1`.
- **Level 3 (Modals & Overlays):** Used for expense creation forms and invite link sharing trays: `box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)`, framed with a frosted backdrop scrim: `rgba(15, 23, 42, 0.35)` with `backdrop-filter: blur(4px)`.
- **Map Surface Framing:** Interactive GIS map viewports feature an inset micro-shadow (`inset 0 2px 4px 0 rgba(15, 23, 42, 0.06)`) within their enclosing border to signal depth and interactivity beneath UI planes.

## Shapes

The interface employs a balanced `Rounded` language (Base: 8px / `0.5rem`, Containers: 16px / `1rem`). This avoids the toy-like nature of pill containers for informational panels while softening hard brutalist corners.

- **Control Radii (8px):** Buttons, inputs, search boxes, and dropdown menus utilize consistent `0.5rem` corner curves.
- **Container Radii (16px):** Trip summary cards, map frames, itinerary milestone blocks, and modal dialogs adopt `1rem` corner rounding.
- **Tags & Status Badges (Full / 9999px):** Member presence dots, flight status chips, and category tags (e.g., `Lodging`, `Trail`, `Split Pending`) retain full pill encapsulation for maximum shape differentiation from square inputs.

## Components

### Buttons
- **Primary:** Solid `#059669` emerald fill, `#FFFFFF` text, `0.5rem` radius, `h-10 px-4` sizing. Hover shifts to `#047857`. Focus ring: `2px` offset with `#10B981`.
- **Secondary / Subtle:** `#FFFFFF` background, `1px solid #E2E8F0`, `#0F172A` text. Hover shifts background to `#F1F5F9`.
- **Destructive / Alert:** Soft `#FEF2F2` background, `#DC2626` text, hairline `#FCA5A5` border.

### Chips & Badges
- **Status Amber:** `#FEF3C7` background, `#92400E` text for unsettled expenses or itinerary changes.
- **Status Green:** `#D1FAE5` background, `#065F46` text for confirmed bookings and settled balances.
- **Category Chips:** Transparent slate tint `#F1F5F9`, `#475569` text, fully rounded, icon prefix.

### Expense Split Ledger
- Structured tabular lists with alternating hover bands (`hover:bg-slate-50/80`).
- Avatar stack grouping who paid vs. who owes, accompanied by bold numerical differences (`+ $42.50` in emerald, `- $18.00` in slate).
- In-row micro-actions appear on hover: settle balance, re-split, or attach receipt.

### Input Fields & Copy Links
- Background: `#FFFFFF`, border: `1px solid #E2E8F0`, text: `#0F172A`.
- Focus state: Border color transitions to `#059669` with `0 0 0 3px rgba(5, 150, 105, 0.15)`.
- **Invite Link Bar:** Monospaced input with integrated trailing "Copy Link" action button and animated emerald tooltip verification ("Copied!").

### Map Integration Frame
- Map container encased in `1px solid #E2E8F0` with `1rem` corner rounding and relative positioning.
- Floating translucent map control pill (`bg-white/90 backdrop-blur border border-slate-200`) anchoring zoom, layer toggles (Terrain / Satellite), and active waypoint counters.