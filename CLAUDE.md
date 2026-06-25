# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A Taobao-clone e-commerce frontend built with Vue 3 + TypeScript + Vite. The app serves three user roles from a single SPA: customers (`/`), merchants (`/merchant`), and operators/admins (`/admin`). It is a course final project, so the code favors completeness over production polish — there is a heavy layer of defensive response-shape normalization in the API modules to tolerate an unreliable backend.

## Commands

Package manager is **pnpm** (lockfile is `pnpm-lock.yaml`).

```bash
pnpm install          # install deps
pnpm dev              # vite dev server (proxies /api and /oss to backend)
pnpm build            # vue-tsc -b && vite build (type-check + production build)
pnpm preview          # serve the built output locally
```

There are no test, lint, or format scripts configured. `tsconfig` is strict (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedSideEffectImports`); the type check runs implicitly as part of `pnpm build`.

## Environment / Backend Wiring

The dev server proxies two prefixes (`vite.config.ts`):
- `/api` → `http://47.118.20.132:8085` (backend)
- `/oss` → `https://taobao-hqh.oss-cn-beijing.aliyuncs.com` (Aliyun OSS bucket)

Base URLs come from env vars read in `src/api/config.ts`:
- `VITE_API_BASE_URL` — defaults to empty string (relies on Vite proxy)
- `VITE_IMAGE_BASE_URL` — base for relative image paths returned by backend

There is no `.env` file checked in; create one locally if the backend or OSS endpoints change. The `shop` store (`src/stores/shop.ts`) rewrites Aliyun OSS absolute URLs to the `/oss` proxy path to dodge CORS.

## Architecture

### Routing & auth (`src/router/index.ts`)
- Three route trees: user-facing (`/home`, `/product/:id`, `/cart`, `/checkout`, `/profile/*`, `/login`, `/register`), merchant (`/merchant/*` with a `MerchantLayout`), admin (`/admin/*` with an `AdminLayout`).
- `meta.requiresAuth` gates user routes; the global `beforeEach` guard redirects unauthenticated users to `/login`.
- Role-based redirects are handled in the same guard by reading `userStore.userType`:
  - `merchant` users hitting a non-merchant page are bounced to `/merchant/dashboard` (with exceptions for login/register pages).
  - `operator` users are bounced to `/admin/dashboard` similarly.
  - A `customer` who lands on `/merchant` or `/admin` is sent to `/home`.
- A disabled, commented-out admin-only guard sits below the active one — it shows the older admin-token/role check; do not delete without confirming the active guard covers all cases.

### State (`src/stores/`)
Pinia stores, all using the options API style:
- `user.ts` — auth state. `token` is persisted in `localStorage` under `authToken`; `userInfo` is persisted as JSON. Exposes `isLoggedIn`, `username`, `userType`, plus `fetchUserInfo`, `updateUserInfo`, `loadFromLocalStorage`, `clearToken`.
- `cartCheckout.ts` — holds products selected for checkout (the bridge from `Cart.vue` → `Checkout.vue`).
- `shop.ts` — current merchant's shop info + statistics. Has getters for shop status (`normal` / `closed` / `auditing`) and a `shopLogoUrl` getter that converts absolute OSS URLs to the local proxy.

`App.vue` shows the top/bottom `ElTabBar` only on user-facing routes (`!startsWith('/merchant') && !startsWith('/admin')`); the merchant and admin layouts supply their own chrome.

### API layer (`src/api/`)
- `request.ts` — axios instance with interceptors. Reads `authToken` from localStorage and adds `Authorization: Bearer ...`. On 401 it clears auth and forces a hard redirect to `/login`. Response interceptor unwraps `res.code !== 200` into a rejected promise.
- `modules/` — one file per domain: `user`, `product`, `cart`, `order`, `address`, `shop`, `merchant-product`, `merchant-order`, `oss-upload`, `admin`. Each exports plain functions returning `Promise<...>`.
- `index.ts` — re-exports `userAPI`, `productAPI`, `cartAPI`, `adminAPI` as a barrel. **Note: this barrel is incomplete** — most modules (shop, order, address, merchant-product, merchant-order, oss-upload) are imported directly via `@/api/modules/<name>`, not through the barrel. Add new modules directly via path import to match the prevailing style.
- The admin module (`admin.ts`) is the most defensive: it wraps every call with `console.group` logging, checks `code === 200 || 0`, validates required fields, and falls back to safe defaults (empty lists, default user objects, mock success responses) when the backend returns garbage or "接口不存在". This is intentional given the unreliable backend; preserve the pattern when extending admin endpoints.

### Types (`src/types/`)
Mirrors the `api/modules/` structure: one folder per domain (`user`, `product`, `cart`, `order`, `address`, `shop`, `admin`, `common`). `api.d.ts` re-exports a subset. Use `interface` for object shapes and string-literal unions for enums (e.g. `userType: 'operator' | 'merchant' | 'customer' | 'visitor'`, `status: 'on_sale' | 'off_sale'`).

### Views (`src/views/`)
Organized by role subfolder: `auth/`, `cart/`, `checkout/`, `home/`, `product/`, `profile/`, `merchant/`, `admin/`. Merchant and admin each have a `*Layout.vue` with header + sidebar; the rest are content pages. Components in `src/components/` are shared (`ElTabBar`, `AddressEditor`).

## Conventions Specific to This Project

- `tsconfig.app.json` excludes `src/components/HelloWorld.vue` (stale Vite template file still present in repo, don't re-add).
- The Vite template files in `public/` (`vite.svg`, `vue.svg`) and the `image1–5.png` placeholders in `src/assets/` and `public/images/` are legacy. The home carousel actually loads `/images/image1.png` through `image5.png` from `public/`.
- Styling is SCSS with `<style scoped lang="scss">` and Element Plus. Theme overrides live in `src/styles/element-theme.css`; reset in `src/styles/reset.css`.
- `App.vue` and `main.ts` use `@ts-ignore` on a few Element Plus / vue-router imports — these are workaround comments for missing types, not bugs to "fix".
- The backend path conventions are inconsistent (`/api/admin/...` vs `/api/user/...` vs `/api/shop/...` vs `/api/product/...` vs `/api/cart/...` vs `/api/order/...` vs `/api/address/...` vs `/api/oss/...`). When adding a new endpoint, follow the prefix the matching existing module uses.
- There are no automated tests. The README explicitly notes Vitest + Cypress as future work — do not invent test infrastructure without asking.

## Backend Companion

The matching backend lives in a separate repo at `E:\JavaCode\taobao` and has its own detailed `CLAUDE.md` — read that first for backend architecture, layered package structure, and cross-cutting patterns. Only the facts below matter from the frontend's perspective:

- **Stack** — Spring Boot 3.1.0, Java 17, Maven. Server runs on `http://localhost:8085` with `server.servlet.context-path: /api`, so the Vite proxy in `vite.config.ts` (`/api` → `47.118.20.132:8085`) is correct.
- **Response envelope** — `Result<T>` with fields `code` / `msg` / `data` (note: `msg`, NOT `message`). Codes mirror HTTP (200/400/401/403/404/500). The frontend's interceptor checks `res.code !== 200`; some admin responses may also use `code: 0` for success, which the admin module's defensive wrappers already accept.
- **JWT auth** — `TokenInterceptor` reads JWT from the `token` header (falls back to `Authorization: Bearer <token>`). The frontend's `request.ts` already sets `Authorization: Bearer <token>` from `localStorage.authToken`, which is what the interceptor expects.
- **Public (no-auth) paths** — `/user/login`, `/user/register`, `/error`, `/user/avatar/**`, `/upload`, `/product/home/list`. The home product list being public is why `Home.vue` can load without a session.
- **Database** — remote shared MySQL at `47.118.20.132:3306/taobao_system` (`taobao` user). Schema/seed data are not in either repo; coordinate with whoever owns that instance.
- **Aliyun OSS** — bucket `taobao-hqh` in `cn-beijing`, files stored at `yyyy/MM/<uuid>.<ext>`. The backend returns full public URLs; the frontend's `shop` store rewrites these to `/oss/...` to avoid CORS via the Vite proxy.
- **Status string enums (must match exactly)** —
  - `userType`: `operator` | `merchant` | `customer` | `visitor` (frontend enforces this in `RegisterParams`)
  - user `status`: `active` | `inactive` | `locked` (new merchants register as `locked`, then `AdminController.auditMerchant` flips them to `active`)
  - shop `status`: `normal` | `closed` | `auditing` (mirrored in `shop` store getters)
  - order `status`: `pending` | `paid` | `shipped` | `completed` | `cancelled`
  - product `status`: `on_sale` | `off_sale` (used in `AddProductParams`, `AddSkuParams`, etc.)
- **Backend route prefixes** (for matching the frontend's `api/modules/*.ts`) — `/user` (auth + profile), `/user/address`, `/admin` (admin-only), `/shop` (merchant self-service), `/product` (catalog + SKU), `/order`, `/cart`, `/upload`. The admin module's defensive code also exists because the backend is known to occasionally return "接口不存在" for endpoints referenced in `admin_api_docs.md`.
