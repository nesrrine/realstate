'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import {
  X,
  Search,
  SlidersHorizontal,
  Building2,
  Home,
  MapPin,
  LayoutGrid,
  ChevronDown,
} from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';

import { PropertyFilters } from '@/services/public.service';
import { useDebounce } from '@/hooks/use-debounce';
import { GOVERNORATE_LIST, getDelegations } from '@/lib/tunisia-locations';

const ALL = '__all__';
const PRICE_MAX = 10_000_000;
const SURFACE_MAX = 5_000;

const TRANSACTION_TYPES = [
  { value: 'SALE', label: 'Vente', icon: Home },
  { value: 'RENTAL', label: 'Location', icon: Building2 },
];

const PROPERTY_TYPES = [
  { value: 'APARTMENT', label: 'Appartement' },
  { value: 'VILLA', label: 'Villa' },
  { value: 'HOUSE', label: 'Maison' },
  { value: 'LAND', label: 'Terrain' },
  { value: 'COMMERCIAL', label: 'Local commercial' },
  { value: 'OFFICE', label: 'Bureau' },
  { value: 'BUSINESS', label: 'Fonds de commerce' },
  { value: 'OTHER', label: 'Autre' },
];

const fmt = (n: number) => n.toLocaleString('fr-FR');

// Ne garde que les chiffres d'une saisie (les séparateurs sont ignorés).
const digitsOnly = (raw: string) => raw.replace(/\D/g, '');

// Convertit une saisie en entier positif (0 si vide).
const toPositiveInt = (raw: string, fallback = 0): number => {
  const digits = digitsOnly(raw);
  if (digits === '') return fallback;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

function getNumberParam(params: URLSearchParams, key: string, fallback: number): number {
  const value = params.get(key);
  if (value === null || value.trim() === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getFiltersFromUrl(
  params: URLSearchParams,
  defaultTransactionType?: 'SALE' | 'RENTAL',
  defaultType?: string,
): PropertyFilters {
  const transactionType = params.get('transactionType');
  const type = params.get('type');
  const sortBy = params.get('sortBy');
  const sortOrder = params.get('sortOrder');

  return {
    page: Math.max(1, getNumberParam(params, 'page', 1)),
    limit: Math.max(1, getNumberParam(params, 'limit', 12)),
    search: params.get('search') || undefined,
    transactionType:
      (transactionType as 'SALE' | 'RENTAL' | null) || defaultTransactionType,
    type: type || defaultType,
    city: params.get('city') || undefined,
    district: params.get('district') || undefined,
    priceMin: getNumberParam(params, 'priceMin', 0),
    priceMax: getNumberParam(params, 'priceMax', PRICE_MAX),
    surfaceMin: getNumberParam(params, 'surfaceMin', 0),
    surfaceMax: getNumberParam(params, 'surfaceMax', SURFACE_MAX),
    sortBy: (sortBy as PropertyFilters['sortBy']) || 'createdAt',
    sortOrder: (sortOrder as PropertyFilters['sortOrder']) || 'desc',
  };
}

export function PropertiesFilters({
  defaultTransactionType,
  defaultType,
}: {
  defaultTransactionType?: 'SALE' | 'RENTAL';
  defaultType?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString();

  const [filters, setFilters] = useState<PropertyFilters>(() =>
    getFiltersFromUrl(new URLSearchParams(currentUrl), defaultTransactionType, defaultType),
  );
  const [priceRange, setPriceRange] = useState<[number, number]>([
    getNumberParam(new URLSearchParams(currentUrl), 'priceMin', 0),
    getNumberParam(new URLSearchParams(currentUrl), 'priceMax', PRICE_MAX),
  ]);
  const [surfaceRange, setSurfaceRange] = useState<[number, number]>([
    getNumberParam(new URLSearchParams(currentUrl), 'surfaceMin', 0),
    getNumberParam(new URLSearchParams(currentUrl), 'surfaceMax', SURFACE_MAX),
  ]);
  // Saisie manuelle (texte formaté avec séparateur de milliers).
  const [priceMinText, setPriceMinText] = useState('');
  const [priceMaxText, setPriceMaxText] = useState('');
  const [surfaceMinText, setSurfaceMinText] = useState('');
  const [surfaceMaxText, setSurfaceMaxText] = useState('');
  const [showMore, setShowMore] = useState(false);

  const isFirstRender = useRef(true);
  const previousUrl = useRef(currentUrl);
  const debouncedFilters = useDebounce(filters, 300);

  // Synchronisation des filtres lorsque l'URL change.
  useEffect(() => {
    if (previousUrl.current === currentUrl) return;
    previousUrl.current = currentUrl;

    const urlFilters = getFiltersFromUrl(
      new URLSearchParams(currentUrl),
      defaultTransactionType,
      defaultType,
    );
    setFilters(urlFilters);
    setPriceRange([urlFilters.priceMin ?? 0, urlFilters.priceMax ?? PRICE_MAX]);
    setSurfaceRange([urlFilters.surfaceMin ?? 0, urlFilters.surfaceMax ?? SURFACE_MAX]);
    setPriceMinText(urlFilters.priceMin && urlFilters.priceMin > 0 ? fmt(urlFilters.priceMin) : '');
    setPriceMaxText(
      urlFilters.priceMax && urlFilters.priceMax < PRICE_MAX ? fmt(urlFilters.priceMax) : '',
    );
    setSurfaceMinText(
      urlFilters.surfaceMin && urlFilters.surfaceMin > 0 ? fmt(urlFilters.surfaceMin) : '',
    );
    setSurfaceMaxText(
      urlFilters.surfaceMax && urlFilters.surfaceMax < SURFACE_MAX ? fmt(urlFilters.surfaceMax) : '',
    );
  }, [currentUrl, defaultTransactionType, defaultType]);

  // Met à jour l'URL après une modification réelle des filtres.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const params = new URLSearchParams();
    Object.entries(debouncedFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    });

    const nextUrl = `/biens?${params.toString()}`;
    if (`/biens?${currentUrl}` !== nextUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [debouncedFilters, router, currentUrl]);

  const priceActive = (filters.priceMin ?? 0) > 0 || (filters.priceMax ?? PRICE_MAX) < PRICE_MAX;
  const surfaceActive =
    (filters.surfaceMin ?? 0) > 0 || (filters.surfaceMax ?? SURFACE_MAX) < SURFACE_MAX;

  const hasActiveFilters =
    !!filters.search ||
    !!filters.transactionType ||
    !!filters.type ||
    !!filters.city ||
    !!filters.district ||
    priceActive ||
    surfaceActive;

  const moreCount = Number(priceActive) + Number(surfaceActive);

  const handleReset = () => {
    setFilters({ page: 1, limit: 12, sortBy: 'createdAt', sortOrder: 'desc' });
    setPriceRange([0, PRICE_MAX]);
    setSurfaceRange([0, SURFACE_MAX]);
    setPriceMinText('');
    setPriceMaxText('');
    setSurfaceMinText('');
    setSurfaceMaxText('');
  };

  const updateFilter = (key: keyof PropertyFilters, value: string | number | undefined) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleCityChange = (value: string) => {
    setFilters((prev) => ({
      ...prev,
      city: value === ALL ? undefined : value,
      district: undefined,
      page: 1,
    }));
  };

  const handlePriceChange = (value: number[]) => {
    const [min, max] = value as [number, number];
    setPriceRange([min, max]);
    setFilters((prev) => ({ ...prev, priceMin: min, priceMax: max, page: 1 }));
    setPriceMinText(min > 0 ? fmt(min) : '');
    setPriceMaxText(max < PRICE_MAX ? fmt(max) : '');
  };

  const handleSurfaceChange = (value: number[]) => {
    const [min, max] = value as [number, number];
    setSurfaceRange([min, max]);
    setFilters((prev) => ({ ...prev, surfaceMin: min, surfaceMax: max, page: 1 }));
    setSurfaceMinText(min > 0 ? fmt(min) : '');
    setSurfaceMaxText(max < SURFACE_MAX ? fmt(max) : '');
  };

  // Saisie manuelle : min modifié (ne doit jamais dépasser max).
  const handlePriceMinInput = (raw: string) => {
    setPriceMinText(raw);
    const min = toPositiveInt(raw, 0);
    const max = Math.max(min, priceRange[1]);
    setPriceRange([min, max]);
    setFilters((prev) => ({ ...prev, priceMin: min, priceMax: max, page: 1 }));
    if (min > priceRange[1]) setPriceMaxText(fmt(max));
  };

  // Saisie manuelle : max modifié (ne doit jamais être < min).
  const handlePriceMaxInput = (raw: string) => {
    setPriceMaxText(raw);
    const max = toPositiveInt(raw, PRICE_MAX);
    const min = Math.min(priceRange[0], max);
    setPriceRange([min, max]);
    setFilters((prev) => ({ ...prev, priceMin: min, priceMax: max, page: 1 }));
    if (max < priceRange[0]) setPriceMinText(fmt(min));
  };

  const handleSurfaceMinInput = (raw: string) => {
    setSurfaceMinText(raw);
    const min = toPositiveInt(raw, 0);
    const max = Math.max(min, surfaceRange[1]);
    setSurfaceRange([min, max]);
    setFilters((prev) => ({ ...prev, surfaceMin: min, surfaceMax: max, page: 1 }));
    if (min > surfaceRange[1]) setSurfaceMaxText(fmt(max));
  };

  const handleSurfaceMaxInput = (raw: string) => {
    setSurfaceMaxText(raw);
    const max = toPositiveInt(raw, SURFACE_MAX);
    const min = Math.min(surfaceRange[0], max);
    setSurfaceRange([min, max]);
    setFilters((prev) => ({ ...prev, surfaceMin: min, surfaceMax: max, page: 1 }));
    if (max < surfaceRange[0]) setSurfaceMinText(fmt(min));
  };

  // Au blur, on reformate la saisie avec séparateur de milliers.
  const formatOnBlur = (
    raw: string,
    setText: (v: string) => void,
  ) => {
    const digits = digitsOnly(raw);
    setText(digits === '' ? '' : fmt(parseInt(digits, 10)));
  };

  const delegations = filters.city ? getDelegations(filters.city) : [];

  /* Puces des filtres actifs, cliquables pour les retirer */
  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (filters.type)
    chips.push({
      key: 'type',
      label: PROPERTY_TYPES.find((t) => t.value === filters.type)?.label ?? filters.type,
      onRemove: () => updateFilter('type', undefined),
    });
  if (filters.city)
    chips.push({ key: 'city', label: filters.city, onRemove: () => handleCityChange(ALL) });
  if (filters.district)
    chips.push({
      key: 'district',
      label: filters.district,
      onRemove: () => updateFilter('district', undefined),
    });
  if (priceActive)
    chips.push({
      key: 'price',
      label: `${fmt(priceRange[0])} – ${fmt(priceRange[1])} DT`,
      onRemove: () => handlePriceChange([0, PRICE_MAX]),
    });
  if (surfaceActive)
    chips.push({
      key: 'surface',
      label: `${surfaceRange[0]} – ${surfaceRange[1]} m²`,
      onRemove: () => handleSurfaceChange([0, SURFACE_MAX]),
    });

  const triggerCls =
    'h-11 rounded-xl border-slate-200 bg-white text-sm shadow-none transition hover:border-blue-300 focus:ring-2 focus:ring-blue-500/40';

  const TX_ACTIVE: Record<string, string> = {
    SALE: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm',
    RENTAL: 'bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-sm',
  };

  const CHIP_STYLES: Record<string, string> = {
    type: 'bg-blue-50 text-blue-700 ring-blue-100 hover:bg-blue-100',
    city: 'bg-indigo-50 text-indigo-700 ring-indigo-100 hover:bg-indigo-100',
    district: 'bg-violet-50 text-violet-700 ring-violet-100 hover:bg-violet-100',
    price: 'bg-emerald-50 text-emerald-700 ring-emerald-100 hover:bg-emerald-100',
    surface: 'bg-amber-50 text-amber-700 ring-amber-100 hover:bg-amber-100',
  };

  return (
    <div className="space-y-3">
      {/* ── Ligne principale ── */}
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-[minmax(220px,1.4fr)_auto_repeat(3,minmax(0,1fr))_auto]">
        {/* Recherche */}
        <div className="relative md:col-span-2 lg:col-span-1">
          <span className="pointer-events-none absolute left-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
            <Search className="h-4 w-4" />
          </span>
          <Input
            placeholder="Ville, quartier, référence…"
            value={filters.search || ''}
            onChange={(e) => updateFilter('search', e.target.value || undefined)}
            className="h-11 rounded-xl border-slate-200 pl-12 shadow-none transition focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500/40"
          />
        </div>

        {/* Vente / Location */}
        <div
          className="flex h-11 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 p-1 ring-1 ring-blue-100/70 md:col-span-2 lg:col-span-1"
          role="group"
          aria-label="Type d'opération"
        >
          {TRANSACTION_TYPES.map((t) => {
            const Icon = t.icon;
            const active = filters.transactionType === t.value;
            return (
              <button
                key={t.value}
                type="button"
                aria-pressed={active}
                onClick={() => updateFilter('transactionType', active ? undefined : t.value)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium transition ${
                  active
                    ? TX_ACTIVE[t.value]
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Type de bien */}
        <Select
          value={filters.type ?? ALL}
          onValueChange={(v) => updateFilter('type', v === ALL ? undefined : v)}
        >
          <SelectTrigger className={triggerCls}>
            <span className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
              <LayoutGrid className="h-3.5 w-3.5" />
            </span>
            <SelectValue placeholder="Type de bien" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tous les types</SelectItem>
            {PROPERTY_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Gouvernorat */}
        <Select value={filters.city ?? ALL} onValueChange={handleCityChange}>
          <SelectTrigger className={triggerCls}>
            <span className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <SelectValue placeholder="Gouvernorat" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tous les gouvernorats</SelectItem>
            {GOVERNORATE_LIST.map((gov) => (
              <SelectItem key={gov} value={gov}>
                {gov}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Délégation */}
        <Select
          value={filters.district ?? ALL}
          onValueChange={(v) => updateFilter('district', v === ALL ? undefined : v)}
          disabled={delegations.length === 0}
        >
          <SelectTrigger className={`${triggerCls} disabled:bg-slate-50`}>
            <span className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-violet-50 text-violet-600">
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <SelectValue
              placeholder={delegations.length === 0 ? 'Délégation' : 'Toutes les délégations'}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Toutes les délégations</SelectItem>
            {delegations.map((del) => (
              <SelectItem key={del} value={del}>
                {del}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Plus de filtres */}
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowMore((v) => !v)}
          aria-expanded={showMore}
          className="h-11 rounded-xl border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-4 text-blue-700 shadow-none transition hover:border-blue-300 hover:from-blue-100 hover:to-indigo-100 md:col-span-2 lg:col-span-1"
        >
          <SlidersHorizontal className="mr-2 h-4 w-4" />
          Prix et surface
          {moreCount > 0 && (
            <span className="ml-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-1.5 text-xs font-semibold text-white">
              {moreCount}
            </span>
          )}
          <ChevronDown
            className={`ml-2 h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`}
          />
        </Button>
      </div>

      {/* ── Panneau prix / surface ── */}
      {showMore && (
        <div className="grid gap-6 rounded-2xl bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/70 p-4 ring-1 ring-blue-100 sm:grid-cols-2 sm:p-5">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-900">Prix</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-sm font-medium text-emerald-700 ring-1 ring-emerald-100">
                {fmt(priceRange[0])} – {fmt(priceRange[1])} DT
              </span>
            </div>

            {/* Saisie manuelle */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="relative">
                <Input
                  inputMode="numeric"
                  placeholder="Min"
                  value={priceMinText}
                  onChange={(e) => handlePriceMinInput(e.target.value)}
                  onBlur={() => formatOnBlur(priceMinText, setPriceMinText)}
                  className="h-10 rounded-xl border-slate-200 pr-9 shadow-none transition focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500/40"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  DT
                </span>
              </div>
              <div className="relative">
                <Input
                  inputMode="numeric"
                  placeholder="Max"
                  value={priceMaxText}
                  onChange={(e) => handlePriceMaxInput(e.target.value)}
                  onBlur={() => formatOnBlur(priceMaxText, setPriceMaxText)}
                  className="h-10 rounded-xl border-slate-200 pr-9 shadow-none transition focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500/40"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  DT
                </span>
              </div>
            </div>

            <Slider
              className="mt-4"
              min={0}
              max={PRICE_MAX}
              step={50000}
              value={priceRange}
              onValueChange={handlePriceChange}
            />
            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>0 DT</span>
              <span>{fmt(PRICE_MAX)} DT</span>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-900">Surface</span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-sm font-medium text-amber-700 ring-1 ring-amber-100">
                {surfaceRange[0]} – {surfaceRange[1]} m²
              </span>
            </div>

            {/* Saisie manuelle */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="relative">
                <Input
                  inputMode="numeric"
                  placeholder="Min"
                  value={surfaceMinText}
                  onChange={(e) => handleSurfaceMinInput(e.target.value)}
                  onBlur={() => formatOnBlur(surfaceMinText, setSurfaceMinText)}
                  className="h-10 rounded-xl border-slate-200 pr-9 shadow-none transition focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500/40"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  m²
                </span>
              </div>
              <div className="relative">
                <Input
                  inputMode="numeric"
                  placeholder="Max"
                  value={surfaceMaxText}
                  onChange={(e) => handleSurfaceMaxInput(e.target.value)}
                  onBlur={() => formatOnBlur(surfaceMaxText, setSurfaceMaxText)}
                  className="h-10 rounded-xl border-slate-200 pr-9 shadow-none transition focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500/40"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  m²
                </span>
              </div>
            </div>

            <Slider
              className="mt-4"
              min={0}
              max={SURFACE_MAX}
              step={10}
              value={surfaceRange}
              onValueChange={handleSurfaceChange}
            />
            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>0 m²</span>
              <span>{fmt(SURFACE_MAX)} m²</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Filtres actifs ── */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-500">Filtres actifs :</span>
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={c.onRemove}
              className={`group inline-flex items-center gap-1.5 rounded-full py-1 pl-3 pr-2 text-sm font-medium ring-1 transition ${
                CHIP_STYLES[c.key] ?? 'bg-slate-100 text-slate-700 ring-slate-200'
              }`}
              aria-label={`Retirer le filtre ${c.label}`}
            >
              {c.label}
              <X className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="ml-1 text-sm font-medium text-slate-600 underline-offset-4 hover:text-blue-700 hover:underline"
          >
            Tout effacer
          </button>
        </div>
      )}
    </div>
  );
}