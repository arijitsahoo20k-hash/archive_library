import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './providers/AuthProvider.jsx';
import LibraryProvider from './providers/LibraryProvider.jsx';
import AppShell from '../components/layout/AppShell.jsx';

const Login = lazy(() => import('../pages/Login.jsx'));
const Signup = lazy(() => import('../pages/Signup.jsx'));
const ResetPassword = lazy(() => import('../pages/ResetPassword.jsx'));
const Home = lazy(() => import('../pages/Home.jsx'));
const SubjectPage = lazy(() => import('../pages/SubjectPage.jsx'));
const FolderPage = lazy(() => import('../pages/FolderPage.jsx'));
const ReaderPage = lazy(() => import('../pages/ReaderPage.jsx'));
const RecentPage = lazy(() => import('../pages/RecentPage.jsx'));
const FavouritesPage = lazy(() => import('../pages/FavouritesPage.jsx'));
const SearchPage = lazy(() => import('../pages/SearchPage.jsx'));
const SettingsPage = lazy(() => import('../pages/SettingsPage.jsx'));
const NotFound = lazy(() => import('../pages/NotFound.jsx'));

const Loader = () => <div className="center-screen muted" role="status">Loading</div>;

function RequireAuth() {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <LibraryProvider><Outlet /></LibraryProvider>;
}
function GuestOnly() {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loader />;
  return user ? <Navigate to={loc.state?.from || '/'} replace /> : <Outlet />;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<RequireAuth />}>
          <Route path="/read/:fileId" element={<ReaderPage />} />
          <Route element={<AppShell />}>
            <Route index element={<Home />} />
            <Route path="/subject/:subjectId" element={<SubjectPage />} />
            <Route path="/subject/:subjectId/folder/:folderId" element={<FolderPage />} />
            <Route path="/recent" element={<RecentPage />} />
            <Route path="/favourites" element={<FavouritesPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
