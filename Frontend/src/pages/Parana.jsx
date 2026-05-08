import TopNoticias from "../components/TopNoticias";

const Parana = () => {
  return (
    <div className="w-full max-w-7xl mx-auto animate-fade-in-up">
      <TopNoticias categoria="parana" showTag={false} />
    </div>
  );
};

export default Parana;