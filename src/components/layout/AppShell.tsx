import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  Target,
  Vault,
} from 'lucide-react';
import { SYSTEM_CONFIG } from '@/config/system';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService } from '@/services/dataService';
import { AmbientVideoBackdrop } from '@/components/system/AmbientVideoBackdrop';
import { AssistantPanel } from '@/features/ai-assistant/AssistantPanel';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/quests', label: 'Quest Center', icon: CheckSquare },
  { to: '/goals', label: 'Goal System', icon: Target },
  { to: '/chronicle', label: 'Chronicle', icon: CalendarClock },
  { to: '/training', label: 'Training Room', icon: BookOpen },
  { to: '/vault', label: 'Memory Vault', icon: Vault },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/companion', label: 'AI Companion', icon: Sparkles },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { userId, isDemo, signOut } = useAuth();
  const { profileQuery, invalidateAll } = useSystemQueries();
  const mode = useSystemStore((s) => s.mode);
  const setMode = useSystemStore((s) => s.setMode);
  const isModeTransitioning = useSystemStore((s) => s.isModeTransitioning);
  const reducedMotion = useSystemStore((s) => s.reducedMotion);
  const location = useLocation();
  const navigate = useNavigate();

  const handleModeSwitch = async (nextMode: 'upgrade' | 'exam') => {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (userId) {
      try {
        await dataService.updateProfile(userId, { selected_mode: nextMode }, isDemo);
        invalidateAll();
      } catch {
        // non-blocking
      }
    }
    if (nextMode === 'exam' && location.pathname === '/') {
      navigate('/training');
    }
  };

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  return (
    <div className="relative min-h-screen flex flex-col lg:flex-row text-[#F5F3FF] system-grid-bg">
      <AmbientVideoBackdrop
        assetKey={mode === 'exam' ? 'examTraining' : 'systemCore'}
        opacityClass="opacity-20"
      />

      {/* Mode Transition Overlay */}
      <AnimatePresence>
        {isModeTransitioning && !reducedMotion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center bg-[#090914]/70 backdrop-blur-sm"
          >
            <div className="text-center">
              <p className="font-badge text-xs tracking-[0.28em] text-[#35D9F5] uppercase">
                Switching Protocol
              </p>
              <p className="font-display text-2xl text-[#F5F3FF] mt-2">
                {mode === 'exam' ? SYSTEM_CONFIG.modes.exam.label : SYSTEM_CONFIG.modes.upgrade.label}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#9B72FF]/15 bg-[#0E0D1B]/90 backdrop-blur-md z-30"
      >
        <div className="p-5 border-b border-[#9B72FF]/15 flex items-center gap-3">
          <img src="/assets/images/system-icon.svg" alt="" className="h-9 w-9" />
          <div>
            <p className="font-display text-base tracking-[0.14em] text-[#F5F3FF]">
              {SYSTEM_CONFIG.name}
            </p>
            <p className="font-data text-[10px] text-[#35D9F5] tracking-widest">
              {SYSTEM_CONFIG.shortTag}
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all',
                    isActive
                      ? 'bg-[#9B72FF]/18 text-[#F5F3FF] border border-[#9B72FF]/40 shadow-[0_0_16px_rgba(155,114,255,0.18)]'
                      : 'text-[#A5A0B8] hover:text-[#F5F3FF] hover:bg-[#1B1930]/60'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="font-data tracking-wide">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#9B72FF]/15">
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#A5A0B8] hover:bg-[#1B1930] hover:text-[#F87171] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>{isDemo ? 'Exit Demo Mode' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-[#9B72FF]/15 bg-[#090914]/80 backdrop-blur-md px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/assets/images/system-icon.svg" alt="" className="h-7 w-7 lg:hidden" />
            <div>
              <p className="font-data text-xs text-[#A5A0B8]">{todayFormatted}</p>
              <p className="text-sm font-medium text-[#F5F3FF]">
                {profileQuery.data?.display_name || 'Operator'}
              </p>
            </div>
            {isDemo && (
              <span className="rounded-full border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-2.5 py-0.5 font-data text-[10px] uppercase tracking-wider text-[#FBBF24]">
                Demo Mode
              </span>
            )}
          </div>

          {/* Highly Visible Mode Switcher */}
          <div
            role="group"
            aria-label="System Mode Switcher"
            className="inline-flex rounded-xl border border-[#9B72FF]/25 bg-[#141426] p-1"
          >
            <button
              type="button"
              onClick={() => void handleModeSwitch('upgrade')}
              className={cn(
                'px-3 py-1.5 rounded-lg font-display text-[11px] tracking-wider transition-all cursor-pointer',
                mode === 'upgrade'
                  ? 'bg-[#9B72FF] text-[#090914] font-semibold'
                  : 'text-[#A5A0B8] hover:text-[#F5F3FF]'
              )}
            >
              UPGRADE
            </button>
            <button
              type="button"
              onClick={() => void handleModeSwitch('exam')}
              className={cn(
                'px-3 py-1.5 rounded-lg font-display text-[11px] tracking-wider transition-all cursor-pointer',
                mode === 'exam'
                  ? 'bg-[#35D9F5] text-[#090914] font-semibold'
                  : 'text-[#A5A0B8] hover:text-[#F5F3FF]'
              )}
            >
              EXAM
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 px-4 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#9B72FF]/20 bg-[#0E0D1B]/95 backdrop-blur-md px-2 py-1.5 flex items-center justify-around"
      >
        {[NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[3], NAV_ITEMS[4], NAV_ITEMS[8]].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-data',
                  isActive ? 'text-[#35D9F5]' : 'text-[#A5A0B8]'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Persistent Floating AI Companion (hidden on dedicated /companion page) */}
      {location.pathname !== '/companion' && <AssistantPanel />}
    </div>
  );
}
