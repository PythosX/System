export interface SystemIdentityConfig {
  name: string;
  shortTag: string;
  tagline: string;
  version: string;
  modes: {
    upgrade: {
      id: 'upgrade';
      label: string;
      subtitle: string;
      accent: string;
    };
    exam: {
      id: 'exam';
      label: string;
      subtitle: string;
      accent: string;
    };
  };
  progression: {
    xpPerTask: number;
    xpPerCriticalTask: number;
    xpPerMilestone: number;
    xpPerStudySession: number;
    xpPerLevelBase: number;
  };
}

export const SYSTEM_CONFIG: SystemIdentityConfig = {
  name: 'SYSTEM',
  shortTag: 'SYS // v1.0',
  tagline: 'Personal Intelligence & Progression Interface',
  version: '1.0.0',
  modes: {
    upgrade: {
      id: 'upgrade',
      label: 'UPGRADE MODE',
      subtitle: 'Personal Productivity & Life Architecture',
      accent: '#9B72FF',
    },
    exam: {
      id: 'exam',
      label: 'EXAM MODE',
      subtitle: 'Adaptive Academic Training Room',
      accent: '#35D9F5',
    },
  },
  progression: {
    xpPerTask: 25,
    xpPerCriticalTask: 50,
    xpPerMilestone: 60,
    xpPerStudySession: 40,
    xpPerLevelBase: 150,
  },
};
