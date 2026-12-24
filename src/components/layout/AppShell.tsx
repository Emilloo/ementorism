import React, { useState } from 'react';
import {
  Menu,
  X,
  Sun,
  Moon,
  Phone,
  Search,
} from 'lucide-react';
import type { UserAccount } from '../../types/domain';
import type { ThemeMode } from '../../utils/theme';
import { useLanguage, type AppLang } from '../../i18n/translations';
import { BrandMark, UserAvatar } from '../ui/BrandMark';
import { SelectMenu } from '../ui/SelectMenu';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

const NAV_ICON_COLORS: Record<string, string> = {
  dashboard: 'text-sky-600 dark:text-sky-400',
  groups: 'text-indigo-600 dark:text-indigo-400',
  children: 'text-teal-600 dark:text-teal-400',
  students: 'text-teal-600 dark:text-teal-400',
  exams: 'text-violet-600 dark:text-violet-400',
  requests: 'text-cyan-600 dark:text-cyan-400',
  plans: 'text-amber-500 dark:text-amber-400',
  settings: 'text-slate-600 dark:text-slate-400',
};

interface AppShellProps {
  user: UserAccount;
  navItems: NavItem[];
  activeNavId: string;
  isProfileActive?: boolean;
  isSupportActive?: boolean;
  isSearchActive?: boolean;
  searchQuery?: string;
  onSelectNav: (id: string) => void;
  onOpenProfile: () => void;
  onOpenSupport: () => void;
  onOpenSearch?: () => void;
  onSearchQueryChange?: (q: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  pageTitle: string;
  primaryAction?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  user,
  navItems,
  activeNavId,
  isProfileActive = false,
  isSupportActive = false,
  isSearchActive = false,
  searchQuery = '',
  onSelectNav,
  onOpenProfile,
  onOpenSupport,
  onOpenSearch,
  onSearchQueryChange,
  theme,
  onToggleTheme,
  pageTitle,
  primaryAction,
  children,
}: AppShellProps) {
  const { lang, setLang, t } = useLanguage();
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mobileBottomItems = navItems.slice(0, 4);

  // Native CSS scroll-behavior: smooth page transition across views
  const currentViewKey = isSupportActive
    ? 'support'
    : isSearchActive
      ? 'search'
      : isProfileActive
        ? 'profile'
        : activeNavId;
  const currentNavIndex = isProfileActive
    ? navItems.length + 2
    : isSupportActive
      ? navItems.length + 1
      : isSearchActive
        ? navItems.length
        : Math.max(
            0,
            navItems.findIndex((i) => i.id === activeNavId),
          );

  const handleHamburgerClick = () => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      setDesktopSidebarOpen((prev) => !prev);
    } else {
      setMobileMenuOpen((prev) => !prev);
    }
  };

  const sidebarContent = (
    <div className="th-glass-panel flex h-full flex-col justify-between px-4 py-5">
      <div>
        <div className="flex items-center justify-between px-1.5">
          <BrandMark />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t('closeMenu')}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-transform duration-150 hover:scale-105 hover:bg-slate-100 active:scale-110 md:hidden dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label={t('toggleMenu')} className="mt-7 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = !isProfileActive && !isSupportActive && !isSearchActive && item.id === activeNavId;
            const iconColor = NAV_ICON_COLORS[item.id] || 'text-slate-600 dark:text-slate-400';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[48px] w-full origin-left items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-[15px] font-medium transition-all duration-150 whitespace-nowrap hover:scale-[1.03] active:scale-[1.06] ${
                  isActive
                    ? 'scale-[1.02] border border-sky-200 bg-sky-50/90 font-bold text-[#1E4B75] dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-200'
                    : 'border border-transparent text-slate-700 hover:bg-slate-100/80 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span className="font-mono-num inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-cyan-100 px-1.5 text-xs font-bold text-cyan-800 dark:bg-cyan-900/60 dark:text-cyan-200">
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom-left: Quick People Search + Dəstək */}
      <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
        {onOpenSearch && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-600 dark:text-sky-400" />
            <input
              type="search"
              aria-label={t('navSearch')}
              placeholder={t('navSearch')}
              value={searchQuery}
              onFocus={() => onOpenSearch()}
              onChange={(e) => {
                onSearchQueryChange?.(e.target.value);
                onOpenSearch();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onOpenSearch();
                  setMobileMenuOpen(false);
                }
              }}
              className={`th-input min-h-[42px] w-full pl-9 pr-3 text-sm font-medium ${
                isSearchActive ? 'border-[#265C8F] ring-2 ring-[#265C8F]/15 dark:border-sky-400' : ''
              }`}
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenSupport();
            setMobileMenuOpen(false);
          }}
          aria-current={isSupportActive ? 'page' : undefined}
          className={`flex min-h-[46px] w-full origin-left items-center gap-3 rounded-lg px-3.5 py-2.5 text-[15px] font-semibold transition-all duration-150 hover:scale-[1.03] active:scale-[1.06] ${
            isSupportActive
              ? 'scale-[1.02] border border-emerald-200 bg-emerald-50/90 font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border border-transparent text-slate-700 hover:bg-slate-100/80 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
          }`}
        >
          <Phone className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{t('navSupport')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <div className="th-backdrop" aria-hidden="true" />

      {/* Sliding Desktop Sidebar (animated translate-x) */}
      <aside
        aria-hidden={!desktopSidebarOpen}
        className={`th-glass-panel fixed inset-y-0 left-0 z-40 hidden w-[250px] border-r border-slate-200/85 shadow-sm transition-transform duration-300 ease-out md:block dark:border-white/10 dark:shadow-none ${
          desktopSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-full overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-50 flex md:hidden transition-opacity duration-300 ${
          mobileMenuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={t('toggleMenu')}
        aria-hidden={!mobileMenuOpen}
      >
        <div
          className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        />
        <div
          className={`th-glass-panel relative z-10 w-[272px] max-w-[85vw] border-r border-slate-200/80 shadow-2xl transition-transform duration-300 ease-out dark:border-white/10 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {sidebarContent}
        </div>
      </div>

      {/* Main Content */}
      <div
        className={`relative z-10 flex min-h-screen min-w-0 flex-col transition-[padding] duration-300 ease-out ${
          desktopSidebarOpen ? 'md:pl-[250px]' : 'md:pl-0'
        }`}
      >
        <header className="th-glass-panel sticky top-0 z-30 border-b border-slate-200/85 px-4 py-3 shadow-[0_1px_8px_-2px_rgba(15,23,42,0.06)] sm:px-6 lg:px-8 dark:border-white/10 dark:shadow-none">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleHamburgerClick}
                aria-label={t('toggleMenu')}
                aria-expanded={desktopSidebarOpen}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F172A] shadow-xs transition-all duration-150 hover:scale-105 hover:border-slate-300 hover:bg-slate-50 active:scale-110 dark:border-slate-700 dark:bg-[#1E232E] dark:text-slate-100 dark:hover:bg-[#252B38]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="truncate text-base font-extrabold text-[#0F172A] sm:text-xl dark:text-slate-100">
                {pageTitle}
              </h1>
            </div>

            {/* Right Header */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {primaryAction}

              <SelectMenu
                ariaLabel={t('languageTitle')}
                value={lang}
                onChange={(val) => setLang(val as AppLang)}
                compact
                options={[
                  { value: 'az', label: 'AZ' },
                  { value: 'ru', label: 'RU' },
                  { value: 'en', label: 'EN' },
                ]}
              />

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition-all duration-150 hover:scale-105 hover:border-slate-300 hover:bg-slate-50 active:scale-110 dark:border-slate-700 dark:bg-[#1E232E] dark:text-slate-300 dark:hover:bg-[#252B38]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-600" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenProfile();
                  setMobileMenuOpen(false);
                }}
                aria-label={t('navProfile')}
                aria-current={isProfileActive ? 'page' : undefined}
                title={user.fullName}
                className={`rounded-full ring-2 transition-transform duration-150 hover:scale-105 active:scale-110 focus-visible:outline-2 focus-visible:outline-[#265C8F] ${
                  isProfileActive
                    ? 'ring-[#265C8F] dark:ring-sky-400'
                    : 'ring-transparent hover:ring-[#265C8F]/40'
                }`}
              >
                <UserAvatar
                  name={user.fullName}
                  size="md"
                  avatarId={user.avatarId}
                  photoDataUrl={user.photoDataUrl}
                  plan={user.plan}
                />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
          <SmoothScrollStage viewKey={currentViewKey} index={currentNavIndex}>
            {children}
          </SmoothScrollStage>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label={t('toggleMenu')}
        className="th-glass-panel fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/85 px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_-4px_rgba(15,23,42,0.08)] md:hidden dark:border-white/10"
      >
        <div className="grid grid-flow-col auto-cols-fr gap-1">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const isActive = !isProfileActive && !isSupportActive && !isSearchActive && item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-transform duration-150 active:scale-105 ${
                  isActive
                    ? 'bg-sky-50 font-bold text-[#1E4B75] dark:bg-sky-950/60 dark:text-sky-200'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="max-w-full truncate px-1">{item.label}</span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span className="font-mono-num absolute right-2 top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cyan-600 px-1 text-[10px] font-bold text-white">
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
