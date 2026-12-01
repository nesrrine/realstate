import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PropertiesFilters } from '@/components/properties/PropertiesFilters';
import { PropertiesList } from '@/components/properties/PropertiesList';
import { AiSearchBar } from '@/components/ai/ai-search-bar';

export const metadata: Metadata = {
  title: 'Tous nos biens | Le Portail Immobilier',
  description:
    'Appartements, villas, terrains, locaux commerciaux et fonds de commerce en vente et location. Filtrez par type, prix, surface et ville.',
};

/* ───────── Squelettes ───────── */

function FiltersSkeleton() {
  return <div className="h-14 animate-pulse rounded-xl bg-slate-100" aria-hidden />;
}

function ListSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-hidden
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          <div className="aspect-[4/3] animate-pulse bg-slate-100" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────── Page ───────── */

export default function BiensPage() {
  return (
    <main className="bg-slate-50">
      {/* ── Hero : titre + recherche IA ── */}
      <section className="relative overflow-hidden bg-slate-900">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(60rem 24rem at 85% -10%, rgba(37,99,235,.55), transparent 60%), radial-gradient(40rem 20rem at 0% 120%, rgba(56,189,248,.25), transparent 60%)',
          }}
          aria-hidden
        />
        <div className="container relative mx-auto px-4 pb-24 pt-12 sm:px-6 sm:pb-28 sm:pt-16">
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Trouvez le bien qui vous ressemble
          </h1>
          <p className="mt-3 max-w-xl text-base text-slate-300 sm:text-lg">
            Appartements, villas, terrains et locaux en vente et location à Tunis, l’Ariana et
            ailleurs.
          </p>

          <div className="mt-8 max-w-3xl rounded-2xl bg-white/10 p-2 ring-1 ring-white/20 backdrop-blur">
            <div className="rounded-xl bg-white p-2 shadow-lg">
              <AiSearchBar />
            </div>
          </div>
        </div>
      </section>

      {/* ── Filtres : barre flottante qui chevauche le hero, collante au scroll ── */}
      <div className="sticky top-0 z-30 -mt-10 px-4 sm:px-6">
        <div className="container mx-auto">
          <div className="rounded-2xl bg-white/95 p-3 shadow-xl shadow-slate-900/10 ring-1 ring-slate-200 backdrop-blur sm:p-4">
            <Suspense fallback={<FiltersSkeleton />}>
              <PropertiesFilters />
            </Suspense>
          </div>
        </div>
      </div>

      {/* ── Liste : 1 / 2 / 3 / 4 colonnes ── */}
      <section className="container mx-auto px-4 pb-20 pt-10 sm:px-6">
        <Suspense fallback={<ListSkeleton />}>
          <PropertiesList />
        </Suspense>
      </section>
    </main>
  );
}