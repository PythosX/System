import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { Mic, Sparkles, Volume2 } from 'lucide-react';
import { useSystemStore, type OrbState } from '@/store/useSystemStore';
import { cn } from '@/lib/utils';

interface AIOrbProps {
  state?: OrbState;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  label?: string;
}

export function AIOrb({ state: propState, size = 'md', onClick, label = 'Toggle AI Companion' }: AIOrbProps) {
  const storeState = useSystemStore((s) => s.orbState);
  const reducedMotion = useSystemStore((s) => s.reducedMotion);
  const mode = useSystemStore((s) => s.mode);
  const state = propState ?? storeState;
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion || !ringRef.current) return;
    const el = ringRef.current;
    gsap.killTweensOf(el);

    if (state === 'thinking') {
      gsap.to(el, { rotation: 360, duration: 1.8, repeat: -1, ease: 'none' });
    } else if (state === 'listening') {
      gsap.to(el, { scale: 1.18, opacity: 0.9, duration: 0.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    } else {
      gsap.set(el, { rotation: 0, scale: 1, opacity: 0.65 });
    }

    return () => {
      gsap.killTweensOf(el);
    };
  }, [state, reducedMotion]);

  const dimensions = {
    sm: 'h-10 w-10',
    md: 'h-14 w-14',
    lg: 'h-24 w-24',
  }[size];

  const isExam = mode === 'exam';
  const primaryColor = isExam ? '#35D9F5' : '#9B72FF';
  const secondaryColor = state === 'listening' ? '#F05BCB' : isExam ? '#9B72FF' : '#35D9F5';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-orb-state={state}
      className={cn(
        'relative inline-flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#35D9F5] cursor-pointer group',
        dimensions
      )}
    >
      {/* Outer energy ring */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-dashed"
        style={{
          borderColor: secondaryColor,
          boxShadow: `0 0 22px ${primaryColor}55`,
        }}
      />

      {/* Core animated sphere */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : state === 'idle'
            ? { scale: [1, 1.04, 1], y: [0, -2, 0] }
            : state === 'responding'
            ? { scale: [1, 1.1, 0.98, 1.06, 1] }
            : state === 'listening'
            ? { scale: [1, 1.08, 1] }
            : { scale: 1 }
        }
        transition={{
          duration: state === 'idle' ? 3.4 : 0.9,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="relative flex h-[78%] w-[78%] items-center justify-center rounded-full border border-white/20"
        style={{
          background: `radial-gradient(circle at 32% 30%, #F5F3FF 0%, ${primaryColor} 42%, ${secondaryColor} 85%, #090914 100%)`,
          boxShadow: `inset 0 0 12px rgba(255,255,255,0.35), 0 0 24px ${primaryColor}66`,
        }}
      >
        {state === 'listening' ? (
          <Mic className="h-4 w-4 text-[#090914]" />
        ) : state === 'responding' ? (
          <Volume2 className="h-4 w-4 text-[#090914]" />
        ) : (
          <Sparkles className="h-4 w-4 text-[#090914]" />
        )}
      </motion.div>
    </button>
  );
}
