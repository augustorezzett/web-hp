import TopNoticias from "../components/TopNoticias";

const Memes = () => {
  return (
    <div className="w-full max-w-7xl mx-auto animate-fade-in-up">
      <TopNoticias categoria="memes" showTag={false} />
    </div>
  );
};

export default Memes;