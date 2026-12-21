import { connection } from 'next/server';
import { listProducts } from '@/lib/api';
import { formatGbp } from '@/lib/money';

export default async function HomePage() {
  // Render per request: products change, and the CSP nonce must be fresh.
  await connection();
  const result = await listProducts();

  return (
    <>
      <section className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight">New in</h1>
        <p className="mt-2 text-stone-600">Well-made things for everyday use.</p>
      </section>

      {!result.ok ? (
        <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
          Products are unavailable right now. Please try again in a moment.
        </p>
      ) : result.data.items.length === 0 ? (
        <p className="text-stone-600">No products yet.</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {result.data.items.map((p) => (
            <li key={p.id} className="flex flex-col rounded-xl border border-stone-200 bg-white p-5">
              <div aria-hidden="true" className="mb-4 aspect-square rounded-lg bg-stone-100" />
              <p className="text-xs uppercase tracking-wide text-stone-500">{p.category.name}</p>
              <h2 className="mt-1 font-medium">{p.name}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-stone-600">{p.description}</p>
              <p className="mt-auto pt-4 font-semibold">
                {p.fromPriceGrossPence === null
                  ? 'Unavailable'
                  : `${p.variants.length > 1 ? 'From ' : ''}${formatGbp(p.fromPriceGrossPence)}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
