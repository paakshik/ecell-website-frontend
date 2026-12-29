# E-Cell NIT Silchar — Frontend

Next.js 15 website for the Entrepreneurship Cell, NIT Silchar.

## Getting started

```bash
pnpm install
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://localhost:4100
pnpm dev
```

The app runs on `http://localhost:3000`.

## Scripts

- `pnpm dev` — start the dev server
- `pnpm build` — production build
- `pnpm typecheck` — TypeScript check
- `pnpm lint` — ESLint

## Admin panel

The admin panel lives under `/admin` and is restricted to `ADMIN` and `SUPERADMIN` roles.

### Features

- Dashboard with analytics and CSV export (users, applications, team).
- User management with role changes and department assignment.
- Team management with add, edit, delete, status toggle, and CSV export.
- Blog management with approval workflow and pending badge.
- Email campaigns with audience filters, preview, test send, retry, and cancel.
- Contact messages with unread badge and reply.
- Recruitment applications view with detail page.
- Webinars management; new webinars default to `DRAFT`.
- Modules management.
- Collapsible sidebar with cookie-persisted state.
- Mobile responsive navigation with hamburger menu.

### Recent upgrades

- Admin route matching and token handling use the backend API only.
- Refresh-token guards prevent duplicate refresh calls.
- Email preview is sanitized with DOMPurify.
- Before sending a campaign, the preview recipient count is re-checked.
- CSV downloads use a shared helper with formula-injection protection.
- Role changes clear team fields in the UI.
- Team page uses a confirm dialog for destructive actions.
- Sidebar state is stored in a cookie.
- New webinars default to `DRAFT`.
- The department field was removed from the signup form.
- Admin pages redesigned with a dark theme, badges, and responsive layout.

## Environment

- `NEXT_PUBLIC_API_URL` — backend base URL (default `http://localhost:4000`).
