import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();

  return (
    <footer className="border-t border-[#111111] bg-[#F8F8F6] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="inline-block px-3.5 py-1 rounded-full border border-[#111111] font-pixel text-xs">
            The Kraving Korner
          </span>
          <p className="mt-3 text-xs text-[#666666] max-w-md">
            Editorial home-cooking archive. Tactile recipes, honest pantry ingredients, zero clutter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs uppercase tracking-[0.12em]">
          <Link to="/" className="hover:text-[#666666]">
            Recipes
          </Link>
          <Link to="/categories" className="hover:text-[#666666]">
            Categories
          </Link>
          <Link to="/?fiveIngredients=true#recipes" className="hover:text-[#666666]">
            5-Ingredient
          </Link>
          <Link to="/?noOnionGarlic=true#recipes" className="hover:text-[#666666]">
            No Onion/Garlic
          </Link>
          {user?.isAdmin && (
            <Link to="/admin" className="hover:text-[#666666]">
              Admin
            </Link>
          )}
          <Link to="/privacy" className="text-[#666666] hover:text-[#111111]">
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}
