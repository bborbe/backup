# Backup Service Design System

This design system provides a comprehensive guide for creating professional, consistent, and accessible UI components for modern dark-themed applications.

## Color Palette

The dashboard uses the **house dark palette** shared by every local web UI — nine base tokens, declared once in `frontend/src/App.vue`. Do not invent colours; derive what you need from these.

```css
:root {
  color-scheme: dark;
  --bg: #111418;      /* page background */
  --panel: #1a1f26;   /* card / raised surface */
  --border: #2a3038;  /* hairlines and card edges */
  --text: #e8edf2;    /* primary text */
  --muted: #8b95a3;   /* labels, secondary metadata */
  --accent: #4f8cff;  /* interactive: buttons, links */
  --ok: #38c172;      /* healthy */
  --warn: #d08b5b;    /* warning */
  --err: #e55b5b;     /* critical / failure */
}
```

`color-scheme: dark` is load-bearing: it makes the browser render scrollbars and form controls dark too.

The status colours carry meaning — `--ok` / `--warn` / `--err` describe an outcome and are never used decoratively.

### Semantic tokens

Components use the semantic names below. Each is defined in terms of the base palette (`color-mix` for tints and hover shades), so changing a base token restyles the whole dashboard.

| Token | Built from | Used for |
|---|---|---|
| `--bg-primary` | `--bg` | Page background |
| `--bg-secondary` | `--bg` + `--panel` | Header |
| `--bg-tertiary` | `--panel` | Tiles, summary strip |
| `--bg-quaternary`, `--bg-hover`, `--bg-active` | `--panel` + `--border` | Hover and pressed surfaces |
| `--bg-selected` | `--accent` tint | Hover on the backup action |
| `--text-primary` | `--text` | Hostnames, counts |
| `--text-secondary`, `--text-muted` | `--muted` | Domains, dates, labels |
| `--border-primary`, `--border-secondary` | `--border` | Tile and strip edges |
| `--border-accent` | `--border` + `--muted` | Emphasised outline |
| `--status-success`, `--status-warning`, `--status-error` | `--ok`, `--warn`, `--err` | Status text, tile edge, distribution bar |
| `--status-*-bg`, `--status-*-border` | 12% / 40% tint of the status colour | Banner and message backgrounds |
| `--accent-primary` (+ `-hover`, `-active`) | `--accent` | Primary button |

## Dashboard Layout

- **Full width.** The page uses the whole viewport with `--spacing-xl` side padding; the header, summary strip, banner and tile grid share the same left and right edges.
- **Summary strip.** One panel: the host count on the left, the status filter on the right, and a distribution bar underneath.
- **Status filter.** A labelled row of pill buttons — All, Critical, Warning, Healthy — each with its host count. Exactly one is selected; the selected pill takes its status colour. The banner's "Show only these" selects Critical.
- **Attention banner.** Shown only while at least one host is critical. It states how many hosts are affected and, when they all stopped on the same day, says so.
- **Host tiles.** `repeat(auto-fill, minmax(330px, 1fr))`. A tile is one row: a 3px status-coloured left edge, the short hostname in bold with the domain muted, then the relative age and the calendar date. Critical hosts come first, then warning, then healthy; by name within each.
- **Status is shown once** — by the tile edge and the colour of the relative age. No separate dot or pill.
- **Actions are quiet.** Backup and cleanup are outline icon buttons with a tooltip and an `aria-label`. Cleanup turns red only on hover, so the destructive action is never the loudest thing on the page.

## Typography

### Font Family
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
```

### Font Scale
```css
/* Headers */
--font-size-h1: 1.5rem;         /* 24px - Main page titles */
--font-size-h2: 1.25rem;        /* 20px - Section headers */
--font-size-h3: 1.125rem;       /* 18px - Subsection headers */

/* Body Text */
--font-size-base: 1rem;         /* 16px - Default body text */
--font-size-sm: 0.875rem;       /* 14px - Secondary text */
--font-size-xs: 0.75rem;        /* 12px - Small text, captions */

/* Font Weights */
--font-weight-normal: 400;
--font-weight-medium: 500;
--font-weight-semibold: 600;
--font-weight-bold: 700;

/* Line Heights */
--line-height-tight: 1.2;
--line-height-normal: 1.5;
--line-height-relaxed: 1.6;
```

## Spacing System

### Base Unit: 8px
```css
--spacing-xs: 0.25rem;          /* 4px */
--spacing-sm: 0.5rem;           /* 8px */
--spacing-md: 1rem;             /* 16px */
--spacing-lg: 1.5rem;           /* 24px */
--spacing-xl: 2rem;             /* 32px */
--spacing-2xl: 3rem;            /* 48px */
--spacing-3xl: 4rem;            /* 64px */
```

### Component Spacing
```css
--card-padding: var(--spacing-md);     /* 16px */
--card-gap: var(--spacing-sm);         /* 8px */
--section-gap: var(--spacing-lg);      /* 24px */
--element-gap: var(--spacing-sm);      /* 8px */
```

## Border Radius
```css
--radius-sm: 0.25rem;           /* 4px - Small elements */
--radius-md: 0.375rem;          /* 6px - Cards, buttons */
--radius-lg: 0.5rem;            /* 8px - Large components */
--radius-xl: 1rem;              /* 16px - Modal, overlays */
```

## Shadows
```css
--shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.1);
--shadow-md: 0 4px 6px rgba(0, 0, 0, 0.1);
--shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);
--shadow-hover: 0 4px 12px rgba(0, 0, 0, 0.15);
```

## Transitions
```css
--transition-fast: 150ms ease-in-out;
--transition-normal: 250ms ease-in-out;
--transition-slow: 350ms ease-in-out;
```

## Component Guidelines

### Cards
- **Background**: `--bg-tertiary`
- **Border**: `1px solid --border-primary`
- **Border Radius**: `--radius-md`
- **Padding**: `--card-padding`
- **Hover**: Background transitions to `--bg-hover`

### Buttons
- **Primary**: Background `--accent-primary`, text `--text-inverse`
- **Secondary**: Background `--bg-tertiary`, text `--text-primary`, border `--border-primary`
- **Danger**: Background `--status-error`, text `--text-inverse`
- **Padding**: `8px 16px` (small), `12px 24px` (normal)
- **Border Radius**: `--radius-md`

### Status Indicators
- **Healthy**: `--ok` — backed up today
- **Warning**: `--warn` — last backup yesterday
- **Critical**: `--err` — last backup two or more days ago, or none at all
- Shown as the tile's left edge and the colour of the relative age; see Dashboard Layout

### Data Tables
- **Row Height**: 2.5rem for optimal density
- **Cell Padding**: 8px 16px for comfortable spacing
- **Typography**: Mixed font sizes for hierarchy (xs labels, sm values)
- **Colors**: Financial colors for positive/negative values

### Typography Hierarchy
1. **Primary Text**: Main content, hostnames, important labels
2. **Secondary Text**: Descriptions, timestamps, secondary information
3. **Muted Text**: Less important details, helper text

### Interactive States
- **Hover**: Subtle background color change, smooth transition
- **Focus**: Visible outline for accessibility
- **Active**: Slight press effect, darker background
- **Disabled**: Reduced opacity (0.5), no cursor interaction

## Accessibility Guidelines

- **Contrast Ratios**: Minimum 4.5:1 for normal text, 3:1 for large text
- **Focus Indicators**: Visible focus outlines on all interactive elements
- **Color Independence**: Information not conveyed by color alone
- **Touch Targets**: Minimum 44px for mobile interactions

## Grid System

- **Base Unit**: 8px grid system
- **Container Max Width**: No fixed max-width (fluid)
- **Grid Gaps**: Multiples of 8px (8px, 16px, 24px, 32px)
- **Breakpoints**:
  - Mobile: `< 768px`
  - Tablet: `768px - 1024px`
  - Desktop: `1024px - 1280px`
  - Large Desktop: `> 1280px`

## Implementation Notes

### CSS Custom Properties
All design tokens are implemented as CSS custom properties (CSS variables) for consistency and easy theming.

### Component Architecture
- Use design tokens consistently across all components
- Implement hover states and transitions for better UX
- Follow spacing system for consistent layouts
- Maintain accessibility standards

### Performance Considerations
- Use `transform` and `opacity` for animations
- Implement smooth transitions without janky effects
- Optimize for 60fps interactions

## Implementation Status

### ✅ Completed Features
- **Color System**: House dark palette (nine base tokens) with semantic tokens derived from it
- **Typography Hierarchy**: 8 font sizes, 4 weights, 3 line heights
- **8px Grid System**: Consistent spacing using 8px base unit
- **Data Table Design**: Professional dense layouts inspired by financial interfaces
- **Summary Strip**: Host count, a one-of-four status filter with counts, and a distribution bar
- **Financial Color Coding**: Green/red for positive/negative values
- **Micro-interactions**: Hover effects, transforms, and smooth animations
- **Professional Buttons**: 3D hover effects with slide animations
- **Responsive Grid**: Mobile-first grid system with breakpoints

### 🎨 Design System Features
- **House Palette**: Nine base colours; backgrounds, status and interactive tokens derive from them
- **Typography Scale**: 8 font sizes + 4 font weights + 3 line heights  
- **Spacing System**: 7 spacing variables + 10 grid variables following 8px grid
- **Border Radius**: 4 radius options for different component sizes
- **Shadows**: 4 shadow levels for depth and hierarchy
- **Transitions**: 3 transition speeds for consistent animations
- **Table Components**: Row heights, cell padding, and border styling

### 📱 Responsive Breakpoints
- Mobile: `< 768px`
- Tablet: `768px - 1024px` 
- Desktop: `1024px - 1280px`
- Large Desktop: `> 1280px`

### ✅ Validation Results
- **Build**: ✅ Successful compilation
- **TypeScript**: ✅ All type errors resolved
- **Linting**: ✅ Only style warnings (no errors)
- **Performance**: ✅ Optimized animations using transform/opacity