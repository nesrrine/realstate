'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  // La carte (Leaflet + 100 biens) n'est montée et chargée que lorsqu'elle
  // approche du viewport : allège le chargement initial de la page /biens.
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  const { data, isLoading } = useQuery({
    queryKey: ['public', 'properties', 'map'],
    queryFn: () => publicService.getProperties({ page: 1, limit: 50 }),
    staleTime: 10 * 60_000,
    enabled: visible,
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

  const zoneCount = new Set(
    properties.map((p) => (p.district ? `${p.city} · ${p.district}` : p.city)),
  ).size;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-white to-blue-50/40 shadow-sm">
      {/* Barre d'accent */}
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-500" />

      <div className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <MapIcon className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Tous nos biens par zone
              </h2>
              <p className="text-sm text-slate-500">
                Localisation approximative de nos biens, regroupés par ville et quartier.
              </p>
            </div>
          </div>

          {!isLoading && properties.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 ring-1 ring-blue-100">
                {properties.length} bien{properties.length > 1 ? 's' : ''}
              </span>
              <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 ring-1 ring-indigo-100">
                {zoneCount} zone{zoneCount > 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        <div
          ref={containerRef}
          className="mt-6 overflow-hidden rounded-2xl ring-1 ring-slate-200"
        >
          {!visible ? (
            <div
              className="flex items-center justify-center bg-muted text-sm text-muted-foreground"
              style={{ height: '560px' }}
            >
              La carte se charge quand vous arrivez ici…
            </div>
          ) : isLoading ? (
            <div
              className="flex items-center justify-center bg-muted"
              style={{ height: '560px' }}
            >
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : properties.length === 0 ? (
            <div
              className="flex items-center justify-center bg-muted text-sm text-muted-foreground"
              style={{ height: '560px' }}
            >
              Aucun bien géolocalisé pour le moment.
            </div>
          ) : (
            <MultiPropertyMapDynamic
              properties={properties}
              height="560px"
              linkBase="/biens"
              approximate
            />
          )}
        </div>
      </div>
    </section>
  );
}