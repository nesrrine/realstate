'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  Menu, X, Phone, Mail, ChevronDown, Home, Building2, LandPlot, Store, KeyRound, Landmark, UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/* À renseigner : la barre d'information ne s'affiche que si au moins un champ est rempli */
const PHONE: string = '22009309 / 22009305 '; // ex. '+216 71 000 000'
const EMAIL: string = ''; // ex. 'contact@leportailimmobilier.tn'

const NAV_LINKS = [
  { href: '/', label: 'Accueil' },
  { href: '/biens', label: 'Nos biens' },
  { href: '/agence', label: "L'agence" },
  { href: '/contact', label: 'Contact' },
];

const MENU_GROUPS = [
  {
    title: 'Par transaction',
    items: [
      { href: '/vente', label: 'À vendre', desc: 'Biens disponibles à l’achat', icon: Landmark },
      { href: '/location', label: 'À louer', desc: 'Biens disponibles en location', icon: KeyRound },
    ],
  },
  {
    title: 'Par type de bien',
    items: [
      { href: '/appartements', label: 'Appartements', desc: 'Du studio au duplex', icon: Building2 },
      { href: '/villas', label: 'Villas', desc: 'Maisons et villas', icon: Home },
      { href: '/terrains', label: 'Terrains', desc: 'Constructibles et agricoles', icon: LandPlot },
      { href: '/locaux-commerciaux', label: 'Locaux commerciaux', desc: 'Boutiques et bureaux', icon: Store },
    ],
  },
];

const ALL_MENU_ITEMS = MENU_GROUPS.flatMap((g) => g.items);

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Ferme les menus à chaque navigation
  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  // Échap ferme le menu déroulant
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDropdownOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const isDropdownActive = ALL_MENU_ITEMS.some((p) => isActive(p.href));

  const openMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setDropdownOpen(true);
  };
  const closeMenu = () => {
    closeTimer.current = setTimeout(() => setDropdownOpen(false), 120);
  };

  const showTopBar = Boolean(PHONE || EMAIL);

  const linkCls = (active: boolean) =>
    `relative px-3.5 py-2 text-[15px] font-medium transition-colors after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-sky-600 after:transition-transform after:duration-300 ${
      active
        ? 'text-slate-900 after:scale-x-100'
        : 'text-slate-600 after:scale-x-0 hover:text-slate-900 hover:after:scale-x-100'
    }`;

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* ── Barre d'information (disparaît au scroll) ── */}
      {showTopBar && (
        <div
          className={`hidden overflow-hidden bg-[#1e2a4a] text-slate-200 transition-all duration-500 sm:block ${
            scrolled ? 'max-h-0' : 'max-h-10'
          }`}
        >
          <div className="container mx-auto flex h-10 items-center justify-between px-6 text-xs">
            <span className="text-slate-300">Votre partenaire immobilier en Tunisie</span>
            <div className="flex items-center gap-6">
              {PHONE && (
                <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="flex items-center gap-1.5 hover:text-white">
                  <Phone className="h-3.5 w-3.5" />
                  {PHONE}
                </a>
              )}
              {EMAIL && (
                <a href={`mailto:${EMAIL}`} className="flex items-center gap-1.5 hover:text-white">
                  <Mail className="h-3.5 w-3.5" />
                  {EMAIL}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Barre principale ── */}
      <div
        className={`border-b transition-all duration-500 ${
          scrolled
            ? 'border-slate-200/70 bg-white/80 shadow-lg shadow-slate-900/5 backdrop-blur-xl'
            : 'border-slate-100 bg-white'
        }`}
      >
        <div
          className={`container mx-auto flex items-center justify-between gap-6 px-4 transition-all duration-500 sm:px-6 ${
            scrolled ? 'h-14 sm:h-16' : 'h-16 sm:h-20'
          }`}
        >
          {/* Logo */}
          <Link href="/" className="group flex shrink-0 items-center gap-3" aria-label="Le Portail Immobilier - Accueil">
            <Image
              src="/logo-portail-immobilier.png"
              alt=""
              width={289}
              height={366}
              priority
              className={`w-auto transition-all duration-500 ${scrolled ? 'h-9 sm:h-11' : 'h-11 sm:h-14'}`}
            />
            <div className="hidden leading-tight sm:block">
              <span className="block text-lg font-bold tracking-tight text-[#1e2a4a]">Le Portail Immobilier</span>
              <span className="block text-xs font-medium tracking-wide text-sky-600">Agence immobilière</span>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={linkCls(isActive(link.href))}>
                {link.label}
              </Link>
            ))}

            <div className="relative" onMouseEnter={openMenu} onMouseLeave={closeMenu}>
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                onFocus={openMenu}
                className={`${linkCls(isDropdownActive)} flex items-center gap-1`}
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                Biens
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {dropdownOpen && (
                <div className="absolute left-1/2 top-full z-50 w-[560px] -translate-x-1/2 pt-3 animate-in fade-in-0 slide-in-from-top-1 duration-200">
                  <div className="grid grid-cols-2 gap-6 rounded-2xl bg-white p-5 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-200">
                    {MENU_GROUPS.map((group) => (
                      <div key={group.title}>
                        <p className="mb-2 px-2 text-xs font-semibold text-slate-400">{group.title}</p>
                        <ul className="space-y-0.5">
                          {group.items.map((item) => (
                            <li key={item.href}>
                              <Link
                                href={item.href}
                                className={`flex items-start gap-3 rounded-xl p-2.5 transition-colors ${
                                  isActive(item.href) ? 'bg-slate-100' : 'hover:bg-slate-50'
                                }`}
                              >
                                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                                  <item.icon className="h-[18px] w-[18px]" />
                                </span>
                                <span>
                                  <span className="block text-sm font-semibold text-slate-900">{item.label}</span>
                                  <span className="block text-xs text-slate-500">{item.desc}</span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
            >
              <UserRound className="h-4 w-4" />
              Espace agent
            </Link>
            <Link
              href="/contact"
              className="hidden items-center gap-2 rounded-full bg-[#1e2a4a] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1e2a4a]/25 transition-all duration-200 hover:bg-[#2a3a63] hover:shadow-lg sm:inline-flex"
            >
              <Phone className="h-4 w-4" />
              Nous contacter
            </Link>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Menu mobile ── */}
      {mobileOpen && (
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-slate-200 bg-white shadow-xl lg:hidden animate-in slide-in-from-top-2 duration-200">
          <nav className="container mx-auto flex flex-col gap-1 px-4 py-4" aria-label="Menu mobile">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                  isActive(link.href) ? 'bg-sky-50 text-sky-800' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {link.label}
              </Link>
            ))}

            {MENU_GROUPS.map((group) => (
              <div key={group.title} className="mt-3 border-t border-slate-100 pt-3">
                <p className="mb-1 px-4 text-xs font-semibold text-slate-400">{group.title}</p>
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors ${
                      isActive(item.href) ? 'bg-sky-50 text-sky-800' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0 text-sky-600" />
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}

            <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4">
              <Link
                href="/contact"
                className="flex items-center justify-center gap-2 rounded-full bg-[#1e2a4a] px-4 py-3 text-sm font-semibold text-white"
              >
                <Phone className="h-4 w-4" />
                Nous contacter
              </Link>
              <Link
                href="/login"
                className="flex items-center justify-center gap-2 rounded-full border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <UserRound className="h-4 w-4" />
                Espace agent
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}