'use client';

import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import Link from 'next/link';
import { fixLeafletDefaultIcon } from '@/lib/leaflet-default-icon';
import L from 'leaflet';
import { formatPrice } from '@/lib/format';
fixLeafletDefaultIcon();

interface Property {
  id: string;
  title: string;
  address: string;
  city: string;
  district?: string;
  latitude: number;
  longitude: number;
  price: number;
  transactionType: string;
}

interface MultiPropertyMapProps {
  properties: Property[];
  height?: string;
  zoom?: number;
  // Base des liens de détail (CRM par défaut, site public = "/biens").
  linkBase?: string;
  // Mode approximatif (site vitrine) : positions décalées, pas d'adresse exacte.
  approximate?: boolean;
}

// Palette de couleurs par zone (ville / quartier).
const ZONE_COLORS = [
  '#2563eb',
  '#dc2626',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#0891b2',
  '#db2777',
  '#65a30d',
];

function zoneKey(p: Property): string {
  return p.district ? `${p.city} · ${p.district}` : p.city;
}

function zoneIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: 'zone-marker',
    html: `<span style="display:block;width:16px;height:16px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 16],
    popupAnchor: [0, -16],
  });
}

// Décalage déterministe (approximatif) à partir de l'identifiant du bien.
// Légèrement décalé pour ne pas révéler la position exacte, mais on reste
// dans la bonne zone (±~150 m).
function approxOffset(seed: string): [number, number] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const lat = ((Math.abs(h) % 1000) / 1000 - 0.5) * 0.003; // ±0.0015° (~±165 m)
  const lng = ((Math.abs(h >> 10) % 1000) / 1000 - 0.5) * 0.003;
  return [lat, lng];
}

function displayPosition(p: Property, approximate: boolean): [number, number] {
  if (!approximate) return [p.latitude, p.longitude];
  const [dLat, dLng] = approxOffset(p.id);
  return [p.latitude + dLat, p.longitude + dLng];
}

function FitBoundsUpdater({
  properties,
  approximate,
}: {
  properties: Property[];
  approximate: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    if (properties.length > 0) {
      const bounds = L.latLngBounds(
        properties.map(p => displayPosition(p, approximate))
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, properties, approximate]);

  return null;
}

export function MultiPropertyMap({
  properties,
  height = '500px',
  zoom = 12,
  linkBase = '/crm/properties',
  approximate = false,
}: MultiPropertyMapProps) {
  // Regroupe les biens par zone et attribue une couleur à chaque zone.
  const { zones, colorByZone } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of properties) {
      const key = zoneKey(p);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const colorByZone = new Map<string, string>();
    [...counts.keys()].forEach((key, i) => {
      colorByZone.set(key, ZONE_COLORS[i % ZONE_COLORS.length]);
    });
    const zones = [...counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
    return { zones, colorByZone };
  }, [properties]);

  if (properties.length === 0) {
    return (
      <div
        className="flex items-center justify-center bg-muted rounded-lg"
        style={{ height, width: '100%' }}
      >
        <p className="text-muted-foreground">Aucune propriété avec localisation</p>
      </div>
    );
  }

  const center: [number, number] = properties.length > 0
    ? displayPosition(properties[0], approximate)
    : [48.8566, 2.3522]; // Paris par défaut

  return (
    <div
      style={{ height, width: '100%', borderRadius: '0.5rem', overflow: 'hidden', position: 'relative' }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {properties.map((property) => {
          const key = zoneKey(property);
          const color = colorByZone.get(key) ?? ZONE_COLORS[0];
          return (
            <Marker
              key={property.id}
              position={displayPosition(property, approximate)}
              icon={zoneIcon(color)}
            >
              <Popup>
                <div className="p-2 min-w-[220px]">
                  <Link
                    href={`${linkBase}/${property.id}`}
                    className="font-semibold text-primary hover:underline block mb-1"
                  >
                    {property.title}
                  </Link>
                  <p className="text-xs font-medium text-gray-500 mb-1">
                    Zone : {key}
                  </p>
                  {!approximate && (
                    <p className="text-sm text-gray-600 mb-1">
                      {property.address}, {property.city}
                    </p>
                  )}
                  {approximate && (
                    <p className="text-xs text-gray-500 mb-1">
                      Localisation approximative (zone)
                    </p>
                  )}
                  <p className="text-sm font-medium text-primary mb-3">
                    {formatPrice(Number(property.price))}
                    {property.transactionType === 'RENTAL' ? '/mois' : ''}
                  </p>
                  <a
                    href={
                      approximate
                        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(property.city)}`
                        : `https://www.google.com/maps?q=${property.latitude},${property.longitude}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-xs text-blue-600 hover:underline font-medium"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 0C6.134 0 3 3.134 3 7c0 5.25 7 13 7 13s7-7.75 7-13c0-3.866-3.134-7-7-7zm0 9.5c-1.381 0-2.5-1.119-2.5-2.5S8.619 4.5 10 4.5s2.5 1.119 2.5 2.5S11.381 9.5 10 9.5z"/>
                    </svg>
                    {approximate ? 'Voir la ville' : 'Ouvrir dans Google Maps'}
                  </a>
                </div>
              </Popup>
            </Marker>
          );
        })}
        <FitBoundsUpdater properties={properties} approximate={approximate} />
      </MapContainer>

      {/* Légende des zones */}
      <div className="absolute left-3 top-3 z-[1000] max-h-[70%] overflow-auto rounded-lg bg-white/95 p-3 text-xs shadow-md ring-1 ring-slate-200">
        <p className="mb-2 font-semibold text-slate-700">
          Biens par zone ({zones.length})
        </p>
        <ul className="space-y-1">
          {zones.map((z) => (
            <li key={z.label} className="flex items-center gap-2 text-slate-600">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: colorByZone.get(z.label) }}
              />
              <span className="truncate">{z.label}</span>
              <span className="ml-auto font-semibold text-slate-800">{z.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}