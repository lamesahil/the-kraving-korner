import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchRecipes } from '../lib/api';

const CUISINES = [
  { name: 'American', blurb: 'Cast-iron classics, crisp sandwiches, and weeknight comfort.' },
  { name: 'Mexican', blurb: 'Charred salsas, warm corn tortillas, and bright citrus finishes.' },
  { name: 'French', blurb: 'Brown butter technique, bistro staples, and quiet precision.' },
  { name: 'Indian', blurb: 'Toasted whole spices, crisp flatbreads, and aromatic herbs.' },
  { name: 'Italian', blurb: 'Al dente pasta emulsions, ripe tomatoes, and olive oil.' },
  { name: 'Korean', blurb: 'Crispy glazes, bold chilli sauces, garlic, and sesame finishes.' },
  { name: 'Chinese', blurb: 'Fluffy steamed baos, wok-tossed sauces, chilli oil, and ginger-garlic warmth.' },
  { name: 'Other', blurb: 'Cross-kitchen experiments and seasonal pantry favorites.' },
];

export default function CategoriesPage() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchRecipes({ limit: 50 })
      .then((res) => {
        if (active) {
          setRecipes(res.items || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    const map = {};
    recipes.forEach((r) => {
      map[r.cuisine] = (map[r.cuisine] || 0) + 1;
    });
    return map;
  }, [recipes]);

  const fiveIngCount = recipes.filter((r) => r.isFiveIngredients).length;
  const noOnionCount = recipes.filter((r) => r.withoutOnionGarlic).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
      <div className="pb-8 border-b border-[#111111]">
        <p className="text-[11px] uppercase tracking-[0.16em] text-[#666666]">COOKBOOK INDEX</p>
        <h1 className="mt-2 font-pixel text-3xl sm:text-4xl uppercase">CATEGORIES &amp; EDITIONS</h1>
        <p className="mt-3 text-base text-[#666666] max-w-2xl">
          Jump straight to a regional kitchen or filter by minimalist ingredient count and
          onion/garlic-free preparation.
        </p>
      </div>

      {/* Special Collections */}
      <section className="py-10 border-b border-[#111111]">
        <h2 className="font-pixel text-sm uppercase tracking-wider mb-6">SPECIAL COLLECTIONS</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            to="/?fiveIngredients=true#recipes"
            className="group border border-[#111111] p-6 bg-[#F8F8F6] hover:bg-white transition-colors flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[#111111] bg-[#111111] text-[#F8F8F6]">
                  MINIMALIST
                </span>
                <span className="text-xs text-[#666666]">
                  {loading ? '...' : `${fiveIngCount} DISHES`}
                </span>
              </div>
              <h3 className="mt-4 font-pixel text-xl uppercase group-hover:underline underline-offset-4">
                5 INGREDIENTS ONLY
              </h3>
              <p className="mt-2 text-sm text-[#666666]">
                Every dish built with five core ingredients or fewer—automatically indexed when a
                recipe stays lean.
              </p>
            </div>
            <span className="text-xs uppercase tracking-[0.12em] font-medium">
              Explore 5-Ingredient Dishes →
            </span>
          </Link>

          <Link
            to="/?noOnionGarlic=true#recipes"
            className="group border border-[#111111] p-6 bg-[#F8F8F6] hover:bg-white transition-colors flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[#111111]">
                  DIETARY EDITION
                </span>
                <span className="text-xs text-[#666666]">
                  {loading ? '...' : `${noOnionCount} DISHES`}
                </span>
              </div>
              <h3 className="mt-4 font-pixel text-xl uppercase group-hover:underline underline-offset-4">
                WITHOUT ONION &amp; GARLIC
              </h3>
              <p className="mt-2 text-sm text-[#666666]">
                Clean, sattvic-friendly dishes relying on toasted spices, miso, citrus, and fresh
                herbs for depth.
              </p>
            </div>
            <span className="text-xs uppercase tracking-[0.12em] font-medium">
              Explore Onion &amp; Garlic-Free →
            </span>
          </Link>
        </div>
      </section>

      {/* Cuisines Grid */}
      <section className="py-10">
        <h2 className="font-pixel text-sm uppercase tracking-wider mb-6">BY CUISINE</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {CUISINES.map((c) => {
            const count = counts[c.name] || 0;
            return (
              <Link
                key={c.name}
                to={`/?cuisine=${encodeURIComponent(c.name)}#recipes`}
                className="group border border-[#111111] p-6 bg-[#F8F8F6] hover:bg-white transition-colors flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-lg uppercase group-hover:underline underline-offset-4">
                      {c.name}
                    </span>
                    <span className="text-xs px-2 py-0.5 border border-[#111111]">
                      {loading ? '...' : count}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#666666] leading-relaxed">{c.blurb}</p>
                </div>
                <span className="text-xs uppercase tracking-[0.12em] font-medium">
                  View {c.name} Recipes →
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
