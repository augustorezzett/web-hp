import React from 'react';

const BannerPublicidad = ({ anuncio, alt, onError, imageClassName = '', mobileEnlarge = false }) => (
  <div
    className={`mx-auto aspect-[971/91] w-full max-w-[971px] overflow-hidden ${
      mobileEnlarge ? 'relative left-1/2 w-[108%] max-w-none -translate-x-1/2 sm:left-auto sm:w-full sm:max-w-[971px] sm:translate-x-0' : ''
    }`}
  >
    {anuncio && (
      <a
        href={anuncio.link_url || '#'}
        target="_blank"
        rel="noopener noreferrer"
        className="block h-full w-full"
      >
        <img
          src={anuncio.imagen_url}
          alt={alt}
          className={`h-full w-full object-contain ${imageClassName}`}
          onError={onError}
        />
      </a>
    )}
  </div>
);

export default BannerPublicidad;
