import { Link } from 'react-router-dom';

const modules = [
  ['Crop recommendation', 'Enter soil and weather readings and get the crops the model finds most suitable, with scores.'],
  ['Yield prediction', 'Estimate yield per hectare for a crop, district and year, with a range instead of a single guess.'],
  ['Fertilizer guidance', 'See which of nitrogen, phosphorus and potassium read low, using rules you can check.'],
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="contours bg-canopy-dark px-6 py-16 text-white md:px-16 md:py-24">
        <nav className="mb-16 flex items-center justify-between">
          <span className="font-display text-xl font-bold">AgriSense AI</span>
          <div className="flex gap-3 text-sm">
            <Link to="/login" className="rounded-md px-3 py-2 hover:bg-white/10">Sign in</Link>
            <Link to="/register" className="rounded-md bg-sun px-4 py-2 font-semibold text-ink">Create account</Link>
          </div>
        </nav>
        <h1 className="max-w-3xl font-display text-5xl font-bold leading-[1.05] md:text-7xl">
          Decide what to plant with the reasons in front of you.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-white/80">
          AgriSense AI turns soil readings, weather and past harvests into crop, yield and fertilizer guidance for Bangladesh,
          and shows which inputs drove each answer.
        </p>
      </header>
      <section className="mx-auto grid max-w-5xl gap-6 px-6 py-16 md:grid-cols-3">
        {modules.map(([t, d]) => (
          <div key={t}>
            <h2 className="text-xl font-bold">{t}</h2>
            <p className="mt-2 text-mute">{d}</p>
          </div>
        ))}
      </section>
      <footer className="border-t border-line px-6 py-6 text-center text-sm text-mute">
        Predictions are decision support, not a replacement for local agricultural advice.
      </footer>
    </div>
  );
}
