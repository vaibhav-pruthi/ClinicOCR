# components/layout – Documentation

## 1. Folder Overview
The `components/layout/` folder defines application-wide structural layout chrome shared across every page in **ClinicOCR**, ensuring consistent navigation, responsive mobile behavior, and clear configuration alerts.

---

## 2. Files Explanation

### app-shell.tsx

**Purpose:**
Provides the persistent application shell (`AppShell`) containing the sticky healthcare top bar, ClinicOCR branding, desktop and mobile navigation links, quick **"New Prescription"** CTA, optional environment setup warning banner, and centered `<main>` content container.

**Why is it needed?**
Every route (`/dashboard`, `/patients`, `/upload`, `/prescriptions`, and dynamic detail pages) shares the same navigation structure and active-route highlighting (`usePathname()`), plus non-intrusive clinic alerts whenever `DATABASE_URL` or `GEMINI_API_KEY` are missing.

**How does it work?**
- **Component Responsibility:** Global header, active-link navigation, environment setup banner, and responsive page container (`max-w-7xl`).
- **Props (`AppShellProps`):**
  - `children: React.ReactNode`
  - `databaseConfigured: boolean`
  - `geminiConfigured: boolean`
- **Hooks:** Uses `usePathname()` from `next/navigation` to determine active tab styling (`pathname === item.href || pathname.startsWith(item.href + "/")`).
- **Configuration (`navItems`):** Maps `/dashboard`, `/patients`, `/upload`, and `/prescriptions` to Lucide icons (`LayoutDashboard`, `Users`, `Upload`, `FileText`).
- **Rendering Logic:**
  - Sticky translucent header (`backdrop-blur`) with `<Stethoscope />` ClinicOCR logo linking to `/dashboard`.
  - Desktop nav (`hidden md:flex`) and compact horizontally scrollable mobile nav bar (`flex md:hidden`).
  - Header CTA linking to `/upload`.
  - Conditional amber banner when `!databaseConfigured || !geminiConfigured` informing users about local preview fallback or missing `GEMINI_API_KEY` in `.env.local`.
  - Centered `<main>` rendering `{children}`.

**Important Components:**
- `AppShell({ children, databaseConfigured, geminiConfigured }: AppShellProps)`

**Inputs and Outputs:**
- **Inputs:** `children` JSX nodes and server-checked boolean flags `databaseConfigured` and `geminiConfigured`.
- **Outputs:** Full-page responsive shell wrapping route views.

**Dependencies:**
- `react`
- `next/link` (`Link`)
- `next/navigation` (`usePathname`)
- `lucide-react` (`LayoutDashboard`, `Users`, `Upload`, `FileText`, `Stethoscope`, `AlertCircle`)
- `@/utils/cn` (`cn`)

**Integration:**
Mounted once at the root in `app/layout.tsx`, which supplies live flags from `getSystemStatus()`.

**Execution Flow:**
1. `RootLayout` checks `getSystemStatus()` on the server and passes props into `AppShell`.
2. `AppShell` calls `usePathname()` on render/navigation to highlight the active route across desktop and mobile bars.
3. Renders setup notice banner only if DB or Gemini env keys are missing, then renders the active page inside `<main>`.
