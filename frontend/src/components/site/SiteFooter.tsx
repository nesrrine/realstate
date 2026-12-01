'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Phone, Mail, MapPin, Clock, MessageSquare, Camera, Send, ArrowUpRight } from 'lucide-react';
import { usePublicAgency, telHref } from '@/hooks/use-public-agency';

const BIENS_LINKS = [
  { href: '/biens', label: 'Tous nos biens' },
  { href: '/vente', label: 'À vendre' },
  { href: '/location', label: 'À louer' },
  { href: '/terrains', label: 'Terrains' },
  { href: '/appartements', label: 'Appartements' },
  { href: '/villas', label: 'Villas' },
  { href: '/locaux-commerciaux', label: 'Locaux commerciaux' },
];

const COMPANY_LINKS = [
  { href: '/agence', label: 'À propos' },
  { href: '/agence#equipe', label: 'Notre équipe' },
  { href: '/agence#expertise', label: 'Expertise' },
  { href: '/contact', label: 'Contact' },
];

/* Renseigne les liens réels : les icônes sans lien ne sont pas affichées */
const SOCIALS: { icon: typeof Send; label: string; href: string }[] = [
  { icon: MessageSquare, label: 'Facebook', href: '' },
  { icon: Camera, label: 'Instagram', href: '' },
  { icon: Send, label: 'Twitter', href: '' },
];

const LEGAL_LINKS: { label: string; href: string }[] = [
  { label: 'Mentions légales', href: '#' },
  { label: 'Politique de confidentialité', href: '#' },
  { label: 'CGV', href: '#' },
];

export function SiteFooter() {
  const { data: agency } = usePublicAgency();
  const socials = SOCIALS.filter((s) => s.href);

  const linkCls = 'text-sm text-slate-400 transition-colors hover:text-white';
  const headingCls = 'mb-5 text-sm font-semibold text-white';

  return (
    <footer className="relative overflow-hidden bg-slate-900 text-slate-300">
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background:
            'radial-gradient(40rem 20rem at 100% 0%, rgba(37,99,235,.28), transparent 60%), radial-gradient(30rem 16rem at 0% 100%, rgba(56,189,248,.12), transparent 60%)',
        }}
        aria-hidden
      />

      <div className="container relative mx-auto px-4 pb-8 pt-16 sm:px-6">
        {/* ── Bandeau d'appel à l'action ── */}
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-blue-600 to-sky-500 p-8 shadow-xl shadow-blue-900/30 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Un projet d’achat, de vente ou de location ?
            </h2>
            <p className="mt-2 text-blue-50">
              Parlez-en à nos conseillers : estimation, visites et accompagnement jusqu’à la signature.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-blue-700 shadow-lg transition hover:bg-blue-50"
          >
            Nous contacter
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* ── Colonnes ── */}
        <div className="mt-16 grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          {/* Marque */}
          <div>
            <Link href="/" className="group inline-flex items-center gap-3" aria-label="Le Portail Immobilier - Accueil">
              <div className="rounded-xl bg-white p-1.5 shadow-lg transition-transform duration-500 group-hover:scale-105">
                <Image
                  src="/logo-portail-immobilier.png"
                  alt=""
                  width={289}
                  height={366}
                  className="h-14 w-auto"
                />
              </div>
              <div className="leading-tight">
                <span className="block text-lg font-bold text-white">Le Portail Immobilier</span>
                <span className="block text-xs font-medium tracking-wide text-sky-400">Agence immobilière</span>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
              Votre partenaire de confiance pour l&apos;achat, la vente et la location d&apos;immeubles,
              d&apos;appartements, de villas et de terrains.
            </p>

            {socials.length > 0 && (
              <div className="mt-6 flex gap-2.5">
                {socials.map(({ icon: Icon, label, href }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-slate-300 ring-1 ring-white/10 transition hover:bg-sky-500 hover:text-white hover:ring-sky-500"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Biens */}
          <div>
            <h3 className={headingCls}>Nos biens</h3>
            <ul className="space-y-3">
              {BIENS_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkCls}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Entreprise */}
          <div>
            <h3 className={headingCls}>L’agence</h3>
            <ul className="space-y-3">
              {COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkCls}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className={headingCls}>Nous trouver</h3>
            <ul className="space-y-4">
              {/* Coordonnées réelles : Paramètres du CRM */}
              {(agency?.address || agency?.mapsUrl) && (
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-sky-400 ring-1 ring-white/10">
                    <MapPin className="h-4 w-4" />
                  </span>
                  {agency.mapsUrl ? (
                    <a
                      href={agency.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pt-1.5 text-sm text-slate-300 transition-colors hover:text-white"
                    >
                      {agency.address || 'Voir sur Google Maps'}
                    </a>
                  ) : (
                    <span className="pt-1.5 text-sm text-slate-300">{agency.address}</span>
                  )}
                </li>
              )}
              {agency?.phone && (
                <li className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-sky-400 ring-1 ring-white/10">
                    <Phone className="h-4 w-4" />
                  </span>
                  <a href={telHref(agency.phone)} className="text-sm text-slate-300 transition-colors hover:text-white">
                    {agency.phone}
                  </a>
                </li>
              )}
              <li className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-sky-400 ring-1 ring-white/10">
                  <Mail className="h-4 w-4" />
                </span>
                <Link href="/contact" className="text-sm text-slate-300 transition-colors hover:text-white">
                  Nous écrire
                </Link>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-sky-400 ring-1 ring-white/10">
                  <Clock className="h-4 w-4" />
                </span>
                <span className="text-sm text-slate-300">Lun - Sam : 9h00 - 18h00</span>
              </li>
            </ul>
          </div>
        </div>

        {/* ── Bas de page ── */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} Le Portail Immobilier. Tous droits réservés.
          </p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.label} href={l.href} className="text-sm text-slate-500 transition-colors hover:text-white">
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}