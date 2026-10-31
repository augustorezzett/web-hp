import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, X, Menu } from 'lucide-react';
import logoHumorc from '../assets/LOGO-HPs.png';

const NAV_LINKS = [
  { name: 'ÚLTIMAS NOTICIAS', path: '/ultimas-noticias' },
  { name: 'NOTICIAS', path: '/noticias' },
  { name: 'MEMES', path: '/memes' },
  { name: 'PARANÁ', path: '/parana' }
];

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    let frame = 0;

    const handleScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const paso = window.scrollY > 150;
        setIsScrolled(paso);
        if (paso) setIsMobileMenuOpen(false);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const cleanQuery = searchQuery.trim();
    if (cleanQuery.length >= 4) {
      navigate(`/busqueda?q=${encodeURIComponent(cleanQuery)}`);
      setIsSearching(false);
      setSearchQuery('');
    }
  };

  // Función para ir al Home arriba de todo
  const handleLogoClick = () => {
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // El <ScrollToTop> de App.jsx se encarga de subir al cambiar de ruta.
      navigate('/');
    }
  };

  return (
    <nav className={`bg-white/95 backdrop-blur-md relative sticky top-0 z-50 shadow-sm transition-all duration-500 w-full ${
      isScrolled ? 'h-16' : 'h-20'
    }`}>
      <style>{`
        @keyframes breathing {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.85; }
        }
        .animate-breathing {
          animation: breathing 8s ease-in-out infinite;
        }
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .animate-gradient {
          background-size: 200% 100%;
          animation: gradientShift 20s linear infinite alternate;
        }
      `}</style>

      {/* Borde degradado inferior */}
      <div className="absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#1860FA] via-[#D82727] to-[#1860FA] animate-gradient z-20"></div>
      
      <div className="max-w-5xl mx-auto px-6 h-full relative z-10">
        <div className="flex items-center justify-between h-full relative w-full">
          
          {isSearching ? (
            <form onSubmit={handleSearch} className="w-full flex items-center animate-fade-in">
              <input
                autoFocus
                type="text"
                placeholder="Buscar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-100 border-none rounded-full px-6 py-2 md:py-2.5 text-base font-bold focus:ring-2 focus:ring-[#1860FA] outline-none text-black"
              />
              <button type="button" onClick={() => setIsSearching(false)} className="ml-4 text-slate-400 hover:text-[#D82727]">
                <X size={24} />
              </button>
            </form>
          ) : (
            <>
              {/* Botón Menú (Móvil) - Izquierda */}
              <button 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
                className="md:hidden absolute left-0 top-1/2 -translate-y-1/2 text-slate-800 hover:text-[#1860FA] transition-colors p-1"
              >
                {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
              </button>

              {/* Logo Clickable - Te lleva al home arriba de todo */}
              <button 
                onClick={handleLogoClick}
                className={`flex items-center justify-center transition-all duration-500 transform absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 md:left-0 md:translate-x-0 cursor-pointer ${
                  isScrolled ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none md:-translate-x-10'
                }`}
              >
                <img src={logoHumorc} alt="Humor Paranaense" className={`${isScrolled ? 'h-10 md:h-12' : 'h-12'} w-auto`} />
              </button>

              {/* Links (Escritorio) - Centro */}
              <div className={`hidden md:flex items-center w-full ${isScrolled ? 'justify-end' : 'justify-center'}`}>
                <div className={`flex items-center ${isScrolled ? 'gap-6' : 'gap-10'}`}>
                  {NAV_LINKS.map((item) => (
                    <Link 
                      key={item.path} 
                      to={item.path} 
                      className={`relative font-black transition-all duration-500 group ${
                        isScrolled ? 'text-sm px-2' : 'text-lg px-4'
                      } text-slate-600 hover:text-[#1860FA] py-1`}
                    >
                      {item.name}
                      <span className="absolute bottom-0 left-0 h-1 bg-[#D82727] transition-all duration-300 w-0 group-hover:w-full animate-breathing"></span>
                    </Link>
                  ))}
                  
                  <button onClick={() => setIsSearching(true)} className="bg-[#1860FA] rounded-full text-white p-2 hover:bg-blue-700 transition-all shadow-lg active:scale-90 cursor-pointer">
                    <Search size={isScrolled ? 18 : 22} strokeWidth={3} />
                  </button>
                </div>
              </div>

              {/* Lupa (Móvil) - Derecha */}
              <button 
                onClick={() => setIsSearching(true)} 
                className="md:hidden absolute right-0 top-1/2 -translate-y-1/2 bg-[#1860FA] rounded-full text-white p-2 shadow-md active:scale-90"
              >
                <Search size={20} strokeWidth={3} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Menú Desplegable (Móvil) */}
      <div className={`md:hidden absolute top-full left-0 w-full bg-white/95 backdrop-blur-md shadow-xl transition-all duration-300 overflow-hidden border-t border-slate-100 ${
        isMobileMenuOpen ? 'max-h-80 py-4 opacity-100' : 'max-h-0 py-0 opacity-0'
      }`}>
        <div className="flex flex-col items-start px-6 gap-5">
          {NAV_LINKS.map((item) => (
            <Link 
              key={item.path} 
              to={item.path} 
              onClick={() => setIsMobileMenuOpen(false)}
              className="font-black text-lg text-slate-800 hover:text-[#1860FA] tracking-widest text-left w-full"
            >
              {item.name}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
