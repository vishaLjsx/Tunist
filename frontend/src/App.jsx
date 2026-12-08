import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { AdminRoute, GuestRoute, PrivateRoute } from './components/RouteGuards';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Albums from './pages/Albums';
import AlbumDetail from './pages/AlbumDetail';
import Songs from './pages/Songs';
import LikedSongs from './pages/LikedSongs';
import MusicRecommendations from './pages/MusicRecommendation';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import ErrorPage from './pages/ErrorPage';

const App = () => (
  <Routes>
    <Route element={<GuestRoute />}>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Route>

    <Route element={<PrivateRoute />}>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/songs" element={<Songs />} />
        <Route path="/albums" element={<Albums />} />
        <Route path="/album/:id" element={<AlbumDetail />} />
        <Route path="/liked" element={<LikedSongs />} />
        <Route path="/recommendations" element={<MusicRecommendations />} />
        <Route path="/profile" element={<Profile />} />
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<Admin />} />
          <Route path="/upload-form" element={<Navigate to="/admin" replace />} />
        </Route>
        <Route path="*" element={<ErrorPage />} />
      </Route>
    </Route>
  </Routes>
);

export default App;
