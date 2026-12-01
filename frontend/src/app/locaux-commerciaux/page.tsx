import { Metadata } from 'next';
import { Suspense } from 'react';
import { PropertiesFilters } from '@/components/properties/PropertiesFilters';
import { PropertiesList } from '@/components/properties/PropertiesList';
import { PublicPropertiesMap } from '@/components/properties/PublicPropertiesMap';

export const metadata: Metadata = {
  title: 'Locaux commerciaux à vendre et louer - Le Portail Immobilier',
  description: 'Découvrez nos locaux commerciaux à vendre et à louer : bureaux, commerces, entrepôts, fonds de commerce.',
};

export default function LocauxCommerciauxPage() {
  return (
    <div className="py-8 sm:py-12">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <span className="text-xs font-semibold uppercase tracking-wider text-orange-600">
            Locaux commerciaux
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
            Locaux commerciaux
          </h1>
          <p className="mt-2 text-slate-600">
            Découvrez notre sélection de locaux professionnels à vendre et à louer.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
          <aside className="lg:col-span-1">
            <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
              <PropertiesFilters defaultType="COMMERCIAL" />
            </Suspense>
          </aside>
          <main className="lg:col-span-3">
            <Suspense fallback={<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-100" />)}</div>}>
              <PropertiesList defaultType="COMMERCIAL" />
            </Suspense>
          </main>
        </div>

        <div className="mt-12">
          <PublicPropertiesMap />
        </div>
      </div>
    </div>
  );
}