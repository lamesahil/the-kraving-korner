import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { useKitchenSound } from '../hooks/useKitchenSound';
import { fetchRecipes } from '../lib/api';

function makeKeyHandler(action) {
  return (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      action();
    }
  };
}

export default function KitchenHero({
  fiveIngredients,
  noOnionGarlic,
  onSelectFiveIngredients,
  onSelectNoOnionGarlic,
  recipes = [],
}) {
  const navigate = useNavigate();
  const { sfxEnabled, toggleSfx, playWhistle, playClink, playLatch, playChop, playChime } =
    useKitchenSound();

  // Persistent toggle states
  const [ovenOpen, setOvenOpen] = useState(false);
  const [cabinetOpen, setCabinetOpen] = useState(false);
  const [chefBubbleOpen, setChefBubbleOpen] = useState(false);
  const [loadingRandom, setLoadingRandom] = useState(false);

  // One-shot pulse counters so repeated rapid clicks always restart the CSS animation cleanly
  const [pulses, setPulses] = useState({});
  const timersRef = useRef({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  const triggerPulse = useCallback((key, durationMs = 1100) => {
    setPulses((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
    if (timersRef.current[key]) {
      clearTimeout(timersRef.current[key]);
    }
    timersRef.current[key] = setTimeout(() => {
      setPulses((prev) => ({ ...prev, [key]: 0 }));
    }, durationMs);
  }, []);

  const scrollToRecipes = () => {
    const el = document.getElementById('recipes');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Interactive prop handlers
  const handleCookerClick = () => {
    triggerPulse('cooker', 1350);
    playWhistle();
  };

  const handleOvenClick = () => {
    setOvenOpen((prev) => !prev);
    playLatch();
  };

  const handleHangingItemClick = (itemKey) => {
    triggerPulse(itemKey, 1050);
    playClink();
  };

  const handleShelfPotClick = () => {
    triggerPulse('shelfPot', 900);
    playClink();
  };

  const handlePlantClick = () => {
    triggerPulse('plant', 950);
    playChime();
  };

  const handleBoardClick = () => {
    triggerPulse('board', 600);
    playChop();
  };

  const handleBowlClick = () => {
    triggerPulse('bowl', 550);
    playChime();
  };

  const handleUtensilsClick = () => {
    triggerPulse('utensils', 600);
    playClink();
  };

  const handleCabinetClick = () => {
    setCabinetOpen((prev) => !prev);
    playLatch();
  };

  const handleStackClick = () => {
    triggerPulse('stack', 650);
    playClink();
  };

  const handleChefClick = () => {
    triggerPulse('chef', 800);
    setChefBubbleOpen((prev) => !prev);
    playChime();
  };

  const handleRandomRecipe = async () => {
    playChime();
    let pool = Array.isArray(recipes) && recipes.length > 0 ? recipes : [];
    if (pool.length === 0) {
      setLoadingRandom(true);
      try {
        const res = await fetchRecipes({ limit: 50 });
        pool = res.items || [];
      } catch (_err) {
        pool = [];
      } finally {
        setLoadingRandom(false);
      }
    }
    if (pool.length > 0) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setChefBubbleOpen(false);
      navigate(`/recipes/${picked.slug || picked._id}`);
    } else {
      setChefBubbleOpen(false);
      scrollToRecipes();
    }
  };

  return (
    <section aria-label="The Kraving Korner Illustrated Hero">
      {/* UPPER WALL (#EAE3D9) WITH SUBTLE TILE GRID & INTERACTIVE WALL PROPS */}
      <div
        className="relative overflow-hidden bg-[#EAE3D9] pt-8 sm:pt-12"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(17,17,17,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.045) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          {/* Top-right subtle SFX Toggle Pill */}
          <div className="flex justify-end mb-2 relative z-20">
            <button
              type="button"
              onClick={toggleSfx}
              aria-pressed={sfxEnabled}
              aria-label={sfxEnabled ? 'Mute kitchen sound effects' : 'Enable kitchen sound effects'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#111111] bg-[#F8F8F6] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors font-mono text-[10px] uppercase tracking-[0.14em]"
            >
              {sfxEnabled ? (
                <Volume2 className="w-3 h-3" strokeWidth={1.75} />
              ) : (
                <VolumeX className="w-3 h-3" strokeWidth={1.75} />
              )}
              <span>SFX: {sfxEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Top Framing Props Row: Left Hanging Rail + Right Wooden Shelf */}
          <div className="flex items-start justify-between gap-4 pointer-events-none select-none mb-2 lg:mb-0">
            {/* TOP-LEFT: Hanging Black Frying Pan & Spoons on a Rail */}
            <div className="w-40 sm:w-52 lg:w-60 pointer-events-auto">
              <svg
                viewBox="0 0 240 135"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto overflow-visible"
                aria-label="Hanging frying pan and spoons"
              >
                {/* Wall Rail */}
                <rect x="12" y="18" width="210" height="5" rx="2.5" fill="#1F1F1F" />
                <circle cx="18" cy="20.5" r="4" fill="#1F1F1F" />
                <circle cx="216" cy="20.5" r="4" fill="#1F1F1F" />

                {/* Hooks */}
                <path d="M58 23V34" stroke="#1F1F1F" strokeWidth="3" strokeLinecap="round" />
                <path d="M126 23V32" stroke="#1F1F1F" strokeWidth="3" strokeLinecap="round" />
                <path d="M168 23V32" stroke="#1F1F1F" strokeWidth="3" strokeLinecap="round" />

                {/* Hanging Black Frying Pan */}
                <g
                  key={`pan-${pulses.pan || 0}`}
                  role="button"
                  tabIndex={0}
                  aria-label="Swing hanging frying pan"
                  onClick={() => handleHangingItemClick('pan')}
                  onKeyDown={makeKeyHandler(() => handleHangingItemClick('pan'))}
                  style={{ transformOrigin: '58px 23px', transformBox: 'view-box' }}
                  className={`cursor-pointer focus:outline-none transition-transform duration-200 hover:-rotate-3 ${
                    pulses.pan ? 'kh-pendulum' : ''
                  }`}
                >
                  <rect x="53" y="34" width="10" height="36" rx="4" fill="#181818" />
                  <circle cx="58" cy="40" r="2.2" fill="#EAE3D9" />
                  <circle cx="58" cy="96" r="32" fill="#181818" />
                  <circle cx="58" cy="96" r="24" fill="#2A2A2A" stroke="#3D3D3D" strokeWidth="1.5" />
                  <circle cx="58" cy="96" r="10" fill="#1F1F1F" />
                </g>

                {/* Ladle / Large Spoon */}
                <g
                  key={`ladle-${pulses.ladle || 0}`}
                  role="button"
                  tabIndex={0}
                  aria-label="Swing hanging ladle"
                  onClick={() => handleHangingItemClick('ladle')}
                  onKeyDown={makeKeyHandler(() => handleHangingItemClick('ladle'))}
                  style={{ transformOrigin: '126px 23px', transformBox: 'view-box' }}
                  className={`cursor-pointer focus:outline-none transition-transform duration-200 hover:rotate-3 ${
                    pulses.ladle ? 'kh-pendulum' : ''
                  }`}
                >
                  <rect x="124" y="32" width="4" height="44" rx="2" fill="#181818" />
                  <ellipse cx="126" cy="84" rx="11" ry="13" fill="#181818" />
                  <ellipse cx="126" cy="84" rx="7" ry="9" fill="#323232" />
                </g>

                {/* Small Spoon */}
                <g
                  key={`spoon-${pulses.spoon || 0}`}
                  role="button"
                  tabIndex={0}
                  aria-label="Swing hanging spoon"
                  onClick={() => handleHangingItemClick('spoon')}
                  onKeyDown={makeKeyHandler(() => handleHangingItemClick('spoon'))}
                  style={{ transformOrigin: '168px 23px', transformBox: 'view-box' }}
                  className={`cursor-pointer focus:outline-none transition-transform duration-200 hover:-rotate-3 ${
                    pulses.spoon ? 'kh-pendulum' : ''
                  }`}
                >
                  <rect x="166" y="32" width="4" height="34" rx="2" fill="#181818" />
                  <ellipse cx="168" cy="72" rx="8" ry="10" fill="#181818" />
                  <ellipse cx="168" cy="72" rx="5" ry="6.5" fill="#323232" />
                </g>
              </svg>
            </div>

            {/* TOP-RIGHT: Wooden Shelf with Black Stockpot and Potted Plant */}
            <div className="w-44 sm:w-56 lg:w-64 pointer-events-auto">
              <svg
                viewBox="0 0 260 140"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto overflow-visible"
                aria-label="Wooden shelf with stockpot and potted plant"
              >
                {/* Black Stockpot */}
                <g
                  role="button"
                  tabIndex={0}
                  aria-label="Rattle shelf stockpot lid"
                  onClick={handleShelfPotClick}
                  onKeyDown={makeKeyHandler(handleShelfPotClick)}
                  className="cursor-pointer focus:outline-none group"
                >
                  <rect x="44" y="42" width="68" height="46" rx="4" fill="#181818" />
                  <path d="M34 55H44M112 55H122" stroke="#181818" strokeWidth="4" strokeLinecap="round" />
                  <rect x="52" y="49" width="6" height="30" rx="3" fill="#323232" />
                  {/* Lid group */}
                  <g
                    key={`shelf-lid-${pulses.shelfPot || 0}`}
                    style={{ transformOrigin: '78px 40px', transformBox: 'view-box' }}
                    className={`transition-transform duration-200 group-hover:-translate-y-0.5 ${
                      pulses.shelfPot ? 'kh-lid-rattle' : ''
                    }`}
                  >
                    <rect x="41" y="38" width="74" height="7" rx="2" fill="#2A2A2A" />
                    <rect x="68" y="30" width="20" height="8" rx="3" fill="#181818" />
                  </g>
                </g>

                {/* Potted Plant */}
                <g
                  role="button"
                  tabIndex={0}
                  aria-label="Rustle potted herb plant"
                  onClick={handlePlantClick}
                  onKeyDown={makeKeyHandler(handlePlantClick)}
                  className="cursor-pointer focus:outline-none group"
                >
                  <g
                    key={`plant-${pulses.plant || 0}`}
                    style={{ transformOrigin: '185px 62px', transformBox: 'view-box' }}
                    className={`transition-transform duration-200 group-hover:rotate-2 ${
                      pulses.plant ? 'kh-leaf-sway' : ''
                    }`}
                  >
                    <path d="M180 62C176 42 160 30 148 34C158 46 168 54 176 64Z" fill="#6B8E78" />
                    <path d="M184 62C184 36 176 18 186 14C194 24 192 46 188 62Z" fill="#5A7A66" />
                    <path d="M188 64C196 42 212 30 222 36C214 48 202 56 192 64Z" fill="#6B8E78" />
                    <path d="M174 64C166 52 152 50 144 56C155 62 166 64 174 64Z" fill="#82A68F" />
                  </g>
                  {/* Terracotta Pot */}
                  <path d="M162 62H208L201 88H169L162 62Z" fill="#C86D51" />
                  <rect x="159" y="58" width="52" height="7" rx="2" fill="#B55D43" />
                </g>

                {/* Wooden Shelf */}
                <rect x="14" y="88" width="232" height="12" rx="2" fill="#B98558" stroke="#1F1F1F" strokeWidth="1.5" />
                <path d="M44 100V122L60 100H44Z" fill="#8F623B" />
                <path d="M216 100V122L200 100H216Z" fill="#8F623B" />
              </svg>
            </div>
          </div>

          {/* CENTER HERO HEADLINE + MONOSPACED SUBTEXT + DUSTY-BLUE CTA */}
          <div className="max-w-4xl mx-auto text-center pb-8 sm:pb-10 lg:-mt-16 relative z-10 px-1">
            <h1
              className="font-pixel leading-[1.18] tracking-tight uppercase"
              style={{ fontSize: 'clamp(1.15rem, 4.1vw, 3.05rem)' }}
            >
              <span className="text-[#6B8E78]">HI, </span>
              <span className="text-[#C86D51]">WELCOME </span>
              <span className="text-[#D4A359]">TO</span>
              <br />
              <span className="text-[#5B7C99]">THE </span>
              <span className="text-[#6B8E78]">KRAVING </span>
              <span className="text-[#C86D51]">K</span>
              <span className="text-[#D4A359]">O</span>
              <span className="text-[#5B7C99]">R</span>
              <span className="text-[#6B8E78]">N</span>
              <span className="text-[#C86D51]">E</span>
              <span className="text-[#D4A359]">R</span>
              <span className="text-[#5B7C99]">.</span>
            </h1>

            <p className="mt-4 sm:mt-5 font-mono text-xs sm:text-sm md:text-[15px] text-[#3A352F] leading-relaxed max-w-xl mx-auto">
              Your friend in the kitchen. Simple, visual recipes—from 5-ingredient meals to no
              onion &amp; garlic dishes.
            </p>

            <div className="mt-6 flex flex-col items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playChime();
                  scrollToRecipes();
                }}
                className="px-7 py-3 bg-[#5B7C99] text-[#F8F8F6] border border-[#111111] font-mono text-xs sm:text-sm uppercase tracking-[0.14em] font-medium hover:bg-[#496782] transition-colors"
              >
                EXPLORE RECIPES
              </button>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#3A352F]/60">
                PSST: CLICK AROUND THE KITCHEN
              </p>
            </div>
          </div>
        </div>

        {/* MID-GROUND COUNTERTOP SVG SCENE */}
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
          <svg
            viewBox="0 0 1200 225"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-auto block overflow-visible"
            aria-label="Interactive sage green stove and pink countertop with cooking prep"
          >
            {/* Subtle Backsplash Tile Accent behind Counter */}
            <rect x="0" y="75" width="1200" height="150" fill="#E3DBD0" fillOpacity="0.45" />

            {/* === LEFT: SAGE-GREEN STOVE (#6D8B74) === */}
            <g>
              {/* Pressure Cooker / Simmering Pot (Click -> whistle + lid rattle + steam burst!) */}
              <g
                role="button"
                tabIndex={0}
                aria-label="Click pressure cooker to whistle and release steam"
                onClick={handleCookerClick}
                onKeyDown={makeKeyHandler(handleCookerClick)}
                className="cursor-pointer focus:outline-none group"
              >
                {/* Resting subtle steam wisps */}
                <path
                  d="M170 33C166 25 174 19 170 11M190 37C186 27 195 21 190 11M210 33C206 25 214 19 210 11"
                  stroke="#8D9E93"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity={pulses.cooker ? 0.35 : 0.85}
                />

                {/* Energetic Steam Puff Burst on click */}
                {pulses.cooker > 0 && (
                  <g key={`steam-${pulses.cooker}`} style={{ transformOrigin: '190px 30px', transformBox: 'view-box' }}>
                    <circle cx="176" cy="24" r="9" fill="#F8F8F6" stroke="#111111" strokeWidth="1" className="kh-steam-burst" />
                    <circle cx="192" cy="18" r="12" fill="#F8F8F6" stroke="#111111" strokeWidth="1" className="kh-steam-burst" style={{ animationDelay: '0.08s' }} />
                    <circle cx="206" cy="24" r="8" fill="#F8F8F6" stroke="#111111" strokeWidth="1" className="kh-steam-burst" style={{ animationDelay: '0.16s' }} />
                    <circle cx="188" cy="10" r="7" fill="#FFFFFF" stroke="#8D9E93" strokeWidth="1" className="kh-steam-burst" style={{ animationDelay: '0.24s' }} />
                  </g>
                )}

                {/* Pot Body */}
                <rect x="144" y="53" width="92" height="50" rx="5" fill="#1F1F1F" />
                <path d="M132 67H144M236 67H248" stroke="#1F1F1F" strokeWidth="4.5" strokeLinecap="round" />

                {/* Cooker Lid + Whistle Valve */}
                <g
                  key={`lid-${pulses.cooker || 0}`}
                  style={{ transformOrigin: '190px 49px', transformBox: 'view-box' }}
                  className={`transition-transform duration-150 group-hover:-translate-y-0.5 ${
                    pulses.cooker ? 'kh-lid-rattle' : ''
                  }`}
                >
                  <rect x="140" y="47" width="100" height="8" rx="3" fill="#C86D51" stroke="#111111" strokeWidth="1.2" />
                  <rect x="178" y="39" width="24" height="8" rx="3" fill="#1F1F1F" />
                  {/* Small pressure whistle knob */}
                  <rect x="160" y="41" width="6" height="6" rx="1" fill="#D4A359" stroke="#111111" strokeWidth="1" />
                </g>
              </g>

              {/* Burner Grates */}
              <rect x="128" y="103" width="124" height="6" rx="2" fill="#1F1F1F" />
              <rect x="275" y="103" width="80" height="6" rx="2" fill="#1F1F1F" />

              {/* Stove Body */}
              <rect x="88" y="109" width="300" height="116" fill="#6D8B74" stroke="#111111" strokeWidth="2" />
              <rect x="88" y="109" width="300" height="24" fill="#5B7862" stroke="#111111" strokeWidth="2" />
              {/* Knobs */}
              <circle cx="122" cy="121" r="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.5" />
              <circle cx="152" cy="121" r="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.5" />
              <circle cx="324" cy="121" r="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.5" />
              <circle cx="354" cy="121" r="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.5" />

              {/* Interactive Oven Door (Click -> toggle open/close revealing warm glow + baking tray!) */}
              <g
                role="button"
                tabIndex={0}
                aria-label={ovenOpen ? 'Close oven door' : 'Open oven door'}
                aria-pressed={ovenOpen}
                onClick={handleOvenClick}
                onKeyDown={makeKeyHandler(handleOvenClick)}
                className="cursor-pointer focus:outline-none"
              >
                {/* Oven Cavity Behind Door */}
                <rect
                  x="124"
                  y="148"
                  width="228"
                  height="64"
                  rx="3"
                  fill={ovenOpen ? '#3C2A1E' : '#2A342D'}
                  stroke="#111111"
                  strokeWidth="2"
                />
                {ovenOpen && (
                  <g>
                    {/* Warm interior glow */}
                    <rect x="128" y="152" width="220" height="56" rx="2" fill="#D4A359" fillOpacity="0.45" />
                    <ellipse cx="238" cy="180" rx="88" ry="20" fill="#F4C27A" fillOpacity="0.45" />
                    {/* Wire rack & mini baking tray silhouette */}
                    <line x1="132" y1="186" x2="344" y2="186" stroke="#111111" strokeWidth="1.5" />
                    <rect x="180" y="170" width="116" height="16" rx="2" fill="#C86D51" stroke="#111111" strokeWidth="1.6" />
                    <rect x="192" y="164" width="92" height="6" rx="3" fill="#E8C99A" stroke="#111111" strokeWidth="1.2" />
                    {/* Dropped oven door flap */}
                    <rect x="118" y="210" width="240" height="12" rx="2" fill="#5B7862" stroke="#111111" strokeWidth="1.8" />
                    <rect x="148" y="213" width="180" height="4" rx="2" fill="#EAE3D9" />
                  </g>
                )}

                {!ovenOpen && (
                  <g className="transition-opacity duration-200 hover:opacity-90">
                    <rect x="132" y="145" width="212" height="7" rx="3" fill="#EAE3D9" stroke="#111111" strokeWidth="1.5" />
                    <rect x="124" y="163" width="228" height="48" rx="4" fill="#2A342D" stroke="#111111" strokeWidth="2" />
                    <line x1="138" y1="181" x2="178" y2="169" stroke="#53685A" strokeWidth="3" strokeLinecap="round" />
                  </g>
                )}
              </g>
            </g>

            {/* === CENTER & RIGHT: PINK COUNTERTOP (#E5989B) & CABINETS === */}
            <g>
              {/* Countertop Slab */}
              <rect x="388" y="109" width="724" height="20" fill="#E5989B" stroke="#111111" strokeWidth="2" />

              {/* Lower Counter Cabinets (Click -> toggle doors open revealing spice jars / pantry doodle!) */}
              <g
                role="button"
                tabIndex={0}
                aria-label={cabinetOpen ? 'Close cabinet doors' : 'Open cabinet doors to peek at pantry'}
                aria-pressed={cabinetOpen}
                onClick={handleCabinetClick}
                onKeyDown={makeKeyHandler(handleCabinetClick)}
                className="cursor-pointer focus:outline-none"
              >
                {/* Cabinet Interior */}
                <rect
                  x="388"
                  y="129"
                  width="724"
                  height="96"
                  fill={cabinetOpen ? '#504237' : '#DFC3B8'}
                  stroke="#111111"
                  strokeWidth="2"
                />

                {cabinetOpen ? (
                  <g>
                    {/* Pantry shelf */}
                    <rect x="408" y="182" width="684" height="6" fill="#B98558" stroke="#111111" strokeWidth="1.2" />
                    {/* Minimal pixel-style spice jars & secret pantry doodle */}
                    <rect x="452" y="150" width="28" height="32" fill="#D4A359" stroke="#111111" strokeWidth="1.5" />
                    <rect x="450" y="145" width="32" height="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.2" />
                    <rect x="492" y="144" width="26" height="38" fill="#C86D51" stroke="#111111" strokeWidth="1.5" />
                    <rect x="490" y="139" width="30" height="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.2" />
                    <rect x="530" y="156" width="26" height="26" fill="#6B8E78" stroke="#111111" strokeWidth="1.5" />
                    <rect x="528" y="151" width="30" height="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.2" />

                    {/* Secret Pantry Doodle Label */}
                    <rect x="650" y="146" width="180" height="28" fill="#F8F8F6" stroke="#111111" strokeWidth="1.5" />
                    <text
                      x="740"
                      y="164"
                      textAnchor="middle"
                      fill="#111111"
                      fontFamily="monospace"
                      fontSize="11"
                      fontWeight="600"
                    >
                      SECRET SPICE STASH
                    </text>

                    {/* Right side jars */}
                    <rect x="900" y="146" width="32" height="36" fill="#5B7C99" stroke="#111111" strokeWidth="1.5" />
                    <rect x="898" y="141" width="36" height="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.2" />
                    <rect x="944" y="154" width="26" height="28" fill="#E5989B" stroke="#111111" strokeWidth="1.5" />
                    <rect x="942" y="149" width="30" height="6" fill="#EAE3D9" stroke="#111111" strokeWidth="1.2" />

                    {/* Swung-open slim door edges */}
                    <rect x="388" y="129" width="26" height="96" fill="#DFC3B8" stroke="#111111" strokeWidth="1.8" />
                    <rect x="1086" y="129" width="26" height="96" fill="#DFC3B8" stroke="#111111" strokeWidth="1.8" />
                  </g>
                ) : (
                  <g className="hover:opacity-95 transition-opacity">
                    <line x1="630" y1="129" x2="630" y2="225" stroke="#111111" strokeWidth="2" />
                    <line x1="870" y1="129" x2="870" y2="225" stroke="#111111" strokeWidth="2" />
                    <rect x="598" y="151" width="12" height="24" rx="2" fill="#111111" />
                    <rect x="650" y="151" width="12" height="24" rx="2" fill="#111111" />
                    <rect x="838" y="151" width="12" height="24" rx="2" fill="#111111" />
                  </g>
                )}
              </g>

              {/* Wooden Cutting Board + Knife + Chopped Veggies (Click -> chop stroke + veggie hop!) */}
              <g
                role="button"
                tabIndex={0}
                aria-label="Chop veggies on cutting board"
                onClick={handleBoardClick}
                onKeyDown={makeKeyHandler(handleBoardClick)}
                className="cursor-pointer focus:outline-none group"
              >
                <rect x="462" y="97" width="215" height="12" rx="4" fill="#C48F5A" stroke="#111111" strokeWidth="1.8" />

                {/* Chef's Knife */}
                <g
                  key={`knife-${pulses.board || 0}`}
                  style={{ transformOrigin: '478px 92px', transformBox: 'view-box' }}
                  className={`transition-transform duration-150 group-hover:-rotate-3 ${
                    pulses.board ? 'kh-chop-knife' : ''
                  }`}
                >
                  <path d="M492 97L544 81L548 97H492Z" fill="#D9DEE2" stroke="#111111" strokeWidth="1.5" />
                  <rect x="464" y="88" width="30" height="8" rx="3" fill="#232323" stroke="#111111" strokeWidth="1.5" />
                </g>

                {/* Chopped Veggies */}
                <g
                  key={`veg-${pulses.board || 0}`}
                  style={{ transformOrigin: '620px 93px', transformBox: 'view-box' }}
                  className={pulses.board ? 'kh-veggie-hop' : ''}
                >
                  <circle cx="578" cy="93" r="7" fill="#C86D51" stroke="#111111" strokeWidth="1.3" />
                  <circle cx="595" cy="94" r="6" fill="#C86D51" stroke="#111111" strokeWidth="1.3" />
                  <circle cx="614" cy="93" r="5" fill="#D4A359" stroke="#111111" strokeWidth="1.3" />
                  <circle cx="628" cy="94" r="5.5" fill="#D4A359" stroke="#111111" strokeWidth="1.3" />
                  <path d="M642 95C644 85 656 83 662 93C656 98 647 98 642 95Z" fill="#6B8E78" stroke="#111111" strokeWidth="1.3" />
                </g>
              </g>

              {/* White Prep Bowl (Click -> playful bounce on bowl items!) */}
              <g
                role="button"
                tabIndex={0}
                aria-label="Bounce veggies in prep bowl"
                onClick={handleBowlClick}
                onKeyDown={makeKeyHandler(handleBowlClick)}
                className="cursor-pointer focus:outline-none group"
              >
                <g
                  key={`bowl-items-${pulses.bowl || 0}`}
                  style={{ transformOrigin: '754px 80px', transformBox: 'view-box' }}
                  className={`transition-transform duration-150 group-hover:-translate-y-0.5 ${
                    pulses.bowl ? 'kh-bowl-bounce' : ''
                  }`}
                >
                  <circle cx="745" cy="81" r="5" fill="#6B8E78" stroke="#111111" strokeWidth="1" />
                  <circle cx="758" cy="80" r="6" fill="#C86D51" stroke="#111111" strokeWidth="1" />
                  <circle cx="768" cy="82" r="4" fill="#D4A359" stroke="#111111" strokeWidth="1" />
                </g>
                <path d="M726 83H782C780 101 768 109 754 109C740 109 728 101 726 83Z" fill="#F8F8F6" stroke="#111111" strokeWidth="1.8" />
              </g>

              {/* Yellow Utensil Holder (Click -> utensils pop/wiggle!) */}
              <g
                role="button"
                tabIndex={0}
                aria-label="Wiggle cooking utensils"
                onClick={handleUtensilsClick}
                onKeyDown={makeKeyHandler(handleUtensilsClick)}
                className="cursor-pointer focus:outline-none group"
              >
                <g
                  key={`utensils-${pulses.utensils || 0}`}
                  style={{ transformOrigin: '969px 58px', transformBox: 'view-box' }}
                  className={`transition-transform duration-150 group-hover:-translate-y-1 ${
                    pulses.utensils ? 'kh-utensil-wiggle' : ''
                  }`}
                >
                  {/* Wooden Spoon */}
                  <rect x="944" y="29" width="6" height="44" rx="2" fill="#B98558" stroke="#111111" strokeWidth="1.3" />
                  <ellipse cx="947" cy="27" rx="8" ry="11" fill="#C89668" stroke="#111111" strokeWidth="1.3" />
                  {/* Spatula */}
                  <rect x="965" y="35" width="5" height="40" fill="#2A2A2A" />
                  <rect x="957" y="19" width="21" height="20" rx="3" fill="#5B7C99" stroke="#111111" strokeWidth="1.5" />
                  <line x1="963" y1="24" x2="963" y2="34" stroke="#EAE3D9" strokeWidth="1.5" />
                  <line x1="972" y1="24" x2="972" y2="34" stroke="#EAE3D9" strokeWidth="1.5" />
                  {/* Whisk */}
                  <rect x="988" y="39" width="5" height="36" fill="#C86D51" stroke="#111111" strokeWidth="1.2" />
                  <ellipse cx="990.5" cy="29" rx="8" ry="13" stroke="#111111" strokeWidth="1.5" />
                </g>
                {/* Holder Crock */}
                <rect x="932" y="59" width="74" height="50" rx="5" fill="#D4A359" stroke="#111111" strokeWidth="2" />
                <rect x="929" y="55" width="80" height="9" rx="3" fill="#E3B66D" stroke="#111111" strokeWidth="1.8" />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* FOREGROUND BLUE KITCHEN ISLAND (#5B82A6) + INTEGRATED "OUR SECRET RECIPE" TWO-BOX SECTION */}
      <div className="bg-[#5B82A6] border-t-2 border-[#111111] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          {/* Island Props Strip: Left Stacked Colorful Pots | Right Cute Mini Chef Character */}
          <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#EAE3D9]/35 relative">
            {/* LEFT: Stacked Colorful Pots (Click -> wobble!) */}
            <div className="w-40 sm:w-52">
              <svg
                viewBox="0 0 210 115"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto overflow-visible"
                aria-label="Stacked colorful cooking pots"
              >
                <g
                  key={`stack-${pulses.stack || 0}`}
                  role="button"
                  tabIndex={0}
                  aria-label="Wobble stacked pots"
                  onClick={handleStackClick}
                  onKeyDown={makeKeyHandler(handleStackClick)}
                  style={{ transformOrigin: '82px 110px', transformBox: 'view-box' }}
                  className={`cursor-pointer focus:outline-none transition-transform duration-150 hover:-rotate-1 ${
                    pulses.stack ? 'kh-stack-wobble' : ''
                  }`}
                >
                  {/* Bottom Sage Dutch Oven */}
                  <rect x="24" y="72" width="116" height="38" rx="5" fill="#6B8E78" stroke="#111111" strokeWidth="2" />
                  <rect x="20" y="66" width="124" height="8" rx="3" fill="#82A68F" stroke="#111111" strokeWidth="2" />
                  <path d="M12 85H24M140 85H152" stroke="#111111" strokeWidth="4" strokeLinecap="round" />

                  {/* Middle Mustard Pot */}
                  <rect x="38" y="38" width="88" height="28" rx="4" fill="#D4A359" stroke="#111111" strokeWidth="2" />
                  <rect x="34" y="32" width="96" height="7" rx="3" fill="#E4B870" stroke="#111111" strokeWidth="2" />
                  <path d="M28 48H38M126 48H136" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />

                  {/* Top Terracotta Saucepan */}
                  <rect x="56" y="12" width="52" height="20" rx="3" fill="#C86D51" stroke="#111111" strokeWidth="2" />
                  <rect x="74" y="5" width="16" height="7" rx="2" fill="#111111" />
                  <rect x="108" y="18" width="44" height="6" rx="3" fill="#111111" />
                </g>
              </svg>
            </div>

            {/* Center Island Decorative Tag on Desktop */}
            <div className="hidden md:flex flex-col items-center text-center pb-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#EAE3D9]">
                ISLAND PREP STATION
              </span>
              <span className="mt-1 font-pixel text-xs text-[#F8F8F6]/90">
                PICK A TRACK BELOW ↓
              </span>
            </div>

            {/* RIGHT: Cute Flat-Vector Mini Chef Holding Spatula & Phone + Hairline Speech Bubble */}
            <div className="w-36 sm:w-44 relative">
              {chefBubbleOpen && (
                <div
                  role="dialog"
                  aria-label="Chef recommendation"
                  className="kh-speech-in absolute bottom-full right-0 mb-2 w-56 border border-[#111111] bg-[#F8F8F6] p-3 z-20"
                >
                  <p className="font-pixel text-[10px] uppercase text-[#111111]">
                    CHEF&apos;S PICK
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#666666] leading-snug">
                    Not sure what to cook? Let me pick a dish for you.
                  </p>
                  <button
                    type="button"
                    onClick={handleRandomRecipe}
                    disabled={loadingRandom}
                    className="mt-2.5 w-full px-3 py-1.5 border border-[#111111] bg-[#111111] text-[#F8F8F6] hover:bg-[#C86D51] transition-colors font-mono text-[10px] uppercase tracking-[0.12em] disabled:opacity-60"
                  >
                    {loadingRandom ? 'PICKING...' : 'SURPRISE ME →'}
                  </button>
                </div>
              )}

              <svg
                viewBox="0 0 180 130"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto overflow-visible"
                aria-label="Mini chef character holding a spatula and phone"
              >
                <g
                  role="button"
                  tabIndex={0}
                  aria-label="Click chef mascot for a random recipe suggestion"
                  aria-expanded={chefBubbleOpen}
                  onClick={handleChefClick}
                  onKeyDown={makeKeyHandler(handleChefClick)}
                  className="cursor-pointer focus:outline-none group"
                >
                  {/* Chef Hat (Toque) */}
                  <path
                    d="M72 30C66 28 64 20 70 16C74 10 86 8 94 12C102 8 112 13 112 21C116 25 112 31 106 32H72Z"
                    fill="#F8F8F6"
                    stroke="#111111"
                    strokeWidth="2"
                  />
                  <rect x="73" y="30" width="34" height="9" fill="#EAE3D9" stroke="#111111" strokeWidth="2" />

                  {/* Head */}
                  <circle cx="90" cy="52" r="15" fill="#F2C6A0" stroke="#111111" strokeWidth="2" />
                  <circle cx="84.5" cy="50.5" r="2" fill="#111111" />
                  <circle cx="95.5" cy="50.5" r="2" fill="#111111" />
                  <path d="M85.5 57C87.5 59.5 92.5 59.5 94.5 57" stroke="#111111" strokeWidth="1.8" strokeLinecap="round" />

                  {/* Body & Apron */}
                  <rect x="70" y="68" width="40" height="48" rx="6" fill="#C86D51" stroke="#111111" strokeWidth="2" />
                  <rect x="76" y="74" width="28" height="42" rx="3" fill="#F8F8F6" stroke="#111111" strokeWidth="1.8" />
                  <rect x="82" y="92" width="16" height="10" rx="2" fill="#EAE3D9" stroke="#111111" strokeWidth="1.2" />

                  {/* Left Arm holding Spatula (waves on click!) */}
                  <g
                    key={`spatula-${pulses.chef || 0}`}
                    style={{ transformOrigin: '70px 76px', transformBox: 'view-box' }}
                    className={`transition-transform duration-150 group-hover:-rotate-6 ${
                      pulses.chef ? 'kh-spatula-wave' : ''
                    }`}
                  >
                    <path d="M70 76L48 64" stroke="#F2C6A0" strokeWidth="8" strokeLinecap="round" />
                    <path d="M70 76L48 64" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
                    <rect x="40" y="34" width="5" height="32" rx="2" fill="#232323" />
                    <rect x="33" y="16" width="19" height="20" rx="3" fill="#D4A359" stroke="#111111" strokeWidth="1.8" />
                    <line x1="39" y1="21" x2="39" y2="31" stroke="#111111" strokeWidth="1.5" />
                    <line x1="46" y1="21" x2="46" y2="31" stroke="#111111" strokeWidth="1.5" />
                  </g>

                  {/* Right Arm holding Phone */}
                  <path d="M110 76L132 68" stroke="#F2C6A0" strokeWidth="8" strokeLinecap="round" />
                  <path d="M110 76L132 68" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
                  <rect x="128" y="48" width="18" height="28" rx="3" fill="#1F1F1F" stroke="#111111" strokeWidth="1.8" />
                  <rect x="131" y="52" width="12" height="18" rx="1" fill="#E5989B" />
                  <circle cx="137" cy="73" r="1.3" fill="#EAE3D9" />
                </g>
              </svg>
            </div>
          </div>

          {/* "OUR SECRET RECIPE" TWO-BOX FEATURE SECTION (Integrated into the Island Base) */}
          <div className="mt-7 bg-[#F8F8F6] border border-[#111111] p-6 sm:p-8">
            <div className="text-center mb-6">
              <h2 className="font-pixel text-lg sm:text-2xl text-[#111111] uppercase tracking-tight">
                Our Secret Recipe
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Left Box: 5 INGREDIENTS OR LESS (Sage Green) */}
              <button
                type="button"
                onClick={() => {
                  playChime();
                  onSelectFiveIngredients();
                  scrollToRecipes();
                }}
                className={`text-left p-6 border transition-colors ${
                  fiveIngredients
                    ? 'border-[#111111] bg-[#EAE3D9]'
                    : 'border-[#C5BEB5] bg-[#F8F8F6] hover:border-[#111111] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-sm sm:text-base text-[#6B8E78] uppercase">
                    5 INGREDIENTS OR LESS
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[#C5BEB5] text-[#111111]">
                    {fiveIngredients ? 'ACTIVE ✓' : 'FILTER →'}
                  </span>
                </div>
                <p className="mt-2.5 font-mono text-xs sm:text-sm text-[#666666] leading-relaxed">
                  Quick everyday dishes with minimal prep.
                </p>
              </button>

              {/* Right Box: WITHOUT ONION & GARLIC (Dusty Purple) */}
              <button
                type="button"
                onClick={() => {
                  playChime();
                  onSelectNoOnionGarlic();
                  scrollToRecipes();
                }}
                className={`text-left p-6 border transition-colors ${
                  noOnionGarlic
                    ? 'border-[#111111] bg-[#EAE3D9]'
                    : 'border-[#C5BEB5] bg-[#F8F8F6] hover:border-[#111111] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-sm sm:text-base text-[#7D6B8E] uppercase">
                    WITHOUT ONION &amp; GARLIC
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[#C5BEB5] text-[#111111]">
                    {noOnionGarlic ? 'ACTIVE ✓' : 'FILTER →'}
                  </span>
                </div>
                <p className="mt-2.5 font-mono text-xs sm:text-sm text-[#666666] leading-relaxed">
                  Pure sattvic/Jain-friendly recipes without compromise.
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* DARK EDITORIAL TRANSITION STRIP (#111111) */}
      <div className="bg-[#111111] text-[#F8F8F6] border-y border-[#111111] py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.18em]">
          <span>THE KRAVING KORNER • RECIPE ARCHIVE</span>
          <span className="text-[#D4A359]">VISUAL PREP BOARDS &amp; STEP-BY-STEP GUIDES</span>
        </div>
      </div>
    </section>
  );
}
