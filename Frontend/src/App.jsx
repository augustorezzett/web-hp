import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import Navbar from "./components/Navbar"; 
import BigHeader from "./components/BigHeader";
import BannerHeader from "./components/BannerHeader";
import Home from "./pages/Home";
import NoticiaDetalle from "./pages/NoticiaDetalle";
import ProtectedRoute from './components/ProtectedRoute'; 
import NoticiasPage from "./pages/Noticias.jsx"; 
import MemesPage from "./pages/Memes.jsx";
import ParanaPage from "./pages/Parana.jsx";
import Busqueda from "./pages/Busqueda.jsx";
import UltimasNoticiasPage from "./pages/UltimasNoticias.jsx";
import NotFound from "./pages/NotFound.jsx"; // #11
import './App.css';

// El panel y el login del admin (Quill + SweetAlert) no se usan en la home:
// se cargan en un chunk aparte para no pagarlos en cada visita.
const Admin = lazy(() => import('./pages/Admin'));
const LoginAdmin = lazy(() => import('./pages/LoginAdmin'));

const SocialButton = ({ href, label, color }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`flex items-center justify-center gap-3 ${color} hover:bg-slate-900 text-white font-black py-3.5 px-6 rounded-2xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-xl w-full group`}
  >
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
    </svg>
    <span className="tracking-tight text-sm md:text-base">{label}</span>
  </a>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-slate-900 font-sans selection:bg-[#1860FA]/10 selection:text-[#1860FA]">

        <BannerHeader />
        <BigHeader />
        <Navbar />

        <div className="w-full max-w-[66rem] mx-auto bg-white shadow-2xl flex flex-col grow min-h-screen border-x border-slate-100">

          <main className="grow w-full">
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-[#1860FA] animate-spin"></div>
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/ultimas-noticias" element={<UltimasNoticiasPage />} /> 
                <Route path="/noticias" element={<NoticiasPage />} />
                <Route path="/memes" element={<MemesPage />} />
                <Route path="/parana" element={<ParanaPage />} />
                <Route path="/busqueda" element={<Busqueda />} />
                <Route path="/:seccion/:slug" element={<NoticiaDetalle />} />
                <Route path="/panel-hparanaense-teo" element={<LoginAdmin />} />
                <Route 
                  path="/admin-dashboard" 
                  element={
                    <ProtectedRoute>
                      <Admin />
                    </ProtectedRoute>
                  } 
                />
                {/* #11 — Ruta catch-all para cualquier URL que no exista */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </main>

          <footer className="w-full pt-6 pb-4 bg-white border-t border-slate-100 mt-6">
            <div className="max-w-6xl mx-auto px-6">
              <div className="flex flex-col items-center text-center">
                
                <div className="mb-6 pb-2 border-b-2 border-[#1860FA] inline-block px-8 relative">
                  <h2 className="font-black text-xs tracking-[0.4em] uppercase flex flex-col items-center justify-center gap-1 md:flex-row md:gap-2">
                    <span className="text-[#1860FA]">Seguinos en</span>
                    <span className="text-[#D82727]">Instagram</span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                  <SocialButton 
                    href="https://www.instagram.com/humorparanaense.hp/" 
                    label="@humorparanaense.hp" 
                    color="bg-[#D82727]" 
                  />
                  <SocialButton 
                    href="https://www.instagram.com/codigo_entrerriano/" 
                    label="@codigo_entrerriano" 
                    color="bg-[#1860FA]" 
                  />
                </div>

                <div className="mt-5 flex flex-col items-center gap-1 border-t border-slate-50 w-full pt-2.5">
                  <p className="text-slate-400 text-[10px] uppercase tracking-[0.3em] font-black flex flex-col items-center gap-1 md:flex-row md:gap-2">
                    <span>© 2026 <span className="text-slate-600">Humor Paranaense</span></span>
                    <span className="hidden md:inline">•</span>
                    <span className="md:inline">Todos los derechos reservados.</span>
                  </p>
                </div>

              </div>
            </div>
          </footer>

        </div>
      </div>
    </Router>
  );
}