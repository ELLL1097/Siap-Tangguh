import type { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Backpack,
  BarChart3,
  LogIn,
  LogOut,
  Map as MapIcon,
  Moon,
  Radio,
  ShieldAlert,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { AppTab } from '../types/disaster';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  realtimeConnected: boolean;
  isSupabaseReady: boolean;
  activeReportsCount: number;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: typeof MapIcon;
}> = [
  { id: 'map', label: 'Peta Mitigasi', shortLabel: 'Peta', icon: MapIcon },
  { id: 'dashboard', label: 'Status Wilayah', shortLabel: 'Dashboard', icon: BarChart3 },
  { id: 'report', label: 'Lapor Darurat', shortLabel: 'Lapor', icon: AlertTriangle },
  { id: 'kit-ai', label: 'Tas Siaga & AI', shortLabel: 'Siaga & AI', icon: Backpack },
];

export function Navbar({
  activeTab,
  onSelectTab,
  user,
  onOpenAuth,
  onSignOut,
  isDark,
  onToggleTheme,
  realtimeConnected,
  isSupabaseReady,
  activeReportsCount,
}: NavbarProps) {
  return (
    <>
      {/* Desktop & Mobile Top Command Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('map')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-orange-500 text-white shadow-md shadow-red-600/20">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                  SiagaTangguh
                </span>
                <span className="hidden rounded-md border border-orange-500/30 bg-orange-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 sm:inline-block">
                  KITA TANGGUH 2026–2029
                </span>
              </div>
              <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Mitigasi Bencana • Pontianak & Kubu Raya
              </p>
            </div>
          </button>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/90 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? item.id === 'report'
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'bg-slate-900 text-white shadow-sm dark:bg-blue-600'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'map' && activeReportsCount > 0 && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-red-500/15 text-red-600 dark:text-red-400'
                      }`}
                    >
                      {activeReportsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities: Connection Status + Theme + Auth */}
          <div className="flex items-center gap-2">
            {/* Live Indicator */}
            <div
              title={
                isSupabaseReady
                  ? realtimeConnected
                    ? 'Terhubung ke Supabase Realtime'
                    : 'Menghubungkan ke Supabase Realtime...'
                  : 'Mode Simulasi Lokal (Konfigurasikan .env untuk live database)'
              }
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:flex ${
                isSupabaseReady && realtimeConnected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 ${
                  isSupabaseReady && realtimeConnected ? 'animate-pulse' : ''
                }`}
              />
              <span>
                {isSupabaseReady && realtimeConnected ? 'Live Radar' : 'Simulasi Lokal'}
              </span>
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Auth Control */}
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 md:flex">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="max-w-[130px] truncate">{user.email}</span>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-red-500/40 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk / Daftar</span>
              </button>
            )}
          </div>
        </div>

        {/* Tablet Secondary Tab Strip (md to lg) */}
        <div className="hidden border-t border-slate-200/80 px-4 py-1.5 dark:border-slate-800 md:flex lg:hidden">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-center gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? item.id === 'report'
                        ? 'bg-red-600 text-white'
                        : 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                isActive
                  ? item.id === 'report'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.shortLabel}</span>
              {item.id === 'map' && activeReportsCount > 0 && (
                <span className="absolute right-4 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
                  {activeReportsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
