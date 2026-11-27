# app – Documentation

## 1. Folder Overview
The `app/` folder is the **Next.js 15 App Router** entry point for **ClinicOCR**. It defines global CSS theme tokens (`globals.css`), the shared root document layout (`layout.tsx`), the entry redirect (`page.tsx`), all route segments (`/dashboard`, `/patients`, `/patients/[id]`, `/upload`, `/prescriptions`, `/prescriptions/[id]`), loading skeleton UIs (`loading.tsx`), and REST API route handlers (`api/`).

---

## 2. Files Explanation

### globals.css

**Purpose:**
Imports Tailwind CSS layers (`@tailwind base`, `@tailwind components`, `@tailwind utilities`) and defines CSS custom properties (HSL design tokens) implementing ClinicOCR's light healthcare blue theme.

**Why is it needed?**
All shadcn/ui-inspired components (`components/ui/*`) and pages style backgrounds, borders, inputs, focus rings, cards, and primary healthcare accents using semantic Tailwind tokens mapped in `tailwind.config.ts`. Defining them in `:root` guarantees visual consistency across the app.

**How does it work?**
Declares HSL variable triplets on `:root` (`--background`, `--foreground`, `--card`, `--primary: 211 90% 45%`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--radius: 0.75rem`) inside `@layer base`, applies `border-border` globally, and sets `bg-background text-foreground antialiased` plus OpenType ligature features (`font-feature-settings: "rlig" 1, "calt" 1`) on `body`.

**Important Sections / Rules:**
- `:root` HSL theme variables (healthcare blue primary `#0b6fe0`-range hue `211`, soft slate background `210 33% 98%`, crisp white cards).
- Base typography and border reset (`*`, `body`).

**Inputs and Outputs:**
- **Inputs:** None (static stylesheet).
- **Outputs:** Compiled CSS custom properties consumed by Tailwind CSS and all React components.

**Dependencies:**
- Tailwind CSS (`@tailwind` directives)
- Consumed by `app/layout.tsx` (`import "./globals.css"`).

**Integration:**
Works in tandem with `tailwind.config.ts`, which maps `hsl(var(--...))` variables to utility classes like `bg-primary`, `text-muted-foreground`, `bg-card`, and `rounded-xl`.

**Execution Flow:**
1. Imported once by `app/layout.tsx`.
2. Processed by PostCSS (`postcss.config.mjs`) + Tailwind CSS during build/dev.
3. CSS variables hydrate the browser root before any route renders.

---

### layout.tsx

**Purpose:**
Defines the root Server Component wrapper (`RootLayout`) for every page in ClinicOCR, configuring HTML metadata, system typography, environment status checks, top navigation shell (`AppShell`), and global toast notifications (`Toaster`).

**Why is it needed?**
Every route needs consistent header navigation, setup notice banners when database/API keys are missing, and a global toast container (`sonner`) for Server Action and API feedback without repeating boilerplate per page.

**How does it work?**
Exports `metadata` (`title`, `description`) and `export const dynamic = "force-dynamic"` so `getSystemStatus()` reads live `process.env` state on each server request rather than caching stale build-time env values. Wraps `children` inside `<AppShell>` and renders `<Toaster richColors position="top-right" />`. Uses Tailwind's built-in `font-sans` class on `<body>` instead of network-fetched Google Fonts so offline/sandboxed builds always succeed cleanly.

**Important Functions / Components / Exports:**
- `metadata` (`Metadata`): Page title `"ClinicOCR — Medical Document Intelligence"` and platform description.
- `dynamic = "force-dynamic"`: Ensures live runtime `DATABASE_URL` and `GEMINI_API_KEY` environment detection.
- `RootLayout({ children })`: Server Component computing `status = getSystemStatus()` and rendering `<html lang="en"><body><AppShell ...>{children}</AppShell><Toaster ... /></body></html>`.

**Inputs and Outputs:**
- **Inputs:** `children: React.ReactNode`, server environment variables via `getSystemStatus()`.
- **Outputs:** Root HTML document shell containing header navigation, setup warning banner (if applicable), route content, and toast portal.

**Dependencies:**
- `next` (`type Metadata`)
- `sonner` (`Toaster`)
- `@/components/layout/app-shell` (`AppShell`)
- `@/lib/data` (`getSystemStatus`)
- `./globals.css`

**Integration:**
Wraps every App Router page in `app/` and passes `databaseConfigured` and `geminiConfigured` booleans down to `AppShell`.

**Execution Flow:**
1. Request arrives for any App Router route.
2. `RootLayout` calls `getSystemStatus()` synchronously on the server.
3. Renders `AppShell` with live environment flags around the matched page segment (`children`).
4. Mounts Sonner `<Toaster />` at top-right for client-side notifications.

---

### page.tsx

**Purpose:**
Handles the root URL (`/`) by immediately issuing a server-side Next.js redirect to `/dashboard`.

**Why is it needed?**
Clinicians opening the application root should land directly on the operational Clinic Dashboard rather than an extra landing splash screen.

**How does it work?**
Calls `redirect("/dashboard")` from `next/navigation` inside the default `HomePage` component.

**Important Components:**
- `HomePage()`: Invokes `redirect("/dashboard")`.

**Inputs and Outputs:**
- **Inputs:** Incoming `GET /` request.
- **Outputs:** Next.js navigation redirect to `/dashboard`.

**Dependencies:**
- `next/navigation` (`redirect`)

**Integration:**
Routes `/` directly into `app/dashboard/page.tsx`.

**Execution Flow:**
1. User navigates to `/`.
2. `HomePage` invokes `redirect("/dashboard")`.
3. Browser/Next.js router loads `/dashboard`.
