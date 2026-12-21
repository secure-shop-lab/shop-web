# shop-web

Storefront and admin UI for the shop. Next.js 16 (App Router), React 19, Tailwind CSS 4.

Pages render on the server and call `shop-api` over the internal network. The browser never needs the API's internal address.

## Configuration

| Variable | Purpose |
| --- | --- |
| `API_INTERNAL_URL` | Base URL the Next.js server uses to reach `shop-api`, e.g. `http://shop-api:3000`. Server-side only. |

## Run locally

The simplest way is the Docker Compose stack in `shop-deploy`. To run this service directly, with `shop-api` already running on port 3000:

```sh
npm ci
API_INTERNAL_URL=http://localhost:3000 npm run dev
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build (standalone output) |
| `npm test` | Unit tests (Node test runner) |
| `npm run lint` | Type check |

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Home page: newest products with prices including VAT |
| `/healthz` | Liveness probe; does not call the API |

## Security notes

- A strict Content-Security-Policy with a fresh nonce per request is set in `proxy.ts`. Scripts run only with that nonce; `unsafe-eval` is allowed in development only.
- Fixed security headers (`X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and others) are set in `next.config.ts`; `X-Powered-By` is off.
- `lib/api.ts` imports `server-only`, so the API client can never be bundled into browser code.
- API calls time out after 2 seconds and the page shows a friendly message instead of an error.
- The container is distroless and runs as non-root. With a read-only root filesystem (phase 7), mount a writable volume at `/app/.next/cache`.
