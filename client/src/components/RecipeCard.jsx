import { Link } from 'react-router-dom';

export default function RecipeCard({ recipe }) {
  const ingredientCount = Array.isArray(recipe.ingredients) ? recipe.ingredients.length : 0;
  const href = `/recipes/${recipe.slug || recipe._id}`;

  return (
    <Link
      to={href}
      className="group flex flex-col border border-[#111111] bg-[#F8F8F6] hover:bg-[#FFFFFF] transition-colors"
    >
      {/* Dish photo */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#111111] bg-[#EFECE6] flex items-center justify-center">
        {recipe.mainImage ? (
          <img
            src={recipe.mainImage}
            alt={recipe.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#666666]">
            Photo Pending
          </span>
        )}
        {recipe.withoutOnionGarlic && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] font-medium bg-[#F8F8F6] text-[#111111] border border-[#111111]">
            No Onion/Garlic
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-[11px] uppercase tracking-[0.14em] font-medium px-2 py-0.5 border border-[#111111] text-[#111111]">
              {recipe.cuisine}
            </span>
            <span className="text-[11px] uppercase tracking-[0.1em] px-2 py-0.5 border border-[#111111] bg-[#111111] text-[#F8F8F6]">
              {ingredientCount} {ingredientCount === 1 ? 'Ingredient' : 'Ingredients'}
            </span>
          </div>

          <h3 className="font-pixel text-base sm:text-lg leading-snug text-[#111111] group-hover:underline underline-offset-4 decoration-1">
            {recipe.title}
          </h3>

          {recipe.servingLabel && (
            <p className="mt-1 font-mono text-[11px] text-[#666666] truncate">
              ({recipe.servingLabel})
            </p>
          )}

          <p className="mt-2.5 text-sm text-[#666666] leading-relaxed line-clamp-2">
            {recipe.description}
          </p>
        </div>

        <div className="pt-3 border-t border-[#111111]/20 flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-[#666666]">
          <span>{recipe.prepTime || '—'}</span>
          <span className="text-[#111111] font-medium">Read Recipe →</span>
        </div>
      </div>
    </Link>
  );
}
