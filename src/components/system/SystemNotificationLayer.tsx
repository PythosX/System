import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Bell, CheckCircle2, Sparkles, Trophy, X } from 'lucide-react';
import { useSystemStore } from '@/store/useSystemStore';
import { Button } from '@/components/ui/Button';

export function SystemNotificationLayer() {
  const notifications = useSystemStore((s) => s.notifications);
  const dismissNotification = useSystemStore((s) => s.dismissNotification);
  const milestone = useSystemStore((s) => s.milestoneCelebration);
  const dismissMilestone = useSystemStore((s) => s.dismissMilestone);
  const reducedMotion = useSystemStore((s) => s.reducedMotion);

  return (
    <>
      {/* HUD Toast Stack */}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pointer-events-none"
      >
        <AnimatePresence>
          {notifications.map((n) => (
            <motion.div
              key={n.id}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto system-panel-elevated rounded-xl p-3.5 flex items-start gap-3"
            >
              <div className="mt-0.5 shrink-0">
                {n.kind === 'error' ? (
                  <AlertCircle className="h-4 w-4 text-[#F87171]" />
                ) : n.kind === 'achievement' ? (
                  <Trophy className="h-4 w-4 text-[#F05BCB]" />
                ) : n.kind === 'reminder_upcoming' ? (
                  <Bell className="h-4 w-4 text-[#35D9F5]" />
                ) : n.kind === 'ai_response' ? (
                  <Sparkles className="h-4 w-4 text-[#9B72FF]" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display text-xs tracking-wider text-[#F5F3FF] uppercase">
                  {n.title}
                </p>
                <p className="text-xs text-[#A5A0B8] mt-0.5 break-words">{n.message}</p>
                {n.actionLabel && n.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      n.onAction?.();
                      dismissNotification(n.id);
                    }}
                    className="mt-1.5 text-xs font-medium text-[#35D9F5] hover:underline cursor-pointer"
                  >
                    {n.actionLabel}
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissNotification(n.id)}
                className="text-[#716B86] hover:text-[#F5F3FF] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Optional Dismissible Milestone Celebration */}
      <AnimatePresence>
        {milestone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#090914]/85 backdrop-blur-md p-4"
            role="dialog"
            aria-modal="true"
            aria-label={milestone.title}
          >
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative w-full max-w-md overflow-hidden rounded-2xl system-panel-elevated p-6 text-center"
            >
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F05BCB]/15 border border-[#F05BCB]/40">
                <Trophy className="h-7 w-7 text-[#F05BCB]" />
              </div>
              <p className="font-badge text-[10px] tracking-[0.22em] text-[#35D9F5] uppercase">
                System Milestone Unlocked
              </p>
              <h2 className="font-display text-xl text-[#F5F3FF] mt-2">{milestone.title}</h2>
              <p className="text-sm text-[#A5A0B8] mt-2">{milestone.subtitle}</p>
              <Button onClick={dismissMilestone} className="mt-6 w-full">
                Continue
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
