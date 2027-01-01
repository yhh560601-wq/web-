import { useEffect } from "react";
import {
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { DialogHost } from "./components/DialogHost";
import { MobileNav } from "./components/MobileNav";
import { SideRail } from "./components/SideRail";
import { SiteFooter } from "./components/SiteFooter";
import { TopBar } from "./components/TopBar";
import { FavoritesPage } from "./pages/FavoritesPage";
import { HomePage } from "./pages/HomePage";
import { LibraryPage } from "./pages/LibraryPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PoetsPage } from "./pages/PoetsPage";
import { DialogProvider } from "./state/DialogContext";
import { FavoritesProvider } from "./state/FavoritesContext";
import { MetaProvider } from "./state/MetaContext";
import { ThemeProvider } from "./state/ThemeContext";
import { ToastProvider } from "./state/ToastContext";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <MetaProvider>
          <FavoritesProvider>
            <DialogProvider>
              <ScrollToTop />
              <a className="skip-link" href="#main-content">
                跳到正文
              </a>
              <div className="app-shell">
                <SideRail />
                <div className="app-body">
                  <TopBar />
                  <main id="main-content" className="app-main" tabIndex={-1}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/library" element={<LibraryPage />} />
                      <Route path="/poets" element={<PoetsPage />} />
                      <Route path="/favorites" element={<FavoritesPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </main>
                  <SiteFooter />
                </div>
                <MobileNav />
              </div>
              <DialogHost />
            </DialogProvider>
          </FavoritesProvider>
        </MetaProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
