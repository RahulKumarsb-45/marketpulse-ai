# MarketPulse AI — Dual-Theme Implementation Guide

## 1. Architecture
- **Tailwind Class Strategy:** `darkMode: ['class']` in `frontend/tailwind.config.ts`.
- **CSS Variables:** `:root` (Light) and `.dark` (Dark) in `frontend/src/app/globals.css`, plus `@media print` light-mode override and `@media (prefers-reduced-motion: reduce)`.
- **Zero-Flash Pre-Hydration Script (`frontend/src/app/layout.tsx`):**
  - Inline `<script>` in `<head>` reads `localStorage.getItem('mp_theme')` (`'light' | 'dark' | 'system'`) and applies `.dark` to `<html>` before first paint.
  - `suppressHydrationWarning` on `<html>` prevents React hydration mismatch.
- **Runtime Context (`frontend/src/features/theme/theme-context.tsx`):**
  - `ThemeProvider` and `useTheme()` manage `theme` preference, `resolvedTheme`, and `window.matchMedia('(prefers-color-scheme: dark)')` live updates.

## 2. Theme Switcher Locations
- **Public Header (`PublicShell`):** Compact icon toggle.
- **Auth Pages (`AuthLayoutCard`):** Top-right compact toggle.
- **Authenticated App Header (`AppShell`):** Desktop top utility bar & mobile header compact toggle.
- **Account Settings (`/settings`):** Full 3-way segmented control (`Light`, `Dark`, `System`).
