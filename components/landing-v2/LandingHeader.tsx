'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import dynamic from 'next/dynamic';
import { Loader2, Menu } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import {
  LANDING_HEADER_LINKS,
  LANDING_SECTION_ANCHORS,
  getSiteRoute,
  locateSitePath,
  resolveRouteHref,
  type LandingSectionAnchor,
} from '@/config/siteNav';
import { Link, usePathname } from '@/i18n/navigation';
import { publicPathname } from '@/lib/hostRouting';
import { cn } from '@/lib/utils';
import { useSiteNavCopy } from '@/components/layout/useSiteNav';
import { Wordmark } from '@/components/layout/Wordmark';
import { jumpToSection } from '@/lib/jumpToSection';

import { OpenAppLink } from './OpenAppLink';
import { followSectionLink, isModifiedClick } from './SectionLink';
import { useCollapseWhenCrowded } from './useCollapseWhenCrowded';

// Keep preference triggers in the server HTML and split their menu code
// from the hero. Only a visitor opening the drawer needs its dialog tree.
const ThemeSwitcher = dynamic(() =>
  import('@/components/theme/ThemeSwitcher').then((m) => m.ThemeSwitcher),
);
const LanguageSwitcher = dynamic(() =>
  import('@/components/layout/LanguageSwitcher').then((m) => m.LanguageSwitcher),
);
const loadSheet = () => import('@/components/layout/NavSheet').then((m) => m.NavSheet);
const NavSheet = dynamic(loadSheet);

export type LandingSectionLabels = Readonly<Record<LandingSectionAnchor, string>>;

/**
 * Pages without a header link of their own that belong to one that has: the
 * quiz is part of the learning path, so Learn is current on /quiz and its tiers.
 */
const HEADER_PARENT: Readonly<Partial<Record<string, string>>> = { quiz: 'learnHub' };

/**
 * Which home section is in view, for `aria-current="location"` on its link.
 * A band across the upper third of the viewport decides, so the link changes
 * when a section's heading reaches the reading line.
 */
function useSectionInView(enabled: boolean): LandingSectionAnchor | null {
  const [current, setCurrent] = useState<LandingSectionAnchor | null>(null);
  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === 'undefined') return undefined;
    const sections = LANDING_SECTION_ANCHORS.map((id) => document.getElementById(id)).filter(
      (node): node is HTMLElement => node !== null,
    );
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        setCurrent(LANDING_SECTION_ANCHORS.find((id) => visible.has(id)) ?? null);
      },
      { rootMargin: '-20% 0px -65% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [enabled]);
  return enabled ? current : null;
}

/**
 * The app action joins the header once its counterpart has scrolled above
 * it. Being below the viewport during the opening film does not count.
 */
function usePastHero(onHome: boolean): boolean {
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    if (!onHome || typeof IntersectionObserver === 'undefined') return undefined;
    const actions = document.getElementById('landing-actions');
    if (!actions) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setPastHero(actions.getBoundingClientRect().bottom <= (entry?.rootBounds?.top ?? 0)),
      { rootMargin: '-64px 0px 0px 0px' },
    );
    observer.observe(actions);
    // A direct jump from the film to a lower section can skip the hero entirely.
    const film = document.getElementById('film');
    if (film) observer.observe(film);
    return () => observer.disconnect();
  }, [onHome]);
  return !onHome || pastHero;
}

interface LandingHeaderProps {
  /** Labels of the home page's sections (the landing copy's eyebrows); omitted, no anchors. */
  sections?: LandingSectionLabels;
}

/**
 * The landing header on every landing page, the home included: a sticky
 * glass bar outside `<main>` with the same wordmark lockup as the app, the
 * home sections (with the one in view marked), the reading pages, and
 * "Open the app", which joins the bar once the hero's own button has
 * scrolled away. Below 1024px the links move into the sheet both hosts
 * share (`NavSheet`).
 */
export function LandingHeader({ sections }: LandingHeaderProps) {
  const t = useTranslations('nav');
  const copy = useSiteNavCopy();
  const pathname = publicPathname(usePathname());
  const onHome = pathname === '/';
  const location = locateSitePath(pathname, 'landing');
  const inView = useSectionInView(onHome && !!sections);
  const pastHero = usePastHero(onHome);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuRequested, setMenuRequested] = useState(false);
  const [opening, startOpening] = useTransition();
  // Keep the Hall of Fame reachable when the sticky app action appears.
  // Secondary section links give way before the profile gallery.
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const anchorsCrowded = useCollapseWhenCrowded(navRef, listRef);

  const anchorLinks = sections
    ? LANDING_SECTION_ANCHORS.map((id) => ({
        key: id,
        href: onHome ? `#${id}` : `/#${id}`,
        label: sections[id],
        current: inView === id ? ('location' as const) : undefined,
        // On the home page the link moves focus with the view (V415).
        section: onHome ? id : undefined,
      }))
    : [];
  // A home section chosen in the sheet: reached once the sheet has closed,
  // so focus lands on its heading instead of returning to the menu button.
  const pendingSection = useRef<{ id: string; focusVisible: boolean } | null>(null);
  const locatedId = location.route?.id;
  const headerId = locatedId ? (HEADER_PARENT[locatedId] ?? locatedId) : undefined;
  const locale = useLocale();
  const pageLinks = LANDING_HEADER_LINKS.map(({ id, short }) => {
    const route = getSiteRoute(id);
    const current = headerId === id;
    return {
      key: id,
      href: resolveRouteHref(route, 'landing', locale).href,
      label: short ? copy.routeShortLabel(id) : copy.routeLabel(id),
      current:
        current && locatedId === id && location.exact
          ? ('page' as const)
          : current
            ? ('true' as const)
            : undefined,
    };
  });

  // On the home page "Open the app" is the bar's primary once the hero's own
  // button has scrolled away. On a reading page the page's own primary leads,
  // so the header's is an outline, and on phones it waits in the menu, which
  // leaves the wordmark its place.
  const openApp = <OpenAppLink variant={onHome ? 'default' : 'outline'} />;
  const warmMenu = () => void loadSheet().catch(() => undefined);
  const menuTrigger = (
    <button
      type="button"
      aria-label={t('menuLabel')}
      aria-haspopup="dialog"
      aria-busy={opening || undefined}
      aria-expanded={menuOpen}
      onPointerEnter={warmMenu}
      onFocus={warmMenu}
      onClick={
        menuRequested
          ? undefined
          : () =>
              startOpening(() => {
                setMenuRequested(true);
                setMenuOpen(true);
              })
      }
      className="-mr-2 inline-flex size-11 items-center justify-center rounded-control text-foreground transition-colors duration-150 hover:bg-muted lg:hidden"
    >
      {opening ? (
        <Loader2 aria-hidden className="size-5 motion-safe:animate-spin" />
      ) : (
        <Menu aria-hidden className="size-5" />
      )}
    </button>
  );

  return (
    <header className="glass sticky top-0 z-40 border-b border-rule">
      <div className="site-container flex h-[var(--header-height)] items-center gap-3 lg:gap-8">
        <Link
          href="/"
          aria-label={t('brand.homeLabel')}
          className="inline-flex min-h-11 shrink-0 items-center no-underline"
        >
          {/* On the home page's phones the name yields its place to "Open the app" once it appears. */}
          <Wordmark
            size="md"
            nameClassName={cn(
              !onHome && 'max-[359px]:hidden',
              onHome && pastHero && 'max-sm:hidden',
            )}
          />
        </Link>

        <nav ref={navRef} aria-label={t('primaryLabel')} className="hidden min-w-0 flex-1 lg:block">
          <ul ref={listRef} className="flex items-center gap-1">
            {[...anchorLinks, ...pageLinks].map((link, index) => (
              <li
                key={link.key}
                className={cn(
                  index < anchorLinks.length &&
                    (anchorsCrowded && link.key !== 'hall' ? 'hidden' : 'hidden xl:block'),
                  index === anchorLinks.length &&
                    anchorLinks.length > 0 &&
                    'xl:ml-2 xl:border-l xl:border-rule-faint xl:pl-2',
                )}
              >
                <Link
                  href={link.href}
                  aria-current={link.current}
                  onClick={(event) => {
                    if ('section' in link && link.section) followSectionLink(event, link.section);
                  }}
                  className={cn(
                    'relative inline-flex h-9 items-center whitespace-nowrap rounded-control px-2.5 text-sm no-underline transition-colors duration-150',
                    link.current
                      ? 'text-foreground after:absolute after:inset-x-3 after:-bottom-[0.875rem] after:h-0.5 after:rounded-t-pill after:bg-primary'
                      : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <ThemeSwitcher />
            <LanguageSwitcher variant="responsive" />
          </div>
          {pastHero ? (
            <div
              className={cn(
                'animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none',
                !onHome && 'max-sm:hidden',
              )}
            >
              {openApp}
            </div>
          ) : null}
          {menuRequested ? (
            <NavSheet
              open={menuOpen}
              onOpenChange={setMenuOpen}
              trigger={menuTrigger}
              onCloseAutoFocus={(event) => {
                const section = pendingSection.current;
                if (!section) return;
                pendingSection.current = null;
                event.preventDefault();
                jumpToSection(section.id, { focusVisible: section.focusVisible });
              }}
            >
              <ul className="flex flex-col">
                {[...anchorLinks, ...pageLinks].map((link, index) => (
                  <li
                    key={link.key}
                    className={cn(
                      index === anchorLinks.length && 'mt-2 border-t border-rule-faint pt-2',
                    )}
                  >
                    <Link
                      href={link.href}
                      aria-current={link.current}
                      onClick={(event) => {
                        if ('section' in link && link.section && !isModifiedClick(event)) {
                          event.preventDefault();
                          pendingSection.current = {
                            id: link.section,
                            focusVisible: event.detail === 0,
                          };
                        }
                        setMenuOpen(false);
                      }}
                      className={cn(
                        'flex min-h-11 items-center rounded-control px-2 text-sm no-underline transition-colors duration-150 hover:bg-muted',
                        link.current ? 'text-primary' : 'text-foreground',
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-4 px-2">{openApp}</div>
            </NavSheet>
          ) : (
            menuTrigger
          )}
        </div>
      </div>
    </header>
  );
}
