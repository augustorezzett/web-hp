import React from 'react';
import logoHumor from '../assets/LOGO-HP.png';

const BigHeader = () => {
  return (
    <header className="w-full bg-white pt-8 pb-4">
      <div className="flex flex-col items-center justify-center">
        <img
          src={logoHumor}
          className="h-20 md:h-28 w-auto hover:scale-105 transition-transform duration-500 ease-out drop-shadow-xl"
          alt="Logo HP"
        />
       
      </div>
    </header>
  );
};

export default BigHeader;