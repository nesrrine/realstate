import React from 'react';

export interface BluePremiumPosterProps {
  title?: string; // Conservé pour compatibilité API
  bannerText?: string;
  propertyType?: string;
  template?: 'BLUE_PREMIUM' | 'BLUE_MODERN' | 'LUXURY' | 'MINIMAL' | 'FLASH_SALE';
  location?: string;
  locationSub?: string;
  surface?: number | string;
  builtSurface?: number | string;
  price?: number | string;
  pricePerSqm?: number | string;
  bedrooms?: number | string;
  rooms?: number | string;
  phone?: string;
  slogan?: string;
  imageUrl?: string;
  agencyName?: string;
  agencyPhone?: string;
  logoUrl?: string;
}

interface InfoBlock {
  icon: string;
  label: string;
  value: string;
}

const BluePremiumPoster: React.FC<BluePremiumPosterProps> = ({
  title,
  bannerText = 'À VENDRE',
  propertyType = 'TERRAIN',
  template = 'BLUE_PREMIUM',
  location,
  locationSub,
  surface,
  builtSurface,
  price,
  pricePerSqm,
  bedrooms,
  rooms,
  phone,
  slogan,
  imageUrl,
  agencyName = 'Le Portail Immobilier',
  agencyPhone,
  logoUrl = '/logo-portail-immobilier.png',
}) => {
  const accent =
    template === 'LUXURY'
      ? '#1a1a2e'
      : template === 'MINIMAL'
        ? '#333'
        : template === 'FLASH_SALE'
          ? '#e53935'
          : template === 'BLUE_MODERN'
            ? '#0d47a1'
            : '#062653';

  // Blocs d'informations : uniquement ceux dont la donnée existe.
  const blocks: InfoBlock[] = [];
  if (surface !== undefined && surface !== null && surface !== '') {
    blocks.push({ icon: '📐', label: 'Surface', value: `${surface} m²` });
  }
  if (builtSurface !== undefined && builtSurface !== null && builtSurface !== '') {
    blocks.push({ icon: '🏗️', label: 'Surface bâtie', value: `${builtSurface} m²` });
  }
  if (bedrooms !== undefined && bedrooms !== null && bedrooms !== '') {
    blocks.push({ icon: '🛏️', label: 'Chambres', value: String(bedrooms) });
  } else if (rooms !== undefined && rooms !== null && rooms !== '') {
    blocks.push({ icon: '🚪', label: 'Pièces', value: String(rooms) });
  }
  if (price !== undefined && price !== null && price !== '') {
    blocks.push({ icon: '💰', label: 'Prix', value: `${price} DT` });
  }
  const contact = phone || agencyPhone;
  if (contact) {
    blocks.push({ icon: '📞', label: 'Contact', value: String(contact) });
  }

  return (
    <div className="relative w-[1080px] h-[1350px] overflow-hidden bg-[#062653] text-white font-sans">
      {/* Photo plein écran */}
      <div className="absolute inset-0 bg-gray-200 overflow-hidden">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">Photo du bien</div>
        )}
      </div>

      {/* Dégradés pour la lisibilité (haut + bas) */}
      <div className="absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-black/70 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[560px] bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      {/* Logo agence (haut) */}
      <div className="absolute top-0 left-0 right-0 flex flex-col items-center justify-start px-8 pt-8 z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt={agencyName} className="h-32 object-contain drop-shadow" />
      </div>

      {/* Bandeaux titre + type (haut centre) */}
      <div className="absolute top-[190px] left-0 right-0 flex flex-col items-center gap-3 z-10">
        <div
          className="text-white text-6xl font-extrabold px-10 py-3 -rotate-2 shadow-lg rounded-md text-center"
          style={{ backgroundColor: accent }}
        >
          {bannerText}
        </div>
        <div className="bg-white text-[#062653] text-5xl font-extrabold px-10 py-3 -rotate-2 shadow-lg rounded-md border-2 border-[#062653] text-center">
          {String(propertyType).toUpperCase()}
        </div>
      </div>

      {/* Titre du bien (centre, sous les bandeaux) */}
      {title && (
        <div className="absolute top-[380px] left-8 right-8 z-10 text-center">
          <h2 className="text-4xl font-extrabold text-white leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
            {title}
          </h2>
        </div>
      )}

      {/* Blocs d'informations superposés (bas de la photo) */}
      {blocks.length > 0 && (
        <div className="absolute left-6 right-6 bottom-[160px] z-10 flex flex-wrap justify-center gap-3">
          {blocks.map((b) => (
            <div
              key={b.label}
              className="flex items-center gap-3 rounded-2xl bg-white/20 backdrop-blur-md px-5 py-3 ring-1 ring-white/30 shadow-lg"
            >
              <span className="text-3xl leading-none">{b.icon}</span>
              <div className="leading-tight">
                <div className="text-xs uppercase tracking-wide text-white/80">{b.label}</div>
                <div className="text-2xl font-bold text-white">{b.value}</div>
              </div>
            </div>
          ))}
          {pricePerSqm !== undefined && pricePerSqm !== null && pricePerSqm !== '' && (
            <div className="flex items-center rounded-2xl bg-white/15 backdrop-blur-md px-5 py-3 ring-1 ring-white/25">
              <span className="text-base font-semibold text-white/90">{pricePerSqm} DT/m²</span>
            </div>
          )}
        </div>
      )}

      {/* Bande inférieure : localisation / slogan */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[130px] flex flex-col items-center justify-center px-8 z-10 text-center"
        style={{ backgroundColor: accent }}
      >
        <div className="flex items-center justify-center gap-3 min-w-0">
          <span className="text-3xl">📍</span>
          <div className="min-w-0">
            {location && (
              <div className="text-3xl font-bold truncate">{location}</div>
            )}
            {locationSub && (
              <div className="text-base text-white/85 truncate">{locationSub}</div>
            )}
          </div>
        </div>
        {slogan && (
          <div className="text-lg font-semibold text-white/90 truncate max-w-[90%]">
            {slogan}
          </div>
        )}
      </div>
    </div>
  );
};

export default BluePremiumPoster;