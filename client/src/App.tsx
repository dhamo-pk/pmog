import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthGuard } from '@/components/auth/auth-guard';
import { ProjectLayout } from '@/components/layout/project-layout';

const LoginPage = lazy(() => import('@/pages/login'));
const DashboardPage = lazy(() => import('@/pages/dashboard'));
const BoardPage = lazy(() => import('@/pages/board'));
const BacklogPage = lazy(() => import('@/pages/backlog'));
const SprintPage = lazy(() => import('@/pages/sprint'));
const SettingsPage = lazy(() => import('@/pages/settings'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex h-screen items-center justify-center" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-indigo-500" aria-hidden="true" />
      <span className="sr-only">Loading page...</span>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<AuthGuard />}>
              <Route path="/" element={<DashboardPage />} />

              <Route path="/:projectId" element={<ProjectLayout />}>
                <Route path="board" element={<BoardPage />} />
                <Route path="backlog" element={<BacklogPage />} />
                <Route path="sprint" element={<SprintPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
