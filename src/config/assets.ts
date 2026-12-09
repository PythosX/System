export interface VideoAssetSpec {
  id: string;
  src: string;
  originalName: string;
  role: string;
  resolution: string;
  fps: number;
  sizeMB: number;
  fallbackGradient: string;
  critical?: boolean;
}

export interface FontAssetSpec {
  family: string;
  role: string;
  weights: string;
  license: string;
}

export const VIDEO_ASSETS: Record<string, VideoAssetSpec> = {
  systemCore: {
    id: 'systemCore',
    src: '/assets/videos/system-core-bg.mp4',
    originalName: '13039539_1920_1080_30fps.mp4',
    role: 'Main System & Dashboard ambient backdrop',
    resolution: '1920x1080',
    fps: 30,
    sizeMB: 4.05,
    fallbackGradient: 'radial-gradient(circle at 25% 20%, rgba(155, 114, 255, 0.16), transparent 55%), linear-gradient(135deg, #090914 0%, #0E0D1B 100%)',
    critical: true,
  },
  hudFrame: {
    id: 'hudFrame',
    src: '/assets/videos/hud-interface-frame.mp4',
    originalName: 'vecteezy_abstract-hi-tech-hud-sci-fi-display-interface-frame-digital_29763564.mp4',
    role: 'AI activation & HUD notification overlay',
    resolution: '1920x1080',
    fps: 30,
    sizeMB: 0.71,
    fallbackGradient: 'radial-gradient(circle at 50% 50%, rgba(53, 217, 245, 0.14), transparent 60%), #090914',
    critical: true,
  },
  upgradeAtmosphere: {
    id: 'upgradeAtmosphere',
    src: '/assets/videos/upgrade-atmosphere.mp4',
    originalName: '12352337-hd_1920_1080_60fps.mp4',
    role: 'Onboarding & Upgrade Mode ambient',
    resolution: '1920x1080',
    fps: 60,
    sizeMB: 13.82,
    fallbackGradient: 'radial-gradient(circle at 75% 25%, rgba(155, 114, 255, 0.2), transparent 55%), #090914',
  },
  examTraining: {
    id: 'examTraining',
    src: '/assets/videos/exam-training-bg.mp4',
    originalName: '16323379_1920_1080_30fps.mp4',
    role: 'Exam Mode Training Room backdrop',
    resolution: '1920x1080',
    fps: 30,
    sizeMB: 14.55,
    fallbackGradient: 'radial-gradient(circle at 30% 30%, rgba(53, 217, 245, 0.18), transparent 55%), #090914',
  },
  milestoneCelebration: {
    id: 'milestoneCelebration',
    src: '/assets/videos/milestone-celebration.mp4',
    originalName: '6037155-hd_4096_2160_30fps.mp4',
    role: 'Level-up & major achievement sequence',
    resolution: '4096x2160',
    fps: 30,
    sizeMB: 17.57,
    fallbackGradient: 'radial-gradient(circle at 50% 50%, rgba(240, 91, 203, 0.22), rgba(155, 114, 255, 0.12), #090914)',
  },
  modeTransition: {
    id: 'modeTransition',
    src: '/assets/videos/mode-transition.mp4',
    originalName: '5223113-hd_3840_2160_30fps.mp4',
    role: 'Mode-switch portal transition',
    resolution: '3840x2160',
    fps: 30,
    sizeMB: 29.77,
    fallbackGradient: 'linear-gradient(120deg, rgba(155, 114, 255, 0.18), rgba(53, 217, 245, 0.18)), #090914',
  },
  authPortal: {
    id: 'authPortal',
    src: '/assets/videos/auth-portal-bg.mp4',
    originalName: '12700009_1920_1080_30fps.mp4',
    role: 'Authentication portal atmosphere',
    resolution: '1920x1080',
    fps: 30,
    sizeMB: 32.18,
    fallbackGradient: 'radial-gradient(circle at 50% 30%, rgba(155, 114, 255, 0.2), transparent 65%), #090914',
  },
  chronicleAmbient: {
    id: 'chronicleAmbient',
    src: '/assets/videos/chronicle-ambient.mp4',
    originalName: '15274579_3840_2160_24fps.mp4',
    role: 'Chronicle & timeline ambient layer',
    resolution: '3840x2160',
    fps: 24,
    sizeMB: 38.77,
    fallbackGradient: 'radial-gradient(circle at 80% 70%, rgba(53, 217, 245, 0.12), transparent 55%), #090914',
  },
  vaultAmbient: {
    id: 'vaultAmbient',
    src: '/assets/videos/vault-ambient.mp4',
    originalName: '15718022_1920_1080_30fps.mp4',
    role: 'Memory Vault ambient layer',
    resolution: '1920x1080',
    fps: 30,
    sizeMB: 50.46,
    fallbackGradient: 'radial-gradient(circle at 20% 80%, rgba(240, 91, 203, 0.12), transparent 55%), #090914',
  },
};

export const FONT_ASSETS: FontAssetSpec[] = [
  {
    family: 'Orbitron',
    role: 'System headings, special labels, level indicators',
    weights: '400–900 (Variable + Static)',
    license: 'SIL Open Font License 1.1',
  },
  {
    family: 'Space Grotesk',
    role: 'Main headings, dashboard titles, readable UI body',
    weights: '300–700 (Variable + Static)',
    license: 'SIL Open Font License 1.1',
  },
  {
    family: 'Oxanium',
    role: 'Navigation, numerical statistics, compact data',
    weights: '200–800 (Variable + Static)',
    license: 'SIL Open Font License 1.1',
  },
  {
    family: 'Michroma',
    role: 'Minimalist system badges and ultra-wide headers',
    weights: '400',
    license: 'SIL Open Font License 1.1',
  },
];
