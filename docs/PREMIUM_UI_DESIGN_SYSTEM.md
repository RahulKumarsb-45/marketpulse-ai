# MarketPulse AI — Premium UI Design System

**Stack:** Next.js 15, React 19, Tailwind CSS (`darkMode: ['class']`), Lucide Icons  
**Design Direction:** Linear / Stripe / Vercel-inspired SaaS interface with dual Light & Dark semantic tokens.

---

## 1. Semantic Color Tokens (`frontend/src/app/globals.css` & `tailwind.config.ts`)

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Usage |
| --- | --- | --- | --- |
| `--background` | `216 33% 97%` | `222 36% 7%` | App canvas |
| `--surface` | `215 28% 94%` | `222 29% 13%` | Elevated subtle surfaces / user card |
| `--card` | `0 0% 100%` | `222 32% 10%` | Primary card & modal surface |
| `--foreground` | `222 47% 11%` | `210 38% 96%` | Primary ink |
| `--primary` | `221 83% 47%` | `217 91% 60%` | Primary CTA, active nav, focus ring |
| `--accent-violet` | `256 76% 58%` | `258 84% 68%` | Brand gradient accent & AI highlights |
| `--border` | `216 22% 88%` | `222 24% 19%` | 1px hairline dividers & card borders |
| `--chart-1..5` | Saturated high-contrast blue, violet, emerald, amber, rose | Luminous dark-calibrated equivalents | Charts & visual indicators |

---

## 2. Reusable UI Primitives (`frontend/src/components/ui/`)
- **`Card` (`card.tsx`):** `rounded-xl`, `shadow-soft`, `CardTitle` renders `<h2>` for accessible heading hierarchy (`h1 -> h2`).
- **`Button` (`button.tsx`):** `rounded-lg`, `active:scale-[0.99]`, `focus-visible:ring-2`, loading spinner support.
- **`Badge` (`badge.tsx`):** `default`, `secondary`, `outline`, `success`, `warning`, `destructive` with dark-mode contrast.
- **`Alert` & `ErrorState` (`alert.tsx`, `error-state.tsx`):** Theme-aware info, success, and error surfaces.
- **`Dialog` & `DropdownMenu` (`dialog.tsx`, `dropdown.tsx`):** `backdrop-blur-sm`, `shadow-elevated`, `animate-fade-in`.
- **`Skeleton` (`skeleton.tsx`):** Pulse loading placeholder respecting `prefers-reduced-motion`.
- **`ThemeToggle` (`theme-toggle.tsx`):** Compact icon switcher (headers) and segmented `Light / Dark / System` control (Settings).
