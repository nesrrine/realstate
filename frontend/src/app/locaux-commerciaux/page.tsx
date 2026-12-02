import { Metadata } from 'next';
import { Suspense } from 'react';
import { PropertiesFilters } from '@/components/properties/PropertiesFilters';
import { PropertiesList } from '@/components/properties/PropertiesList';
import { PublicPropertiesMap } from '@/components/properties/PublicPropertiesMap';
import { AiSearchBar } from '@/components/ai/ai-search-bar';

export const metadata: Metadata = {
  title: 'Locaux commerciaux à vendre et louer - Le Portail Immobilier',
  description: 'Découvrez nos locaux commerciaux à vendre et à louer : bureaux, commerces, entrepôts, fonds de commerce.',
};

function FiltersSkeleton() {
  return <div className="h-24 animate-pulse rounded-2xl bg-slate-100" aria-hidden />;
}

function ListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-slate-100" />
      ))}
    </div>
  );
}

export default function LocauxCommerciauxPage() {
  return (
    <section className="py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6">
        <header>
          <span className="text-xs font-semibold uppercase tracking-wider text-orange-600">
            Locaux commerciaux
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
            Locaux commerciaux
          </h1>
          <p className="mt-2 text-slate-600">
            Découvrez notre sélection de locaux professionnels à vendre et à louer.
          </p>
        </header>

        <div className="mt-8 space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-6">
          <AiSearchBar />
          <Suspense fallback={<FiltersSkeleton />}>
            <PropertiesFilters defaultType="COMMERCIAL" />
          </Suspense>
        </div>

        <div className="mt-10">
          <Suspense fallback={<ListSkeleton />}>
            <PropertiesList defaultType="COMMERCIAL" />
          </Suspense>
        </div>

        <div className="mt-12">
          <PublicPropertiesMap />
        </div>
      </div>
    </section>
  );
}