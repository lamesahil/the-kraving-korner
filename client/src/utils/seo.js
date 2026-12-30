const DEFAULT_TITLE = 'The Kraving Korner — Home Cooking, Simplified';
const DEFAULT_DESCRIPTION =
  'Tactile editorial recipes from The Kraving Korner—visual ingredient prep boards, 5-ingredient minimalists, and onion/garlic-free dishes.';
const BRAND_NAME = 'The Kraving Korner';

function upsertMeta(attrName, attrValue, content) {
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  const existed = Boolean(tag);
  const prevContent = tag ? tag.getAttribute('content') : null;

  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);

  return () => {
    if (!existed) {
      tag.remove();
    } else if (prevContent !== null) {
      tag.setAttribute('content', prevContent);
    } else {
      tag.removeAttribute('content');
    }
  };
}

function parsePrepTimeToIso(prepTime) {
  if (!prepTime || typeof prepTime !== 'string') return undefined;
  const text = prepTime.toLowerCase();
  const hrMatch = text.match(/(\d+)\s*(?:hr|hour)/);
  const minMatch = text.match(/(\d+)\s*(?:min|m\b)/);
  const hours = hrMatch ? Number(hrMatch[1]) : 0;
  const mins = minMatch ? Number(minMatch[1]) : 0;
  if (!hours && !mins) return undefined;
  return `PT${hours ? `${hours}H` : ''}${mins ? `${mins}M` : ''}`;
}

export function applyRecipeSeo(recipe) {
  if (!recipe || !recipe.title) return () => {};

  const prevTitle = document.title;
  const pageTitle = `${recipe.title} | ${BRAND_NAME}`;
  const description = String(recipe.description || DEFAULT_DESCRIPTION).slice(0, 160);
  const url = window.location.href;
  const image = recipe.mainImage || '';

  document.title = pageTitle;

  const cleanups = [
    upsertMeta('name', 'description', description),
    upsertMeta('property', 'og:site_name', BRAND_NAME),
    upsertMeta('property', 'og:title', pageTitle),
    upsertMeta('property', 'og:description', description),
    upsertMeta('property', 'og:type', 'article'),
    upsertMeta('property', 'og:url', url),
    upsertMeta('property', 'og:image', image),
    upsertMeta('name', 'twitter:card', 'summary_large_image'),
    upsertMeta('name', 'twitter:title', pageTitle),
    upsertMeta('name', 'twitter:description', description),
    upsertMeta('name', 'twitter:image', image),
  ];

  // Build schema.org Recipe JSON-LD
  const keywords = [recipe.cuisine];
  if (recipe.isFiveIngredients) keywords.push('5 ingredients', 'easy recipe');
  if (recipe.withoutOnionGarlic) keywords.push('no onion no garlic', 'sattvic');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.description || description,
    author: {
      '@type': 'Organization',
      name: BRAND_NAME,
    },
    publisher: {
      '@type': 'Organization',
      name: BRAND_NAME,
    },
    image: image ? [image] : undefined,
    recipeCuisine: recipe.cuisine,
    prepTime: parsePrepTimeToIso(recipe.prepTime),
    recipeYield: recipe.servings || undefined,
    keywords: keywords.filter(Boolean).join(', '),
    recipeIngredient: Array.isArray(recipe.ingredients)
      ? recipe.ingredients.map((i) => `${i.quantity} ${i.name}`.trim())
      : [],
    recipeInstructions:
      Array.isArray(recipe.stepStages) && recipe.stepStages.length > 0
        ? recipe.stepStages.map((stage, stageIdx) => ({
            '@type': 'HowToSection',
            name: stage.title,
            position: stageIdx + 1,
            itemListElement: Array.isArray(stage.steps)
              ? stage.steps.map((step, stepIdx) => ({
                  '@type': 'HowToStep',
                  position: stepIdx + 1,
                  text: step,
                }))
              : [],
          }))
        : Array.isArray(recipe.instructions)
          ? recipe.instructions.map((step, idx) => ({
              '@type': 'HowToStep',
              position: idx + 1,
              text: step,
            }))
          : [],
    datePublished: recipe.createdAt || undefined,
    dateModified: recipe.updatedAt || undefined,
    url,
  };

  const scriptId = 'the-kraving-korner-recipe-jsonld';
  const prevScript = document.getElementById(scriptId);
  if (prevScript) prevScript.remove();

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = scriptId;
  script.textContent = JSON.stringify(jsonLd);
  document.head.appendChild(script);

  return () => {
    document.title = prevTitle || DEFAULT_TITLE;
    cleanups.forEach((fn) => fn());
    script.remove();
  };
}
