import { Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import TopBar from '../components/TopBar.jsx';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import Sidebars from '../components/Sidebars.jsx';
import WhatsAppBot from '../components/WhatsAppBot.jsx';
import MobileBar from '../components/MobileBar.jsx';
import OfferModal from '../components/OfferModal.jsx';
import { Loader } from '../components/ui.jsx';
import useScrollReveal from '../hooks/useScrollReveal.js';
import ScrollManager from './ScrollManager.jsx';

// Pages where marketing extras (side tabs and offer panels) would get in the way.
const QUIET = /^\/(dashboard|login|register|forgot-password|reset-password|order)(\/|$)/;

export default function Layout() {
  const { pathname } = useLocation();
  const quiet = QUIET.test(pathname);
  const [offerOpen, setOfferOpen] = useState(false);
  const [sidebar, setSidebar] = useState(null); // 'offer' | 'callback' | null
  const [chatOpen, setChatOpen] = useState(false);

  useScrollReveal();

  // Close panels when moving to another page.
  useEffect(() => {
    setSidebar(null);
    setOfferOpen(false);
  }, [pathname]);

  const openOffer = useCallback(() => setOfferOpen(true), []);
  const closeSidebar = useCallback(() => setSidebar(null), []);
  const openChat = useCallback(() => setChatOpen(true), []);
  const closeChat = useCallback(() => setChatOpen(false), []);

  return (
    <>
      <TopBar />
      <Navbar />
      <main id="main">
        <Suspense fallback={<Loader block label="Loading page…" />}>
          <Outlet context={{ openOffer }} />
        </Suspense>
      </main>
      <Footer />
      <Sidebars open={sidebar} onOpen={setSidebar} onClose={closeSidebar} showTabs={!quiet} />
      <WhatsAppBot open={chatOpen} onOpen={openChat} onClose={closeChat} />
      <MobileBar onCallback={() => setSidebar('callback')} onChat={openChat} />
      <OfferModal open={offerOpen} onClose={() => setOfferOpen(false)} />
      <ScrollManager />
    </>
  );
}
