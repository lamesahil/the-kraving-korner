import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Shield, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import GoogleAuthButton from './GoogleAuthButton';
import UserAvatar from './UserAvatar';

function KitchenLogoIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="6" y="13" width="20" height="12" rx="2" fill="#6B8E78" stroke="#111111" strokeWidth="1.5" />
      <rect x="4" y="11" width="24" height="3" rx="1" fill="#C86D51" stroke="#111111" strokeWidth="1.5" />
      <path d="M13 11V8.5C13 7.67 13.67 7 14.5 7H17.5C18.33 7 19 7.67 19 8.5V11" stroke="#111111" strokeWidth="1.5" />
      <path d="M3 16H6M26 16H29" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12 4.5C12 3.5 13 3 13 2M16 4.5C16 3.5 17 3 17 2M20 4.5C20 3.5 21 3 21 2" stroke="#5B7C99" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : true
  );
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, authError, setAuthError, signOut } = useAuth();

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 640px)');
    const handleChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const isActiveQuery = (param, value) => {
    const search = new URLSearchParams(location.search);
    return location.pathname === '/' && search.get(param) === value;
  };

  const navLinkClass = (active) =>
    `font-mono text-[11px] sm:text-xs tracking-[0.14em] uppercase font-medium transition-colors whitespace-nowrap ${
      active
        ? 'text-[#111111] underline underline-offset-4 decoration-1'
        : 'text-[#3A352F] hover:text-[#111111]'
    }`;

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    if (location.pathname.startsWith('/admin')) {
      navigate('/');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#EAE3D9] border-b border-[#C5BEB5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Far Left: Cute Kitchen SVG Icon Logo + Nav Links */}
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-2 group shrink-0"
            aria-label="The Kraving Korner Home"
          >
            <KitchenLogoIcon />
            <span className="font-pixel text-[10px] sm:text-xs tracking-tight text-[#111111] px-2.5 py-1 border border-[#111111] rounded-full bg-[#F8F8F6] group-hover:bg-[#111111] group-hover:text-[#F8F8F6] transition-colors whitespace-nowrap">
              The Kraving Korner
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-4 xl:gap-6" aria-label="Primary Navigation">
            <Link
              to="/#recipes"
              className={navLinkClass(location.pathname === '/' && !location.search)}
            >
              RECIPES
            </Link>
            <Link
              to="/categories"
              className={navLinkClass(location.pathname === '/categories')}
            >
              CUISINES
            </Link>
            <Link
              to="/?fiveIngredients=true#recipes"
              className={navLinkClass(isActiveQuery('fiveIngredients', 'true'))}
            >
              5-INGREDIENT
            </Link>
            <Link
              to="/?noOnionGarlic=true#recipes"
              className={navLinkClass(isActiveQuery('noOnionGarlic', 'true'))}
            >
              NO ONION/GARLIC
            </Link>
          </nav>
        </div>

        {/* Far Right: Google Sign-In or User Avatar Dropdown + Mobile Toggle */}
        <div className="flex items-center gap-2 shrink-0 relative z-10">
          {loading ? (
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] px-2.5 h-8 inline-flex items-center border border-[#C5BEB5] bg-[#F8F8F6] text-[#666666]">
              ...
            </span>
          ) : user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-2 pl-1 pr-2 py-1 border border-[#111111] bg-[#F8F8F6] hover:bg-white transition-colors"
              >
                <UserAvatar name={user.name} src={user.avatar} sizeClass="w-6 h-6" />
                <span className="hidden sm:inline font-mono text-[11px] text-[#111111] max-w-[120px] truncate">
                  {user.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#111111]" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 border border-[#111111] bg-[#F8F8F6] z-50"
                >
                  <div className="p-3 border-b border-[#111111]">
                    <p className="font-mono text-xs font-medium text-[#111111] truncate">
                      {user.name}
                    </p>
                    <p className="font-mono text-[10px] text-[#666666] truncate mt-0.5">
                      {user.email}
                    </p>
                    {user.isAdmin && (
                      <span className="mt-2 inline-block px-1.5 py-0.5 bg-[#111111] text-[#F8F8F6] font-mono text-[9px] uppercase tracking-[0.14em]">
                        Admin
                      </span>
                    )}
                  </div>

                  {user.isAdmin && (
                    <Link
                      to="/admin"
                      role="menuitem"
                      className="flex items-center gap-2 px-3 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#111111] hover:bg-[#EAE3D9] border-b border-[#C5BEB5]"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      ADMIN PANEL
                    </Link>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#111111] hover:bg-[#EAE3D9] text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : isDesktop ? (
            <div className="flex items-center shrink-0">
              <GoogleAuthButton size="medium" text="signin" compact />
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 border border-[#111111] bg-[#F8F8F6] text-[#111111]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#C5BEB5] bg-[#EAE3D9] px-4 py-4 flex flex-col gap-3">
          <Link to="/#recipes" onClick={() => setMobileOpen(false)} className={navLinkClass(false)}>
            RECIPES
          </Link>
          <Link to="/categories" onClick={() => setMobileOpen(false)} className={navLinkClass(false)}>
            CUISINES
          </Link>
          <Link
            to="/?fiveIngredients=true#recipes"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass(false)}
          >
            5-INGREDIENT
          </Link>
          <Link
            to="/?noOnionGarlic=true#recipes"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass(false)}
          >
            NO ONION/GARLIC
          </Link>
          {!user && !loading && !isDesktop && (
            <div className="pt-2 border-t border-[#C5BEB5]">
              <GoogleAuthButton size="medium" text="signin_with" />
            </div>
          )}
        </div>
      )}

      {/* Surface top-bar Google Sign-In / session errors visibly instead of failing silently */}
      {authError && !location.pathname.startsWith('/admin') && (
        <div
          role="alert"
          className="border-t border-[#111111] bg-[#FFFFFF] px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-4"
        >
          <p className="font-mono text-xs text-[#C86D51]">{authError}</p>
          <button
            type="button"
            onClick={() => setAuthError('')}
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#111111] underline underline-offset-4 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
    </header>
  );
}
