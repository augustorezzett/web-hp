import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from "./components/Navbar"; 
import BigHeader from "./components/BigHeader";
import Home from "./pages/Home";
import NoticiaDetalle from "./pages/NoticiaDetalle";
import LoginAdmin from './pages/LoginAdmin'; 
import Admin from './pages/Admin'; 
import ProtectedRoute from './components/ProtectedRoute'; 
import './App.css';

const SocialButton = ({ href, label, color }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`flex items-center justify-center gap-3 ${color} hover:bg-slate-900 text-white font-black py-4 px-8 rounded-2xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-xl w-full group`}
  >
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
    </svg>
    <span className="tracking-tight text-base">{label}</span>
  </a>
);

const PagePlaceholder = ({ title, icon }) => (
  <div className="flex flex-col items-center justify-center space-y-6 py-32 animate-fade-in-up">
    <span className="text-8xl drop-shadow-lg">{icon}</span>
    <h2 className="text-4xl md:text-6xl font-black text-slate-800 tracking-tighter italic text-center px-4">
      SECCIÓN <span className="text-[#1860FA] uppercase">{title}</span>
    </h2>
    <div className="h-2 w-24 bg-[#D82727] rounded-full shadow-sm"></div>
    <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px]">Próximamente contenido exclusivo</p>
  </div>
);

const Noticias = () => <PagePlaceholder title="Noticias" icon="📰" />;
const Memes = () => <PagePlaceholder title="Memes" icon="😂" />;
const Parana = () => <PagePlaceholder title="Paraná" icon="🏙️" />;

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-slate-900 font-sans selection:bg-[#1860FA]/10 selection:text-[#1860FA]">
        
        <BigHeader />
        <Navbar />
        
        <main className="grow w-full">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/noticias" element={<Noticias />} />
            <Route path="/memes" element={<Memes />} />
            <Route path="/parana" element={<Parana />} />
            
            {/* RUTA CORREGIDA: Captura dinámicamente la sección y el slug */}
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
          </Routes>
        </main>

        <footer className="w-full py-16 bg-white border-t border-slate-200 mt-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-col items-center text-center">
              <div className="mb-12 pb-2 border-b-2 border-[#1860FA] inline-block px-8 relative">
                <h2 className="font-black text-xs tracking-[0.4em] uppercase flex items-center justify-center gap-2">
                  <span className="text-[#1860FA]">Seguinos en</span>
                  <span className="text-[#D82727]">Instagram</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
                <SocialButton 
                  href="https://www.instagram.com/humorparanaense.hp/" 
                  label="@humorparanaense.hp" 
                  color="bg-[#D82727]" 
                />
                <SocialButton 
                  href="https://www.instagram.com/sincoherenciaok/" 
                  label="@sincoherenciaok" 
                  color="bg-[#1860FA]" 
                />
              </div>

              <div className="mt-16 flex flex-col items-center gap-4 border-t border-slate-50 w-full pt-8">
                <p className="text-slate-400 text-[10px] uppercase tracking-[0.3em] font-black">
                  © 2026 <span className="text-slate-600">Humor Paranaense</span> • Todos los derechos reservados.
                </p>
              </div>
            </div>
          </div>
        </footer>

      </div>
    </Router>
  );
}