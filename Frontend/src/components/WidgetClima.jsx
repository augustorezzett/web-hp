import React, { useState, useEffect } from 'react';

const WidgetClima = () => {
  const [clima, setClima] = useState(null);
  const [loading, setLoading] = useState(true);

  const interpretarClima = (codigo) => {
    if (codigo === 0) return { texto: 'Despejado', icono: '☀️' };
    if (codigo >= 1 && codigo <= 3) return { texto: 'Nublado', icono: '⛅' };
    if (codigo >= 45 && codigo <= 48) return { texto: 'Niebla', icono: '🌫️' };
    if (codigo >= 51 && codigo <= 67) return { texto: 'Lluvia', icono: '🌧️' };
    if (codigo >= 80 && codigo <= 82) return { texto: 'Chubascos', icono: '🌦️' };
    if (codigo >= 95) return { texto: 'Tormenta', icono: '⛈️' };
    return { texto: 'Variable', icono: '☁️' };
  };

  useEffect(() => {
    const obtenerClima = async () => {
      try {
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=-31.7327&longitude=-60.5289&current_weather=true';
        const respuesta = await fetch(url);
        const datos = await respuesta.json();

        if (datos.current_weather) {
          const estado = interpretarClima(datos.current_weather.weathercode);
          
          // Forzamos el dato a un número entero estricto
          const tempEntera = parseInt(Math.round(datos.current_weather.temperature), 10);
          
          setClima({
            temperatura: tempEntera,
            texto: estado.texto,
            icono: estado.icono
          });
        }
      } catch (error) {
        console.error("Error API Clima:", error);
      } finally {
        setLoading(false);
      }
    };

    obtenerClima();
  }, []);

  if (loading) {
    return <div className="h-full w-full bg-slate-100 animate-pulse rounded-4xl"></div>;
  }

  if (!clima) return null;

  // Restauramos el diseño que tenías: icono y temperatura alineados horizontalmente
  return (
    <div className="bg-gradient-to-br from-[#1860FA] to-blue-800 rounded-4xl p-4 text-white shadow-sm flex flex-col justify-center items-center h-full animate-fade-in-up">
      <div className="flex items-center gap-4">
        <span className="text-5xl">{clima.icono}</span>
        <span className="text-4xl font-black">{clima.temperatura}°C</span>
      </div>
      <div className="text-xs font-bold uppercase tracking-widest mt-2 opacity-90 text-center">
        {clima.texto} | Paraná, ER
      </div>
    </div>
  );
};

export default WidgetClima;