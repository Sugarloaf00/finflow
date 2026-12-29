# FinFlow design system (DESIGN.md)

Every landing page, ad creative, email template, and UI update must follow this visual specification. Do not substitute generic SaaS dark-blue gradients, sterile stock photos, or neon cyber badges.

## Color tokens (exact values from `src/index.css`)

### Light mode (default heirloom botanical parchment)
- Canvas background: `#fbf7ee` (`--rv-canvas`)
- Secondary parchment surface: `#f5eee0` (`--rv-surface`)
- Elevated card surface: `#fffdf8` (`--rv-surface-elevated`)
- Primary ink: `#23211d` (`--rv-ink`)
- Muted ink: `#6f675b` (`--rv-ink-muted`)
- Champagne gold card border: `#d4bf98` (`--rv-border`)
- Soft hairline divider: `rgba(180, 152, 108, 0.34)` (`--rv-hairline`)

### South African brand accents
- Fynbos emerald (primary buttons and positive growth): `#1f513f` (`--rv-green`), soft tint `#e2efe7`
- Krugerrand ochre gold (button arrow badges and highlights): `#dda234` / `#e4a93c` (`--rv-gold`), soft tint `#f9efd8`
- Atlantic dusty blue (TFSA and multi-currency accents): `#2b629e` (`--rv-blue`), soft tint `#e2ecf6`
- King Protea rose (spending bars and floral warmth): `#d65572` (`--rv-rose`)
- Alert terracotta red (over-limit warnings): `#c94a4a` (`--rv-red`), soft tint `#f8e5e6`

### Dark mode (deep fynbos slate)
- Canvas: `#121714`
- Surface: `#18201b`
- Elevated card: `#1e2822`
- Ink: `#f5efe4`, muted `#a69e8e`, border `#5e513a`

## Typography

- **Display and headings:** `Plus Jakarta Sans` (`.font-display`), weight `600` or `700` (never `font-black`), sentence case, `text-wrap: balance`.
- **Body copy:** `DM Sans`, weight `400` or `500`, `text-wrap: pretty`, generous line height (`1.5` to `1.65`).
- **Numbers, Rand amounts, and dates:** `JetBrains Mono` (`.font-mono-num`) with `tabular-nums` so columns align cleanly.

## Signature FinFlow card frames (use these, not generic shadows)

- **Standard card:** `.rv-bezel-shell` + `.rv-bezel-core` (warm double-bezel parchment frame with `#d4bf98` border).
- **Editorial botanical feature card:** `.rv-parchment-double-frame` + `.rv-parchment-double-inner` (fine double-hairline botanical parchment).
- **Heritage highlight card:** `.rv-ndebele-triangle-outer` + `.rv-ndebele-triangle-band` + `.rv-ndebele-triangle-inner` (traditional Ndebele triangle beadwork frame).
- **Subtle inset panel:** `.rv-woven-inset` or `.rv-dashed-parchment`.
- **Primary pill button:** Solid `#1f513f` fill, `#fffdf8` text, `1px solid #c9aa72` border, circular `#e4a93c` right-hand arrow badge.

## Approved artwork and brand assets

- **Brand emblem (untouched):** `src/assets/images/finflow_brand_logo.png` (Soaring Sunbird with ascending stock bars). Place once in the header and once in the footer. Never duplicate the logo inside the hero.
- **Hero horizon:** `src/assets/images/finflow_sa_mountain_horizon.webp` (Table Mountain watercolor horizon, LCP image with `fetchPriority="high"`).
- **Editorial coastal vignette:** `src/assets/images/landing_cape_botanical_vignette.webp` (African penguin on Cape boulders, Ndebele basket, King Proteas, Bird of Paradise, Malachite Sunbird on `#FAF6ED` parchment).
- **Feature watercolors:** `category_sugarbird_basket.webp`, `goals_penguins_signpost.webp`, `sunbird_branch_vignette.png`, `penguin_protea_vignette.png`, `protea_corner_sprig.png`, `header_botanical_garland.png`.
- **Real SA bank logos (512px official icons):** `src/assets/banks/{fnb,capitec,standard,absa,nedbank,discovery,tymebank,easyequities}.png` via `BankBadgeIcon`.
- **Mzansi Wildlife Squad avatars:** `src/assets/images/avatars/` (Timon Meerkat, Ziggy Zebra, Pebbles Penguin, Bokkie Springbok, Kiki Sugarbird, Simba Leopard, Thandi Blue Crane, Nala Strelitzia, Zuri Protea).

## Visual rules and hard bans

1. **Zero AI dark-box bolt-ons:** Keep security, pricing, and feature cards on FinFlow's warm parchment system instead of dropping random dark emerald or slate SaaS cards onto a light page.
2. **Zero icon-in-box bullet grids:** Replace generic rounded-square icons next to 3 marketing blurbs with real interactive FinFlow UI previews, clean ledger rows, or watercolor vignettes.
3. **Zero background gradients:** Backgrounds stay flat `#fbf7ee` / `#f5eee0` / `#fffdf8` parchment. Depth comes from botanical watercolor edges, Ndebele bead strips, and double-bezel hairlines.
4. **Compositor motion only:** Animate `transform` and `opacity` with `cubic-bezier(0.22, 1, 0.36, 1)`. Always respect `prefers-reduced-motion`.
5. **Mobile first at 390px:** Zero horizontal overflow; primary headline, real SA bank logos, and single primary CTA must be visible on the first mobile screen.
