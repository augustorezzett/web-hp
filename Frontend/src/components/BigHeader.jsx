import React from 'react';
import { Link } from 'react-router-dom'; 
import logoHumor from '../assets/LOGO-HP.png';

const BigHeader = () => {
  return (
    <header className="w-full bg-white pt-8 pb-4">
      <div className="flex flex-col items-center justify-center">
        
     
        <Link to="/" className="cursor-pointer hover:opacity-90 transition-opacity">
          <img
            src={logoHumor}
            className="h-20 md:h-28 w-auto hover:scale-105 transition-transform duration-500 ease-out drop-shadow-xl"
            alt="Logo HP"
          />
        </Link>
        
      </div>
    </header>
  );
};

export default BigHeader;