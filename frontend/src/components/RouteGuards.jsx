import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ErrorState, FullScreenLoader } from './States';

/** Only signed-in users. While the saved session is being verified, show a loader. */
export const PrivateRoute = () => {
  const { status, error, retry, logout } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullScreenLoader label="Signing you in…" />;

  if (status === 'error') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-6">
        <ErrorState title="Can't reach Tunist right now" message={error} onRetry={retry} />
        <button onClick={logout} className="text-sm text-neutral-400 underline hover:text-white">
          Sign out instead
        </button>
      </div>
    );
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
};

/** Login/register: bounce users who are already signed in back into the app. */
export const GuestRoute = () => {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'authenticated') {
    return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  }
  return <Outlet />;
};

/** Admin-only pages. The admin service enforces this too; this just hides the UI. */
export const AdminRoute = () => {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return (
      <ErrorState
        title="Admins only"
        message="You need an admin account to manage the music library."
      />
    );
  }
  return <Outlet />;
};
