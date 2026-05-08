import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import logoHumorc from '../assets/LOGO-HPs.png';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 150);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const cleanQuery = searchQuery.trim();
    if (cleanQuery.length >= 4) {
      navigate(`/noticias?search=${encodeURIComponent(cleanQuery)}`);
      setIsSearching(false);
      setSearchQuery('');
      setTimeout(() => { document.body.focus(); }, 50);
    } else if (cleanQuery.length > 0) {
      alert("Por favor, ingresá al menos 4 caracteres para buscar.");
    }
  };

  const closeSearch = () => {
    setIsSearching(false);
    setSearchQuery('');
    document.activeElement.blur(); 
  };

  return (
    // El nav siempre es w-full para que la línea azul y el fondo blanco crucen toda la pantalla
    <nav className={`bg-white/95 backdrop-blur-md border-b-2 border-[#1860FA] sticky top-0 z-50 shadow-sm transition-all duration-500 w-full ${
      isScrolled ? 'h-20' : 'h-28'
    }`}>
      
      {/* Este es el contenedor que limita el ancho de los elementos.
          Usamos max-w-5xl para que coincida exactamente con el ancho de tus noticias.
      */}
      <div className="max-w-5xl mx-auto px-6 h-full">
        
        <div className="flex items-end h-full relative pb-2">
          
          {isSearching ? (
            <form onSubmit={handleSearch} className="w-full flex items-center animate-fade-in mb-2">
              <input
                autoFocus
                type="text"
                placeholder="Buscar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-100 border-none rounded-full px-6 py-3 text-base font-bold focus:ring-2 focus:ring-[#1860FA] outline-none text-black"
              />
              <button type="button" onClick={closeSearch} className="ml-4 text-slate-400 hover:text-[#D82727]">
                <X size={24} />
              </button>
            </form>
          ) : (
            <>
              {/* Logo: limitado por el max-w-5xl del padre */}
              <Link 
                to="/" 
                className={`flex items-center gap-3 transition-all duration-500 transform absolute left-0 ${
                  isScrolled ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10 pointer-events-none'
                }`}
              >
                <img 
                  src={logoHumorc} 
                  alt="Logo Nav" 
                  className={`transition-all duration-500 ${isScrolled ? 'h-10' : 'h-12'} w-auto`} 
                />
                <span className="hidden lg:inline-flex font-black text-lg tracking-tighter italic leading-none">
                  <span className="text-[#1860FA]">HUMOR</span>
                  <span className="text-[#D82727]">PARANAENSE</span>
                </span>
              </Link>

              {/* Menú: también contenido dentro del max-w-5xl */}
              <div className={`flex items-center transition-all duration-500 w-full ${
                isScrolled ? 'justify-end' : 'justify-center'
              }`}>
                <div className={`flex items-center transition-all duration-500 ${
                  isScrolled ? 'gap-6' : 'gap-12' 
                }`}>
                  {[
                    { name: 'NOTICIAS', path: '/noticias' },
                    { name: 'MEMES', path: '/memes' },
                    { name: 'PARANÁ', path: '/parana' }
                  ].map((item) => {
                    const isActive = location.pathname === item.path && location.search === '';
                    return (
                      <Link 
                        key={item.path} 
                        to={item.path} 
                        className={`relative font-black transition-all duration-500 group ${
                          isScrolled ? 'text-sm px-2' : 'text-xl px-4'
                        } ${
                          isActive ? 'text-[#1860FA]' : 'text-slate-600 hover:text-[#1860FA]'
                        }`}
                      >
                        {item.name}
                        <span className={`absolute -bottom-2.5 left-0 h-1 bg-[#D82727] transition-all duration-300 ${
                          isActive ? 'w-full' : 'w-0 group-hover:w-full'
                        }`}></span>
                      </Link>
                    );
                  })}
                  
                  <button 
                    onClick={() => setIsSearching(true)}
                    className={`bg-[#1860FA] rounded-full text-white hover:bg-blue-700 transition-all shadow-lg active:scale-90 flex items-center justify-center ${
                      isScrolled ? 'p-2' : 'p-3'
                    }`}
                  >
                    <Search size={isScrolled ? 18 : 24} strokeWidth={3} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
} 

export default Navbar;