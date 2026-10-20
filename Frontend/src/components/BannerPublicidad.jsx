import React from 'react';

const BannerPublicidad = ({ anuncio, alt, onError, imageClassName = '' }) => (
  <div
    className="mx-auto aspect-[971/91] w-full max-w-[971px] overflow-hidden"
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
