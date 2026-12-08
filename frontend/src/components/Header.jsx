import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HiArrowRightOnRectangle,
  HiBars3,
  HiChevronDown,
  HiCloudArrowUp,
  HiOutlineUserCircle,
} from 'react-icons/hi2';
import { useAuth } from '../contexts/AuthContext';
import { initials } from '../utils/helpers';

const Header = ({ onMenuClick }) => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onEsc = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-neutral-900/80 px-4 py-3 backdrop-blur-md sm:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-full bg-black/40 p-2 text-neutral-200 hover:text-white lg:hidden"
        aria-label="Open menu"
      >
        <HiBars3 className="h-6 w-6" />
      </button>
      <div className="hidden lg:block" />

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="flex items-center gap-2 rounded-full bg-black/60 py-1 pl-1 pr-3 text-sm font-semibold transition hover:bg-black"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-sky-500 text-xs font-bold">
            {initials(user?.name)}
          </span>
          <span className="hidden max-w-[10rem] truncate sm:inline">{user?.name}</span>
          <HiChevronDown className="h-4 w-4 text-neutral-400" />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-56 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900 py-1 shadow-2xl"
          >
            <div className="border-b border-neutral-800 px-4 py-3">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="truncate text-xs text-neutral-400">{user?.email}</p>
            </div>
            <Link
              to="/profile"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-neutral-800"
            >
              <HiOutlineUserCircle className="h-5 w-5" /> Profile
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-neutral-800"
              >
                <HiCloudArrowUp className="h-5 w-5" /> Admin Studio
              </Link>
            )}
            <button
              role="menuitem"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-neutral-800"
            >
              <HiArrowRightOnRectangle className="h-5 w-5" /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
