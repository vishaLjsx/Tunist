import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';
import Player from './Player';

const Layout = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  // The page scrolls inside <main>, so reset it on navigation.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex h-screen flex-col bg-black">
      <div className="flex min-h-0 flex-1 gap-2 lg:p-2 lg:pb-0">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
        <main
          ref={mainRef}
          className="relative min-w-0 flex-1 overflow-y-auto bg-gradient-to-b from-neutral-900 to-neutral-950 lg:rounded-lg"
        >
          <Header onMenuClick={() => setMenuOpen(true)} />
          <div className="px-4 pb-10 sm:px-6">
            <Outlet />
          </div>
          <Footer />
        </main>
      </div>
      <Player />
    </div>
  );
};

export default Layout;
