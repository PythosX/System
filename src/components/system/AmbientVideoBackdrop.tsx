import { useEffect, useState } from 'react';
import { VIDEO_ASSETS } from '@/config/assets';
import { useSystemStore } from '@/store/useSystemStore';
import { cn } from '@/lib/utils';

interface AmbientVideoBackdropProps {
  assetKey: keyof typeof VIDEO_ASSETS;
  opacityClass?: string;
  className?: string;
}

export function AmbientVideoBackdrop({
  assetKey,
  opacityClass = 'opacity-25',
  className,
}: AmbientVideoBackdropProps) {
  const reducedMotion = useSystemStore((s) => s.reducedMotion);
  const [videoFailed, setVideoFailed] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [isNarrowMobile, setIsNarrowMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', onChange);

    const checkMobile = () => setIsNarrowMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const spec = VIDEO_ASSETS[assetKey];
  const disableVideo = reducedMotion || prefersReduced || videoFailed || (isNarrowMobile && !spec.critical);

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none fixed inset-0 -z-10 overflow-hidden', className)}
      style={{ background: spec.fallbackGradient }}
    >
      {!disableVideo && (
        <video
          key={spec.src}
          src={spec.src}
          muted
          loop
          autoPlay
          playsInline
          preload={spec.critical ? 'auto' : 'metadata'}
          onError={() => setVideoFailed(true)}
          className={cn('h-full w-full object-cover transition-opacity duration-700', opacityClass)}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#090914]/65 via-[#090914]/75 to-[#090914]/95" />
    </div>
  );
}
