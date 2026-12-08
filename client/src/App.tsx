import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/shell/Footer.tsx';
import { MobileTabBar } from './components/shell/MobileTabBar.tsx';
import { SkipLink } from './components/shell/SkipLink.tsx';
import { TopBar } from './components/shell/TopBar.tsx';
import { SkeletonPage } from './components/ui/Skeleton.tsx';
import { AuthProvider, useAuth } from './lib/auth.tsx';
import { GroupDetail } from './pages/GroupDetail.tsx';
import { Groups } from './pages/Groups.tsx';
import { Home } from './pages/Home.tsx';
import { Login } from './pages/Login.tsx';
import { Matches } from './pages/Matches.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Profile } from './pages/Profile.tsx';
import { Register } from './pages/Register.tsx';
import { Stats } from './pages/Stats.tsx';

function RequireAuth({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  if (state.status === 'loading') return <SkeletonPage label="Restoring your session…" />;
  if (state.status === 'signedOut') return <Navigate to="/login" replace />;
  return children;
}

/** Signed-in players skip the landing page and go straight to their matches. */
function HomeRoute() {
  const { state } = useAuth();
  if (state.status === 'signedIn') return <Navigate to="/matches" replace />;
  return <Home />;
}

/** New pages start at the top (query-only changes, like filters, keep the scroll). */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const BASE_TITLE = 'FAZE — find your group';
const ROUTE_TITLES: Record<string, string> = {
  '/login': 'Log in',
  '/register': 'Create an account',
  '/profile': 'Profile',
  '/groups': 'Groups',
  '/matches': 'Matches',
  '/stats': 'Stats',
};

/** Keeps `document.title` in step with the route ("Matches · FAZE"). */
function DocumentTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    let page = ROUTE_TITLES[path];
    if (!page && /^\/groups\/[^/]+$/.test(path)) page = 'Group';
    else if (!page && path !== '/') page = 'Page not found';
    document.title = page ? `${page} · FAZE` : BASE_TITLE;
  }, [pathname]);
  return null;
}

/** Top bar, content, footer and (signed-in phones) the bottom tab bar. */
function Layout({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  const signedIn = state.status === 'signedIn';
  return (
    <>
      <SkipLink />
      <ScrollToTop />
      <DocumentTitle />
      <TopBar />
      <div
        id="content"
        tabIndex={-1}
        className="flex-1 outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
      >
        {children}
      </div>
      <div
        className={signedIn ? 'pb-[calc(3.5rem+env(safe-area-inset-bottom))] sm:pb-0' : undefined}
      >
        <Footer />
      </div>
      {signedIn ? <MobileTabBar /> : null}
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Layout>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/profile"
              element={
                <RequireAuth>
                  <Profile />
                </RequireAuth>
              }
            />
            <Route
              path="/groups"
              element={
                <RequireAuth>
                  <Groups />
                </RequireAuth>
              }
            />
            <Route
              path="/groups/:id"
              element={
                <RequireAuth>
                  <GroupDetail />
                </RequireAuth>
              }
            />
            <Route
              path="/matches"
              element={
                <RequireAuth>
                  <Matches />
                </RequireAuth>
              }
            />
            <Route
              path="/stats"
              element={
                <RequireAuth>
                  <Stats />
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
