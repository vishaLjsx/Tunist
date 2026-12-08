import { NavLink, Link } from 'react-router-dom';
import {
  HiCloudArrowUp,
  HiHeart,
  HiHome,
  HiMagnifyingGlass,
  HiOutlineHome,
  HiOutlineSparkles,
  HiOutlineSquares2X2,
  HiSparkles,
  HiSquares2X2,
  HiXMark,
} from 'react-icons/hi2';
import logo from '../assets/tunist-logo.png';
import { thumb } from '../utils/helpers';
import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';

const NAV = [
  { to: '/', label: 'Home', icon: HiOutlineHome, activeIcon: HiHome, end: true },
  { to: '/songs', label: 'Search', icon: HiMagnifyingGlass, activeIcon: HiMagnifyingGlass },
  { to: '/albums', label: 'Albums', icon: HiOutlineSquares2X2, activeIcon: HiSquares2X2 },
  {
    to: '/recommendations',
    label: 'Mood Mix',
    icon: HiOutlineSparkles,
    activeIcon: HiSparkles,
  },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
    isActive ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-white'
  }`;

const Sidebar = ({ open, onClose }) => {
  const { isAdmin, likedIds } = useAuth();
  const { albums } = useLibrary();

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-2 bg-black p-2 transition-transform duration-300 lg:static lg:z-auto lg:w-64 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Main navigation"
      >
        <div className="rounded-lg bg-neutral-900 p-4">
          <div className="mb-4 flex items-center justify-between">
            <Link to="/" onClick={onClose} className="flex items-center gap-2.5">
              <img src={logo} alt="" className="h-9 w-9 rounded-lg" />
              <span className="font-display text-2xl font-bold tracking-wide">Tunist</span>
            </Link>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-neutral-400 hover:text-white lg:hidden"
              aria-label="Close menu"
            >
              <HiXMark className="h-6 w-6" />
            </button>
          </div>
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} onClick={onClose} className={linkClass}>
                {({ isActive }) => {
                  const Icon = isActive ? item.activeIcon : item.icon;
                  return (
                    <>
                      <Icon className="h-6 w-6" />
                      {item.label}
                    </>
                  );
                }}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-neutral-900 p-2">
          <h2 className="px-3 pb-2 pt-3 text-sm font-semibold text-neutral-400">Your Library</h2>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            <NavLink
              to="/liked"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md p-2 transition-colors ${
                  isActive ? 'bg-neutral-800' : 'hover:bg-neutral-800/60'
                }`
              }
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-gradient-to-br from-violet-600 to-sky-400">
                <HiHeart className="h-5 w-5 text-white" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-white">Liked Songs</span>
                <span className="block text-xs text-neutral-400">
                  Playlist · {likedIds.size} {likedIds.size === 1 ? 'song' : 'songs'}
                </span>
              </span>
            </NavLink>

            {albums.map((album) => (
              <NavLink
                key={album.id}
                to={`/album/${album.id}`}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md p-2 transition-colors ${
                    isActive ? 'bg-neutral-800' : 'hover:bg-neutral-800/60'
                  }`
                }
              >
                <img
                  src={thumb(album.thumbnail, 44)}
                  alt=""
                  className="h-11 w-11 shrink-0 rounded object-cover"
                  loading="lazy"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-white">
                    {album.title}
                  </span>
                  <span className="block text-xs text-neutral-400">Album</span>
                </span>
              </NavLink>
            ))}
          </div>

          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={onClose}
              className="mt-2 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <HiCloudArrowUp className="h-5 w-5" />
              Admin Studio
            </NavLink>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
