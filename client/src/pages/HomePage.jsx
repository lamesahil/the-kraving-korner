import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { fetchRecipes } from '../lib/api';
import KitchenHero from '../components/KitchenHero';
import RecipeCard from '../components/RecipeCard';

const CUISINE_OPTIONS = ['All', 'American', 'Mexican', 'French', 'Indian', 'Italian', 'Korean', 'Chinese'];
const PAGE_LIMIT = 6;

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const selectedCuisine = searchParams.get('cuisine') || 'All';
  const fiveIngredients = searchParams.get('fiveIngredients') === 'true';
  const noOnionGarlic = searchParams.get('noOnionGarlic') === 'true';
  const urlSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [recipes, setRecipes] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const activeAbortRef = useRef(null);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (location.hash === '#recipes') {
      const el = document.getElementById('recipes');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location.hash, location.search]);

  // Fetch page 1 whenever filters or debounced search change (aborts stale requests)
  useEffect(() => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeAbortRef.current = controller;

    setLoading(true);
    setLoadingMore(false);
    setError('');
    setPage(1);

    fetchRecipes(
      {
        cuisine: selectedCuisine,
        fiveIngredients,
        noOnionGarlic,
        search: urlSearch,
        page: 1,
        limit: PAGE_LIMIT,
      },
      { signal: controller.signal }
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        const items = res.items || [];
        setRecipes(items);
        setTotal(typeof res.total === 'number' ? res.total : items.length);
        setTotalPages(res.totalPages || 1);
        setHasMore(Boolean(res.hasMore));
        setPage(res.page || 1);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError' || controller.signal.aborted) return;
        setError(err.message || 'Unable to load recipes right now.');
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [selectedCuisine, fiveIngredients, noOnionGarlic, urlSearch]);

  // Debounce live search (250ms) into URL search params
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      const current = searchParams.get('search') || '';
      if (trimmed !== current) {
        const next = new URLSearchParams(searchParams);
        if (trimmed) {
          next.set('search', trimmed);
        } else {
          next.delete('search');
        }
        setSearchParams(next, { replace: true });
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput, searchParams, setSearchParams]);

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore) return;

    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeAbortRef.current = controller;

    const nextPage = page + 1;
    setLoadingMore(true);
    setError('');

    fetchRecipes(
      {
        cuisine: selectedCuisine,
        fiveIngredients,
        noOnionGarlic,
        search: urlSearch,
        page: nextPage,
        limit: PAGE_LIMIT,
      },
      { signal: controller.signal }
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        const nextItems = res.items || [];
        setRecipes((prev) => {
          const existingIds = new Set(prev.map((r) => r._id));
          return [...prev, ...nextItems.filter((r) => !existingIds.has(r._id))];
        });
        setTotal(typeof res.total === 'number' ? res.total : total);
        setTotalPages(res.totalPages || totalPages);
        setHasMore(Boolean(res.hasMore));
        setPage(res.page || nextPage);
        setLoadingMore(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError' || controller.signal.aborted) return;
        setError(err.message || 'Could not load more recipes.');
        setLoadingMore(false);
      });
  };

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    setSearchParams(next);
  };

  const toggleBooleanFilter = (key, currentVal) => {
    const next = new URLSearchParams(searchParams);
    if (currentVal) {
      next.delete(key);
    } else {
      next.set(key, 'true');
    }
    setSearchParams(next);
  };

  const selectExclusiveTrack = (trackKey) => {
    const next = new URLSearchParams(searchParams);
    if (trackKey === 'fiveIngredients') {
      if (fiveIngredients) {
        next.delete('fiveIngredients');
      } else {
        next.set('fiveIngredients', 'true');
      }
    } else if (trackKey === 'noOnionGarlic') {
      if (noOnionGarlic) {
        next.delete('noOnionGarlic');
      } else {
        next.set('noOnionGarlic', 'true');
      }
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasActiveFilters =
    selectedCuisine !== 'All' || fiveIngredients || noOnionGarlic || Boolean(urlSearch);

  return (
    <main className="bg-[#F8F8F6]">
      {/* ILLUSTRATED KITCHEN HERO + BLUE ISLAND + OUR SECRET RECIPE + DARK TRANSITION STRIP */}
      <KitchenHero
        fiveIngredients={fiveIngredients}
        noOnionGarlic={noOnionGarlic}
        onSelectFiveIngredients={() => selectExclusiveTrack('fiveIngredients')}
        onSelectNoOnionGarlic={() => selectExclusiveTrack('noOnionGarlic')}
        recipes={recipes}
      />

      {/* INTERACTIVE CATEGORY & FILTER BAR */}
      <section id="recipes" className="border-b border-[#111111] bg-[#F8F8F6] scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            {/* Unified Filter Tabs */}
            <div className="space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                Filter by Cuisine &amp; Track
              </p>
              <div className="flex flex-wrap gap-2">
                {CUISINE_OPTIONS.map((cuisine) => {
                  const active = selectedCuisine === cuisine;
                  return (
                    <button
                      key={cuisine}
                      type="button"
                      onClick={() => updateFilter('cuisine', cuisine)}
                      className={`px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.1em] border border-[#111111] transition-colors ${
                        active
                          ? 'bg-[#111111] text-[#F8F8F6]'
                          : 'bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9]'
                      }`}
                    >
                      {cuisine}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => toggleBooleanFilter('noOnionGarlic', noOnionGarlic)}
                  className={`px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.1em] border border-[#111111] transition-colors ${
                    noOnionGarlic
                      ? 'bg-[#7D6B8E] text-[#F8F8F6]'
                      : 'bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9]'
                  }`}
                >
                  Without Onion &amp; Garlic
                </button>

                <button
                  type="button"
                  onClick={() => toggleBooleanFilter('fiveIngredients', fiveIngredients)}
                  className={`px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.1em] border border-[#111111] transition-colors ${
                    fiveIngredients
                      ? 'bg-[#6B8E78] text-[#F8F8F6]'
                      : 'bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9]'
                  }`}
                >
                  5 Ingredients
                </button>
              </div>
            </div>

            {/* Live Debounced Search */}
            <div className="w-full lg:w-80">
              <label
                htmlFor="recipe-search"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#666666] mb-2"
              >
                Search Dish or Ingredient
              </label>
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-[#666666] absolute left-3 pointer-events-none" />
                <input
                  id="recipe-search"
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="e.g. miso, tacos, ricotta..."
                  className="w-full pl-9 pr-8 py-2 font-mono text-xs bg-white border border-[#111111] text-[#111111] placeholder:text-[#666666]/70 focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 text-[#666666] hover:text-[#111111]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SCROLLABLE DISH FEED */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#111111] mb-8">
          <div className="flex items-center gap-3">
            <h2 className="font-pixel text-lg sm:text-xl uppercase">RECIPE FEED</h2>
            <span className="font-mono text-xs px-2.5 py-0.5 border border-[#111111] text-[#111111]">
              {loading ? '...' : `${total} ${total === 1 ? 'RECIPE' : 'RECIPES'}`}
            </span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="font-mono text-xs uppercase tracking-[0.12em] underline underline-offset-4 hover:text-[#666666]"
            >
              Reset All Filters
            </button>
          )}
        </div>

        {error && (
          <div className="border border-[#111111] bg-white p-6 mb-8">
            <p className="font-pixel text-xs uppercase text-[#111111]">CONNECTION NOTICE</p>
            <p className="mt-2 text-sm text-[#666666]">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="border border-[#111111] bg-[#F8F8F6] animate-pulse">
                <div className="aspect-[4/3] bg-[#E8E6E0] border-b border-[#111111]" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-24 bg-[#E8E6E0]" />
                  <div className="h-6 w-3/4 bg-[#E8E6E0]" />
                  <div className="h-4 w-full bg-[#E8E6E0]" />
                </div>
              </div>
            ))}
          </div>
        ) : recipes.length === 0 ? (
          <div className="border border-[#111111] bg-[#F8F8F6] p-12 text-center">
            <p className="font-pixel text-base uppercase">NO MATCHING DISHES FOUND</p>
            <p className="mt-2 text-sm text-[#666666]">
              Try clearing one of your active filters or searching a different ingredient.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 px-5 py-2 border border-[#111111] bg-[#111111] text-[#F8F8F6] font-mono text-xs uppercase tracking-[0.12em] hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors"
              >
                Show All Recipes
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recipes.map((recipe) => (
                <RecipeCard key={recipe._id} recipe={recipe} />
              ))}
            </div>

            {/* Hairline Editorial Pagination / Load More Strip */}
            <div className="mt-10 pt-6 border-t border-[#111111] flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                Showing {recipes.length} of {total} {total === 1 ? 'recipe' : 'recipes'}
                {totalPages > 1 ? ` • Page ${page} of ${totalPages}` : ''}
              </p>

              {hasMore && (
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="px-6 py-2.5 border border-[#111111] bg-[#F8F8F6] text-[#111111] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors font-pixel text-xs uppercase tracking-wider disabled:opacity-50"
                >
                  {loadingMore ? 'LOADING...' : 'LOAD MORE ↓'}
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
