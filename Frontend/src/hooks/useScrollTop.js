import { useEffect, useState } from 'react';

/**
 * Indica si el usuario scrolleó más de `umbral` píxeles.
 *
 * Antes cada página registraba su propio listener de `scroll` sin `passive` y
 * hacía `setState` en cada evento (varias veces por frame). Acá se agrupa con
 * requestAnimationFrame y se escucha en modo pasivo.
 */
export const useMostrarBotonSubir = (umbral = 400) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;

    const alScrollear = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        setVisible(window.scrollY > umbral);
      });
    };

    window.addEventListener('scroll', alScrollear, { passive: true });
    alScrollear();

    return () => {
      window.removeEventListener('scroll', alScrollear);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [umbral]);

  return visible;
};

export const subirAlInicio = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
