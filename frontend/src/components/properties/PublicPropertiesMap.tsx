'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { Map as MapIcon } from 'lucide-react';

import { publicService } from '@/services/public.service';

const MultiPropertyMapDynamic = dynamic(
  () => import('@/components/maps/MultiPropertyMapDynamic'),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex items-center justify-center bg-muted rounded-lg"
        style={{ height: '520px' }}
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Chargement de la carte…</p>
        </div>
      </div>
    ),
  },
);

export function PublicPropertiesMap() {
  const { data, isLoading } = useQuery({
    queryKey: ['public', 'properties', 'map'],
    queryFn: () => publicService.getProperties({ page: 1, limit: 100 }),
    staleTime: 5 * 60_000,
  });

  const properties = useMemo(
    () =>
      (data?.data ?? [])
        .filter((p) => p.latitude != null && p.longitude != null)
        .map((p) => ({
          id: p.id,
          title: p.title,
          address: p.address,
          city: p.city,
          district: p.district ?? undefined,
          latitude: Number(p.latitude),
          longitude: Number(p.longitude),
          price: Number(p.price),
          transactionType: p.transactionType,
        })),
    [data],
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
          <MapIcon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Tous nos biens par zone
          </h2>
          <p className="text-sm text-slate-500">
            Localisation de l&apos;ensemble de nos biens, regroupés par ville et quartier.
          </p>
        </div>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div
            className="flex items-center justify-center rounded-xl bg-muted"
            style={{ height: '520px' }}
          >
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : properties.length === 0 ? (
          <div
            className="flex items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground"
            style={{ height: '520px' }}
          >
            Aucun bien géolocalisé pour le moment.
          </div>
        ) : (
          <MultiPropertyMapDynamic
            properties={properties}
            height="520px"
            linkBase="/biens"
            approximate
          />
        )}
      </div>
    </section>
  );
}