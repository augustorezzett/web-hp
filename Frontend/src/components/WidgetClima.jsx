import React, { useState, useEffect } from 'react';

const WidgetClima = () => {
  const [clima, setClima] = useState(null);
  const [loading, setLoading] = useState(true);

  // Recibe isDay para evaluar qué ícono mostrar
  const interpretarClima = (codigo, isDay) => {
    if (codigo === 0) return { texto: 'Despejado', icono: isDay ? '☀️' : '🌙' };
    if (codigo >= 1 && codigo <= 3) return { texto: 'Nublado', icono: isDay ? '⛅' : '☁️' };
    if (codigo >= 45 && codigo <= 48) return { texto: 'Niebla', icono: '🌫️' };
    if (codigo >= 51 && codigo <= 67) return { texto: 'Lluvia', icono: '🌧️' };
    if (codigo >= 80 && codigo <= 82) return { texto: 'Chubascos', icono: '🌦️' };
    if (codigo >= 95) return { texto: 'Tormenta', icono: '⛈️' };
    return { texto: 'Variable', icono: '☁️' };
  };

  useEffect(() => {
    const obtenerClima = async () => {
      try {
        // Se agregó 'is_day' a la lista de parámetros current
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=-31.7327&longitude=-60.5289&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America/Argentina/Buenos_Aires';
        const respuesta = await fetch(url);
        const datos = await respuesta.json();

        if (datos.current) {
          // Evaluamos si es de día (1) o de noche (0)
          const isDay = datos.current.is_day === 1;
          const estado = interpretarClima(datos.current.weather_code, isDay);
          
          setClima({
            temperatura: parseInt(Math.round(datos.current.temperature_2m), 10),
            texto: estado.texto,
            icono: estado.icono,
            humedad: datos.current.relative_humidity_2m,
            viento: Math.round(datos.current.wind_speed_10m),
            max: Math.round(datos.daily.temperature_2m_max[0]),
            min: Math.round(datos.daily.temperature_2m_min[0]),
            probLluvia: datos.daily.precipitation_probability_max[0] || 0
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

  return (
    <div className="bg-gradient-to-br from-[#1860FA] to-blue-800 rounded-4xl p-4 text-white shadow-sm flex flex-col justify-center items-center h-full animate-fade-in-up">
      <div className="flex items-center gap-4">
        <span className="text-5xl">{clima.icono}</span>
        <span className="text-4xl font-black">{clima.temperatura}°C</span>
      </div>
      <div className="text-xs font-bold uppercase tracking-widest mt-2 opacity-90 text-center">
        {clima.texto} | Paraná, ER
      </div>
      
      <div className="w-full mt-3 pt-2 border-t border-white/20 flex flex-col gap-1.5 text-[10px] font-bold uppercase tracking-widest opacity-80 px-2 text-center">
        <div>
          Mín {clima.min}° / Máx {clima.max}°
        </div>
        <div className="flex justify-center items-center gap-2">
          <span>💧 {clima.probLluvia}%</span>
          <span>|</span>
          <span>💨 {clima.viento} km/h</span>
          <span>|</span>
          <span>Hum. {clima.humedad}%</span>
        </div>
      </div>
    </div>
  );
};

export default WidgetClima;