import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="border border-[#111111] bg-[#F8F8F6] p-8 sm:p-12 text-center">
        <span className="inline-block px-2.5 py-0.5 border border-[#111111] bg-[#EAE3D9] font-mono text-[10px] uppercase tracking-[0.16em] text-[#111111]">
          ERROR 404
        </span>

        <h1 className="mt-5 font-pixel text-3xl sm:text-4xl uppercase leading-tight text-[#111111]">
          <span className="text-[#C86D51]">PLATE </span>
          <span>NOT </span>
          <span className="text-[#5B7C99]">FOUND</span>
        </h1>

        <p className="mt-4 font-mono text-xs sm:text-sm text-[#666666] max-w-md mx-auto leading-relaxed">
          That page isn&apos;t on the menu. It may have been moved, deleted, or never simmered in
          The Kraving Korner.
        </p>

        <div className="mt-8 pt-6 border-t border-[#111111] flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#111111] bg-[#111111] text-[#F8F8F6] hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors font-mono text-xs uppercase tracking-[0.12em]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Recipes
          </Link>
          <Link
            to="/categories"
            className="inline-flex items-center px-5 py-2.5 border border-[#111111] bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9] transition-colors font-mono text-xs uppercase tracking-[0.12em]"
          >
            Browse Cuisines
          </Link>
        </div>
      </div>
    </main>
  );
}
