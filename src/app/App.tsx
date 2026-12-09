import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { AppShell } from '@/components/layout/AppShell';
import { SystemNotificationLayer } from '@/components/system/SystemNotificationLayer';
import { AuthPage } from '@/features/auth/AuthPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';

const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const QuestCenterPage = lazy(() =>
  import('@/features/tasks/QuestCenterPage').then((m) => ({ default: m.QuestCenterPage }))
);
const GoalSystemPage = lazy(() =>
  import('@/features/goals/GoalSystemPage').then((m) => ({ default: m.GoalSystemPage }))
);
const ChroniclePage = lazy(() =>
  import('@/features/calendar/ChroniclePage').then((m) => ({ default: m.ChroniclePage }))
);
const TrainingRoomPage = lazy(() =>
  import('@/features/exam-mode/TrainingRoomPage').then((m) => ({ default: m.TrainingRoomPage }))
);
const MemoryVaultPage = lazy(() =>
  import('@/features/memory/MemoryVaultPage').then((m) => ({ default: m.MemoryVaultPage }))
);
const InsightsPage = lazy(() =>
  import('@/features/analytics/InsightsPage').then((m) => ({ default: m.InsightsPage }))
);
const CompanionPage = lazy(() =>
  import('@/features/ai-assistant/CompanionPage').then((m) => ({ default: m.CompanionPage }))
);
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="py-16 text-center font-data text-xs text-[#35D9F5] animate-pulse">
      SYSTEM // Loading module...
    </div>
  );
}

function AuthenticatedRoutes() {
  const { userId, loading } = useAuth();
  const { profileQuery } = useSystemQueries();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090914] font-display text-sm text-[#35D9F5]">
        INITIALIZING SYSTEM...
      </div>
    );
  }

  if (!userId) {
    return <AuthPage />;
  }

  if (profileQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090914] font-display text-sm text-[#35D9F5]">
        LOADING PROFILE...
      </div>
    );
  }

  if (profileQuery.data && !profileQuery.data.onboarding_completed) {
    return <OnboardingPage />;
  }

  return (
    <AppShell>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/quests" element={<QuestCenterPage />} />
          <Route path="/goals" element={<GoalSystemPage />} />
          <Route path="/chronicle" element={<ChroniclePage />} />
          <Route path="/training" element={<TrainingRoomPage />} />
          <Route path="/vault" element={<MemoryVaultPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/companion" element={<CompanionPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AuthenticatedRoutes />
          <SystemNotificationLayer />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
