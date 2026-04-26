import React, { useState, useEffect } from 'react';

import { Link, useLocation } from 'react-router-dom';

import logoHumorc from '../assets/LOGO-HPs.png';



const Navbar = () => {

  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);



  useEffect(() => {

    const handleScroll = () => {

     

      setIsScrolled(window.scrollY > 150);

    };

    window.addEventListener('scroll', handleScroll);

    return () => window.removeEventListener('scroll', handleScroll);

  }, []);



  const linkStyles = (path) => {

    const isActive = location.pathname === path;

    return `relative px-3 py-2 text-sm font-black tracking-widest transition-all duration-300 group ${

      isActive ? 'text-[#1860FA]' : 'text-slate-600 hover:text-[#1860FA]'

    }`;

  };



  return (

    <nav className="bg-white/95 backdrop-blur-md border-b-2 border-[#1860FA] sticky top-0 z-50 shadow-sm transition-all duration-500">

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex items-center h-16 relative">

         

         

          <Link

            to="/"

            className={`flex items-center gap-3 transition-all duration-500 transform absolute left-0 ${

              isScrolled ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10 pointer-events-none'

            }`}

          >

            <img src={logoHumorc} alt="Logo Nav" className="h-10 w-auto" />

            <span className="hidden lg:inline-flex font-black text-lg tracking-tighter italic leading-none">

              <span className="text-[#1860FA]">HUMOR</span>

              <span className="text-[#D82727]">PARANAENSE</span>

            </span>

          </Link>



       

          <div className={`flex items-center transition-all duration-500 w-full ${

            isScrolled ? 'justify-end' : 'justify-center'

          }`}>

            <div className="flex space-x-2 sm:space-x-4">

              {[

                { name: 'NOTICIAS', path: '/noticias' },

                { name: 'MEMES', path: '/memes' },

                { name: 'PARANÁ', path: '/parana' }

              ].map((item) => (

                <Link key={item.path} to={item.path} className={linkStyles(item.path)}>

                  {item.name}

                  <span className={`absolute bottom-0 left-0 h-0.5 bg-[#D82727] transition-all duration-300 ${

                    location.pathname === item.path ? 'w-full' : 'w-0 group-hover:w-full'

                  }`}></span>

                </Link>

              ))}

            </div>

          </div>



        </div>

      </div>

    </nav>

  );

};



export default Navbar;