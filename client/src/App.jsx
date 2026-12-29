import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import { EnvironmentProvider } from "./context/EnvironmentContext";
import { HistoryProvider } from "./context/HistoryContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AuthLayout from "./components/auth/AuthLayout";
import AppShell from "./components/layout/AppShell";
import DashboardPage from "./pages/DashboardPage";

// Lazy-loaded route chunks for smaller initial bundle and faster first paint
const RequestWorkspacePage = lazy(() => import("./pages/RequestWorkspacePage"));
const CollectionsPage = lazy(() => import("./pages/CollectionsPage"));
const CollectionDetailPage = lazy(() => import("./pages/CollectionDetailPage"));
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const EnvironmentsPage = lazy(() => import("./pages/EnvironmentsPage"));
const DocsPage = lazy(() => import("./pages/DocsPage"));
const PublicDocPage = lazy(() => import("./pages/PublicDocPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function PageFallback() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-2.5 text-center">
      <Loader2 className="h-5 w-5 text-terracotta animate-spin" strokeWidth={2} />
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
        Loading view…
      </span>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <EnvironmentProvider>
        <HistoryProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route element={<AppShell />}>
                  {/* Public routes */}
                  <Route path="/" element={<DashboardPage />} />
                  <Route element={<AuthLayout />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                  </Route>
                  <Route path="/docs/share/:token" element={<PublicDocPage />} />

                  {/* Protected user-scoped routes */}
                  <Route
                    path="/workspace"
                    element={
                      <ProtectedRoute>
                        <RequestWorkspacePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/collections"
                    element={
                      <ProtectedRoute>
                        <CollectionsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/collections/:id"
                    element={
                      <ProtectedRoute>
                        <CollectionDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/history"
                    element={
                      <ProtectedRoute>
                        <HistoryPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/environments"
                    element={
                      <ProtectedRoute>
                        <EnvironmentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/docs"
                    element={
                      <ProtectedRoute>
                        <DocsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </HistoryProvider>
      </EnvironmentProvider>
    </AuthProvider>
  );
}

export default App;
