const SAMPLE_RECIPES = [
  {
    title: 'Miso Blistered Cherry Tomato Pasta',
    slug: 'miso-blistered-cherry-tomato-pasta',
    description:
      'Sweet cherry tomatoes burst in brown butter and white miso to coat al dente spaghetti in a glossy umami emulsion. Five pantry staples, zero onion or garlic, ready in twenty minutes flat.',
    cuisine: 'Italian',
    prepTime: '20 mins',
    servings: '2 servings',
    withoutOnionGarlic: true,
    featured: true,
    status: 'published',
    mainImage:
      'https://images.unsplash.com/photo-1498579150354-977475b7ea0b?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      {
        name: 'spaghetti',
        quantity: '200g',
        image:
          'https://images.unsplash.com/photo-1551462147-37885acc36f1?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'cherry tomatoes',
        quantity: '2 pints',
        image:
          'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'white miso',
        quantity: '1 Tbsp',
        image:
          'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'unsalted butter',
        quantity: '3 Tbsp',
        image:
          'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'fresh basil leaves',
        quantity: '1 handful',
        image:
          'https://images.unsplash.com/photo-1618164436241-4473940d1f5c?auto=format&fit=crop&w=300&q=80',
      },
    ],
    instructions: [
      'Bring a wide pot of generously salted water to a rolling boil and drop in the spaghetti until just shy of al dente.',
      'While pasta cooks, melt the butter in a heavy skillet over medium-high heat until foamy and nutty.',
      'Tumble in the whole cherry tomatoes with a pinch of salt and let them blister undisturbed for 4 minutes until skins split.',
      'Press half the tomatoes gently with the back of a wooden spoon to release their sweet juices into the butter.',
      'Ladle 1/2 cup of starchy pasta cooking water into a small bowl and whisk in the white miso until completely smooth.',
      'Turn the skillet heat down to low, transfer in the drained spaghetti, and pour over the miso broth.',
      'Toss vigorously with tongs for 60 seconds until the sauce turns velvety and clings tightly to every strand.',
      'Fold in torn basil leaves off the heat, crack black pepper generously on top, and serve immediately in warm bowls.',
    ],
  },
  {
    title: 'Crisp Smash Burger With Pickled Slaw',
    slug: 'crisp-smash-burger-with-pickled-slaw',
    description:
      'Lacy-edged cast-iron beef patties double stacked with sharp cheddar, tangy pickle relish, and smoky mustard mayo tucked inside toasted potato buns.',
    cuisine: 'American',
    prepTime: '20 mins',
    servings: '2 servings',
    withoutOnionGarlic: false,
    featured: true,
    status: 'published',
    mainImage:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      {
        name: '80/20 ground beef',
        quantity: '300g',
        image:
          'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'aged cheddar slices',
        quantity: '4 slices',
        image:
          'https://images.unsplash.com/photo-1618164435735-413d3b066c9a?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'brioche burger buns',
        quantity: '2 buns',
        image:
          'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'dill pickles',
        quantity: '6 slices',
        image:
          'https://images.unsplash.com/photo-1607532941433-304659e8198a?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'shredded green cabbage',
        quantity: '1 cup',
        image:
          'https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'Dijon mustard & mayo',
        quantity: '2 Tbsp',
        image: '',
      },
    ],
    instructions: [
      'Divide the cold ground beef into four loose 75g balls without overworking the meat.',
      'Heat a dry cast-iron skillet until smoking hot and toast the buttered bun halves cut-side down until golden.',
      'Toss shredded cabbage with pickle brine and a pinch of kosher salt for a quick 5-minute slaw.',
      'Place two beef balls onto the dry skillet and smash flat immediately with a sturdy spatula lined with parchment.',
      'Season generously with salt and black pepper, cooking undisturbed for 90 seconds until edges turn crisp and lacy.',
      'Flip each patty, drape cheddar slices on top, and cook another 45 seconds until melted.',
      'Spread Dijon mayo across both toasted bun heels and layer the double patties high.',
      'Crown with crisp dill pickles and tangy cabbage slaw, then press down lightly and eat hot.',
    ],
  },
  {
    title: 'Charred Corn & Queso Fresco Tacos',
    slug: 'charred-corn-queso-fresco-tacos',
    description:
      'Blistered sweet corn kernels, smoky ancho chili butter, crumbled queso fresco, and bright lime crema folded into warm handmade corn tortillas.',
    cuisine: 'Mexican',
    prepTime: '18 mins',
    servings: '3 servings',
    withoutOnionGarlic: true,
    featured: true,
    status: 'published',
    mainImage:
      'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      {
        name: 'corn tortillas',
        quantity: '6 small',
        image:
          'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'sweet corn kernels',
        quantity: '2 cups',
        image:
          'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'queso fresco',
        quantity: '1/2 cup',
        image: '',
      },
      {
        name: 'ripe limes',
        quantity: '2 whole',
        image:
          'https://images.unsplash.com/photo-1582281298055-e25b84a30b0b?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'fresh cilantro',
        quantity: '1/2 bunch',
        image:
          'https://images.unsplash.com/photo-1588879460618-9249e7d947d1?auto=format&fit=crop&w=300&q=80',
      },
    ],
    instructions: [
      'Heat a heavy cast-iron pan over high heat until dry and intensely hot.',
      'Add the corn kernels in a single layer and let them char without stirring for 3 minutes until deeply blistered.',
      'Toss the charred corn with a squeeze of fresh lime juice, flaky sea salt, and chopped cilantro stems.',
      'Warm the corn tortillas directly over an open burner flame or in the dry skillet for 20 seconds per side.',
      'Wrap warmed tortillas in a clean kitchen towel to steam and stay pliable while assembling.',
      'Spoon generous heaps of smoky charred corn down the center of each tortilla.',
      'Scatter crumbled queso fresco and fresh cilantro leaves across the warm corn.',
      'Finish with extra lime wedges on the plate for squeezing right before each bite.',
    ],
  },
  {
    title: 'Brown Butter Herb Omelette',
    slug: 'brown-butter-herb-omelette',
    description:
      'A classic Parisian bistro omelette with a pale golden exterior, creamy curds inside, and nutty browned butter folded with tarragon and chives.',
    cuisine: 'French',
    prepTime: '10 mins',
    servings: '1 serving',
    withoutOnionGarlic: true,
    featured: false,
    status: 'published',
    mainImage:
      'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      {
        name: 'pasture-raised eggs',
        quantity: '3 large',
        image:
          'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'cultured butter',
        quantity: '1.5 Tbsp',
        image:
          'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'Gruyere cheese',
        quantity: '1/4 cup',
        image: '',
      },
      {
        name: 'tarragon & parsley',
        quantity: '2 Tbsp',
        image:
          'https://images.unsplash.com/photo-1618164436241-4473940d1f5c?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'flaky sea salt',
        quantity: '1/2 tsp',
        image: '',
      },
    ],
    instructions: [
      'Crack the eggs into a bowl with a pinch of salt and whisk briskly with a fork until no streaks remain.',
      'Finely mince the fresh tarragon and flat-leaf parsley and grate the Gruyere cheese.',
      'Melt butter in an 8-inch nonstick skillet over medium heat until foaming subsides and milk solids smell toasted.',
      'Pour in the beaten eggs and immediately stir rapidly with a silicone spatula while shaking the pan.',
      'Once soft, custardy curds form across the base, stop stirring and tilt the skillet slightly.',
      'Scatter grated Gruyere and chopped herbs down the center line of the omelette.',
      'Use the spatula to fold one third over the filling, then roll seamlessly onto a warmed plate.',
      'Brush the glossy top with a tiny swipe of butter and sprinkle flaky salt to finish.',
    ],
  },
  {
    title: 'Jeera Aloo & Crisp Paratha',
    slug: 'jeera-aloo-crisp-paratha',
    description:
      'Sattvic comfort food: baby potatoes pan-tossed in toasted cumin seeds, turmeric, ginger juliennes, and amchur—completely free of onion and garlic.',
    cuisine: 'Indian',
    prepTime: '25 mins',
    servings: '2 servings',
    withoutOnionGarlic: true,
    featured: false,
    status: 'published',
    mainImage:
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      {
        name: 'baby potatoes',
        quantity: '450g',
        image:
          'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'whole cumin seeds',
        quantity: '1.5 tsp',
        image: '',
      },
      {
        name: 'fresh ginger',
        quantity: '1 inch',
        image:
          'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'ghee or neutral oil',
        quantity: '2 Tbsp',
        image: '',
      },
      {
        name: 'turmeric & amchur',
        quantity: '1 tsp each',
        image: '',
      },
      {
        name: 'fresh coriander',
        quantity: '1/3 cup',
        image:
          'https://images.unsplash.com/photo-1588879460618-9249e7d947d1?auto=format&fit=crop&w=300&q=80',
      },
    ],
    instructions: [
      'Boil the baby potatoes in salted water until fork-tender, drain, cool slightly, and cube into bite-sized pieces.',
      'Warm ghee in a wide kadai or heavy skillet over medium heat until shimmering.',
      'Add whole cumin seeds and let them crackle and turn fragrant for 20 seconds without scorching.',
      'Toss in thin ginger juliennes and green chili slices, stirring briskly for 15 seconds.',
      'Add cubed potatoes, turmeric, and salt; sauté undisturbed for 3 minutes so the edges crisp golden.',
      'Sprinkle dry mango powder (amchur) and roasted coriander powder over the potatoes.',
      'Toss gently to coat every potato cube in the spiced golden crust.',
      'Fold in chopped fresh coriander off the heat and serve alongside flaky hot parathas.',
    ],
  },
  {
    title: 'Ricotta Lemon Toast With Honey',
    slug: 'ricotta-lemon-toast-with-honey',
    description:
      'Thick-cut country sourdough grilled in olive oil, cloud-whipped whole milk ricotta, bright Meyer lemon zest, and warm wildflower honey.',
    cuisine: 'Italian',
    prepTime: '8 mins',
    servings: '2 servings',
    withoutOnionGarlic: true,
    featured: false,
    status: 'published',
    mainImage:
      'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1000&q=85',
    ingredients: [
      {
        name: 'country sourdough',
        quantity: '2 thick slices',
        image:
          'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'whole milk ricotta',
        quantity: '3/4 cup',
        image: '',
      },
      {
        name: 'lemon zest & juice',
        quantity: '1 lemon',
        image:
          'https://images.unsplash.com/photo-1590502593747-42a996133562?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'wildflower honey',
        quantity: '2 Tbsp',
        image:
          'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'extra virgin olive oil',
        quantity: '1 Tbsp',
        image: '',
      },
    ],
    instructions: [
      'Brush both sides of thick country sourdough slices lightly with extra virgin olive oil.',
      'Toast in a skillet or under a broiler until the crust is deeply crisp and blistered.',
      'Whip the cold ricotta in a small bowl with a pinch of salt and half the lemon zest until airy.',
      'Swoosh generous spoonfuls of whipped ricotta onto the warm toasted bread.',
      'Drizzle wildflower honey in ribbons across the creamy ricotta ridges.',
      'Finish with remaining lemon zest, flaky sea salt, and cracked black pepper.',
    ],
  },
];

module.exports = SAMPLE_RECIPES;
