# Faceplace — Anatomy Map (Facebook-web-inspired, fictional brand)

Studied from Facebook web desktop anatomy (generic layout patterns only; no copied assets/logos).

## Layout regions (desktop ≥1100px)
- **Top nav (fixed, 56px):** white bar, subtle bottom border/shadow. Left: logo mark + circular search pill. Center: 5 large icon tabs (Home, Watch, Marketplace, Groups, Events) ~112px wide each, active = accent icon + 3px bottom bar. Right: icon buttons (Menu grid, Messenger, Bell with badge, avatar).
- **Left rail (fixed, 300px, scrolls independently):** shortcut rows 44px: avatar+name, Friends, Memories, Saved, Groups, Watch, Marketplace, Events, See more. Hover = light gray rounded rect.
- **Center column (max-width 590px, centered):** stories row (4-5 cards 112×200), composer card, feed post cards. Cards: white, radius 8px, border + soft shadow, 12px padding, 12px gaps.
- **Right rail (fixed, 320px, scrolls):** Sponsored cards, Birthdays panel, Contacts list (avatar 36px + name + presence dot), group conversations.
- **Background:** light gray `#f0f2f5`-equivalent token; separation by card lightness + border, not heavy shadows.

## Typography
- System sans stack (Segoe UI / Helvetica / Arial-like): `-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`.
- Scale: 12 (meta), 13 (secondary), 15 (body/post text), 17 (names), 20 (page titles), 24 (logo wordmark).
- Weights: 400 body, 600 names/buttons, 700 headings. Line-height 1.33 body.

## Color tokens (light theme, Facebook-like relationships, own values)
- `--bg-app: #f0f2f5`, `--bg-panel: #ffffff`, `--bg-hover: #f2f2f2`, `--bg-active: #e7f3ff`
- `--text-primary: #050505`, `--text-secondary: #65676b`, `--text-muted: #8a8d91`
- `--border-subtle: #dddfe2`, `--accent: #0866ff` (blue), `--accent-hover: #0757d6`
- `--danger: #e41e3f`, `--success: #31a24c`
- Reaction colors: like blue, love red/pink, haha yellow, wow yellow, sad blue-gray.

## Components & density
- Post card: header (avatar 40, name 15/600, meta 13 secondary, ··· menu), body text 15, optional gradient media block (radius 8), counts row 13 secondary, action bar (Like/Comment/Share, 36px rows, hover gray), comment composer (avatar 32 + pill input).
- Buttons: primary blue pill/rounded-6, secondary gray `#e4e6eb`, ghost transparent.
- Inputs: pill search `#f0f2f5` bg; composer pill `#f0f2f5`.
- Avatars: circles; initials fallback with deterministic hue.
- Menus/modals: white, radius 8, shadow `0 12px 28px rgba(0,0,0,.2)`, 8px padding rows 36-44px.
- Badges: red `#e41e3f` count pill on bell/messenger.

## Iconography
Inline SVG, 24px grid, stroke ~1.8, rounded caps, `currentColor`. Nav icons 28px filled-style paths drawn generically (house, play-TV, storefront, people, calendar). No emoji as UI icons; emoji only inside fictional post/message content.

## Motion
120–180ms ease-out opacity/background/transform; hover one token step; active nav underline; modal fade+scale .98→1. `prefers-reduced-motion` collapses to fade.

## Responsive
- ≥1100px: both rails visible.
- 768–1099px: right rail hidden; left rail icon-only 72px.
- <768px: single pane, left rail hidden (bottom nav bar), center full width, touch targets ≥40px.

## Brand
**Faceplace** — simple geometric SVG mark (rounded square + "f"-like abstract arc, own drawing), wordmark "faceplace" lowercase 700. Disclaimer in README/footer: independent reference, not affiliated with Facebook/Meta.
