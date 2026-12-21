import 'server-only';

// Server-side client for shop-api. Runs only in the Next.js server, which
// reaches the API over the internal network (a Kubernetes Service later).
// Types are hand-written for now; phase 3 generates them from shop-contracts.

export interface Variant {
  id: string;
  sku: string;
  size: string | null;
  colour: string | null;
  priceGrossPence: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: { name: string; slug: string };
  fromPriceGrossPence: number | null;
  currency: 'GBP';
  variants: Variant[];
}

export interface ProductPage {
  items: Product[];
  page: number;
  limit: number;
  total: number;
}

export type Result<T> = { ok: true; data: T } | { ok: false };

function apiBase(): string {
  const url = process.env.API_INTERNAL_URL;
  if (!url) throw new Error('API_INTERNAL_URL is not set');
  return url.replace(/\/$/, '');
}

export async function listProducts(limit = 12): Promise<Result<ProductPage>> {
  try {
    const res = await fetch(`${apiBase()}/api/products?limit=${limit}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return { ok: false };
    return { ok: true, data: (await res.json()) as ProductPage };
  } catch {
    // Network error or timeout: the page shows a friendly message instead.
    return { ok: false };
  }
}
