import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const SECTIONS = [
  {
    number: '01',
    heading: 'INFORMATION WE COLLECT',
    body: 'When you sign in with Google, we receive your name, email address, and profile picture URL to authenticate your account and display your identity on comments. We also store the recipe likes and comments you submit in our database. Dish and ingredient photos are uploaded by admins only.',
  },
  {
    number: '02',
    heading: 'COOKIES & LOCAL STORAGE',
    body: 'We use one essential httpOnly session cookie (kh_session) strictly to keep you signed in, and browser localStorage only to remember your Kitchen SFX (ON/OFF) toggle preference. No advertising or third-party tracking cookies are used.',
  },
  {
    number: '03',
    heading: 'HOW DATA IS USED & INFRASTRUCTURE',
    body: 'Your data is used strictly to run authentication, likes, comments, and recipe publishing—never sold or rented. The Kitchen Korner runs on Google OAuth (sign-in), MongoDB Atlas (database), Cloudinary (image hosting), and Vercel (web hosting).',
  },
];

export default function PrivacyPolicyPage() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Privacy Policy — The Kitchen Korner';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <article className="border border-[#111111] bg-[#F8F8F6]">
        {/* Header block */}
        <header className="p-6 sm:p-10 border-b border-[#111111]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-block px-2.5 py-0.5 border border-[#111111] bg-[#EAE3D9] font-mono text-[10px] uppercase tracking-[0.16em] text-[#111111]">
              LEGAL / PRIVACY
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#666666]">
              Last Updated: December 30, 2026
            </span>
          </div>

          <h1 className="mt-5 font-pixel text-2xl sm:text-4xl uppercase leading-tight text-[#111111]">
            PRIVACY POLICY
          </h1>

          <p className="mt-3 font-mono text-xs sm:text-sm text-[#666666] leading-relaxed">
            How The Kitchen Korner collects, uses, and stores your information—plainly stated, with
            no ad-tech or hidden tracking.
          </p>
        </header>

        {/* Policy sections */}
        <div className="divide-y divide-[#111111]">
          {SECTIONS.map((section) => (
            <section key={section.number} className="p-6 sm:p-10">
              <div className="flex items-baseline gap-3">
                <span className="font-pixel text-sm sm:text-base text-[#666666] shrink-0">
                  {section.number}.
                </span>
                <h2 className="font-pixel text-sm sm:text-base uppercase text-[#111111]">
                  {section.heading}
                </h2>
              </div>
              <p className="mt-3 font-mono text-xs sm:text-sm text-[#111111]/90 leading-relaxed break-words">
                {section.body}
              </p>
            </section>
          ))}

          <section className="p-6 sm:p-10">
            <div className="flex items-baseline gap-3">
              <span className="font-pixel text-sm sm:text-base text-[#666666] shrink-0">04.</span>
              <h2 className="font-pixel text-sm sm:text-base uppercase text-[#111111]">
                DATA REMOVAL &amp; CONTACT
              </h2>
            </div>
            <p className="mt-3 font-mono text-xs sm:text-sm text-[#111111]/90 leading-relaxed break-words">
              You can delete your own comments directly on any recipe page, or request removal of
              your comments or account data at any time by emailing{' '}
              <a
                href="mailto:iamsahilt20@gmail.com"
                className="underline underline-offset-4 decoration-1 hover:text-[#666666] break-all"
              >
                iamsahilt20@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        {/* Footer action */}
        <div className="p-6 sm:p-10 border-t border-[#111111] bg-[#EFECE6]/50">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#111111] bg-[#111111] text-[#F8F8F6] hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors font-mono text-xs uppercase tracking-[0.12em]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Recipes
          </Link>
        </div>
      </article>
    </main>
  );
}
