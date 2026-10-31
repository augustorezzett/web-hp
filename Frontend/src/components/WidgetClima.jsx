import React, { useState, useEffect } from 'react';

const URL_CLIMA = 'https://api.open-meteo.com/v1/forecast?latitude=-31.7327&longitude=-60.5289&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America/Argentina/Buenos_Aires';

// Caché en memoria: el widget se monta en cada página y antes pedía el clima
// cada vez (Open-Meteo es gratuito, conviene no abusar). 10 minutos alcanzan.
const TTL_CLIMA_MS = 10 * 60 * 1000;
let cacheClima = { datos: null, expira: 0 };
let pedidoEnCurso = null;

const pedirClima = async () => {
  if (cacheClima.datos && Date.now() < cacheClima.expira) return cacheClima.datos;

  if (!pedidoEnCurso) {
    pedidoEnCurso = fetch(URL_CLIMA)
      .then((respuesta) => respuesta.json())
      .then((datos) => {
        cacheClima = { datos, expira: Date.now() + TTL_CLIMA_MS };
        return datos;
      })
      .finally(() => {
        pedidoEnCurso = null;
      });
  }

  return pedidoEnCurso;
};

const WidgetClima = ({ compact = false }) => {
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
    let vigente = true;

    const obtenerClima = async () => {
      try {
        const datos = await pedirClima();

        if (!vigente) return;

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
        if (vigente) setLoading(false);
      }
    };

    obtenerClima();

    return () => {
      vigente = false;
    };
  }, []);

  if (loading) {
    return <div className="h-full w-full bg-slate-100 animate-pulse rounded-4xl"></div>;
  }

  if (!clima) return null;

  if (compact) {
    return (
      <div className="flex h-full flex-col justify-center rounded-3xl bg-gradient-to-br from-[#1860FA] to-blue-800 p-3 text-white shadow-sm animate-fade-in-up">
        <h3 className="text-sm font-black uppercase tracking-wide text-center">
          PARANÁ, ENTRE RÍOS
        </h3>
        <div className="mt-2 flex min-h-0 items-center justify-center gap-1 px-1">
          <div className="flex min-w-0 shrink-0 items-start gap-2">
            <div className="flex min-w-0 flex-col items-center text-center">
              <span className="text-4xl leading-none">{clima.icono}</span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-wide opacity-90">
                {clima.texto}
              </span>
            </div>
            <div className="flex min-w-0 flex-col items-center text-center">
              <span className="text-4xl font-black leading-none">{clima.temperatura}°C</span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-wide opacity-90">
                Mín {clima.min}° / Máx {clima.max}°
              </span>
            </div>
          </div>
          <div className="mx-2 h-16 w-px shrink-0 bg-white/30" aria-hidden="true" />
          <div className="flex h-16 shrink-0 flex-col justify-center gap-1 text-left text-[10px] font-bold uppercase leading-tight tracking-wide opacity-90">
            <span>Prob. de lluvia: {clima.probLluvia}%</span>
            <span>Viento: {clima.viento} km/h</span>
            <span>Humedad: {clima.humedad}%</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-[#1860FA] to-blue-800 rounded-4xl p-4 text-white shadow-sm h-full animate-fade-in-up">
      <div className="flex lg:hidden flex-col justify-center items-center h-full">
        <div className="flex items-center gap-4">
          <span className="text-5xl">{clima.icono}</span>
          <span className="text-4xl font-black">{clima.temperatura}°C</span>
        </div>
        <div className="text-xs font-bold uppercase tracking-widest mt-2 opacity-90 text-center">
          {clima.texto} | Paraná, ER
        </div>
        <div className="w-full mt-3 pt-2 border-t border-white/20 flex flex-col gap-1.5 text-[10px] font-bold uppercase tracking-widest opacity-80 px-2 text-center">
          <div>Mín {clima.min}° / Máx {clima.max}°</div>
          <div className="flex justify-center items-center gap-2">
            <span>💧 {clima.probLluvia}%</span>
            <span>|</span>
            <span>💨 {clima.viento} km/h</span>
            <span>|</span>
            <span>Hum. {clima.humedad}%</span>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex flex-col items-center h-full">
        <h3 className="text-3xl md:text-4xl font-black leading-tight text-center">
          El tiempo en la ciudad de Paraná
        </h3>
        <div className="w-full mt-8 flex flex-col items-center">
          <div className="flex items-center justify-center gap-4">
            <span className="text-5xl">{clima.icono}</span>
            <span className="text-4xl font-black">{clima.temperatura}°C</span>
          </div>
          <div className="text-xs font-bold uppercase tracking-widest mt-2 opacity-90 text-center">
            {clima.texto}
          </div>
          <div className="w-full mt-3 pt-2 border-t border-white/20 flex flex-col items-start gap-1.5 text-[10px] md:text-xs font-bold uppercase tracking-wide opacity-80 px-2">
            <div className="self-center text-center mb-2">Mínima: {clima.min}° / Máxima: {clima.max}°</div>
            <div className="mt-1 text-[9.5px] md:text-[11.5px]">Probabilidad de lluvias: {clima.probLluvia}%</div>
            <div className="text-[9.5px] md:text-[11.5px]">Viento: {clima.viento} km/h</div>
            <div className="text-[9.5px] md:text-[11.5px]">Humedad: {clima.humedad}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WidgetClima;