import TopNoticias from "../components/TopNoticias";

const Noticias = () => {
  return (
    <div className="w-full max-w-7xl mx-auto px-6 py-10 animate-fade-in-up">
      <header className="mb-12 border-b border-slate-100 pb-8">
        <h2 className="text-4xl md:text-6xl font-black text-slate-800 tracking-tighter italic uppercase">
          Sección <span className="text-[#1860FA]">Noticias</span>
        </h2>
        <p className="text-slate-400 font-bold text-[10px] tracking-[0.3em] uppercase mt-2">
          La actualidad de la región
        </p>
      </header>

      {/* El componente que filtra por categoría */}
      <TopNoticias categoria="noticias" />
    </div>
  );
};

export default Noticias;