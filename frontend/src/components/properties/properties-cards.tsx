'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Bath, BedDouble, Building2, Camera, Eye, EyeOff, Loader2, MapPin,
  MoreHorizontal, Pencil, Ruler, Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Property } from '@/services/properties.service';
import { formatPrice } from '@/lib/format';
import { TRANSACTION_LABELS, TYPE_LABELS, fullName, toNumber, getVisitsCount } from '@/lib/property-constants';
import { PublicationBadge, StatusBadge } from './property-badges';

interface Props {
  items: Property[];
  busyId?: string | null;
  onTogglePublish: (property: Property) => void;
  /** Absent : suppression non autorisée (agent) */
  onDelete?: (property: Property) => void;
  /** Modifier / publier : gérant, ou agent sur ses propres biens */
  canEdit?: (property: Property) => boolean;
}

function initials(name: string) {
  const letters = name
    .split(' ')
    .filter(Boolean)
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return letters || '?';
}

function PropertiesCardsInner({ items, busyId, onTogglePublish, onDelete, canEdit = () => true }: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((p) => {
        const cover = p.images?.[0];
        const imageCount = p._count?.images ?? p.images?.length ?? 0;
        const busy = busyId === p.id;
        const isRental = p.transactionType === 'RENTAL';
        const agentName = fullName(p.agent?.user);

        return (
          <article
            key={p.id}
            className={`group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-900/10 hover:ring-slate-300 ${
              busy ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {/* ── Photo ── */}
            <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
              <Link href={`/crm/properties/${p.id}`} className="block h-full w-full" aria-label={p.title}>
                {cover ? (
                  <Image
                    src={cover.url}
                    alt={p.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    loading="lazy"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Building2 className="h-14 w-14 text-slate-300" />
                  </div>
                )}
              </Link>

              {/* Dégradé pour la lisibilité du prix */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900/80 via-slate-900/30 to-transparent" />

              {/* Badges haut gauche */}
              <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={p.status} />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm ${
                    isRental ? 'bg-emerald-600' : 'bg-blue-600'
                  }`}
                >
                  {TRANSACTION_LABELS[p.transactionType]}
                </span>
              </div>

              {/* Menu actions */}
              <div className="absolute right-3 top-3">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="h-8 w-8 rounded-full bg-white/90 shadow-sm backdrop-blur hover:bg-white"
                      disabled={busy}
                      aria-label="Actions"
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/crm/properties/${p.id}`}>
                        <Eye className="mr-2 h-4 w-4" /> Voir détails
                      </Link>
                    </DropdownMenuItem>
                    {canEdit(p) && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link href={`/crm/properties/${p.id}/edit`}>
                            <Pencil className="mr-2 h-4 w-4" /> Modifier
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onTogglePublish(p)}>
                          {p.isPublished ? (
                            <><EyeOff className="mr-2 h-4 w-4" /> Dépublier</>
                          ) : (
                            <><Eye className="mr-2 h-4 w-4" /> Publier</>
                          )}
                        </DropdownMenuItem>
                      </>
                    )}
                    {onDelete && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => onDelete(p)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Supprimer
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Prix sur la photo */}
              <div className="pointer-events-none absolute bottom-3 left-3 text-white">
                <div className="text-xl font-bold leading-none drop-shadow">
                  {formatPrice(toNumber(p.price))}
                  {isRental && <span className="text-sm font-medium text-white/80"> /mois</span>}
                </div>
                {p.pricePerSqm != null && (
                  <div className="mt-1 text-xs text-white/80">{formatPrice(toNumber(p.pricePerSqm))}/m²</div>
                )}
              </div>

              {/* Compteurs bas droite */}
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 text-xs font-medium text-white">
                {imageCount > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 backdrop-blur">
                    <Camera className="h-3 w-3" />
                    {imageCount}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 backdrop-blur">
                  <Eye className="h-3 w-3" />
                  {getVisitsCount(p)}
                </span>
              </div>
            </div>

            {/* ── Contenu ── */}
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/crm/properties/${p.id}`}
                    className="line-clamp-1 text-base font-semibold text-slate-900 hover:text-blue-700"
                  >
                    {p.title}
                  </Link>
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-500">
                    {p.reference || p.id.slice(0, 8)}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="line-clamp-1">{p.address}, {p.city}</span>
                </p>
              </div>

              {/* Caractéristiques */}
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  {TYPE_LABELS[p.type]}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200">
                  <Ruler className="h-4 w-4 text-slate-400" />
                  {p.surface} m²
                </span>
                {p.bedrooms != null && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200">
                    <BedDouble className="h-4 w-4 text-slate-400" />
                    {p.bedrooms}
                  </span>
                )}
                {p.bathrooms != null && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200">
                    <Bath className="h-4 w-4 text-slate-400" />
                    {p.bathrooms}
                  </span>
                )}
              </div>

              {/* Pied : publication + agent */}
              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
                <PublicationBadge published={p.isPublished} />
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[10px] font-semibold text-blue-700"
                    aria-hidden
                  >
                    {initials(agentName)}
                  </span>
                  <span className="max-w-[120px] truncate">{agentName}</span>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// React.memo : évite les re-renders inutiles lorsque les props ne changent pas.
export const PropertiesCards = React.memo(PropertiesCardsInner);