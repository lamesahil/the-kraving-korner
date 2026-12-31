import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Heart, Printer, Trash2, Utensils } from 'lucide-react';
import {
  deleteComment,
  fetchRecipeById,
  fetchRecipeComments,
  postRecipeComment,
  toggleRecipeLike,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { scaleQuantity } from '../utils/scaleQuantity';
import { applyRecipeSeo } from '../utils/seo';
import GoogleAuthButton from '../components/GoogleAuthButton';
import UserAvatar from '../components/UserAvatar';
import ConfirmModal from '../components/ConfirmModal';
import EditorialToast from '../components/EditorialToast';

const SCALE_OPTIONS = [1, 2, 4];

function formatCommentDate(value) {
  try {
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch (_err) {
    return '';
  }
}

export default function RecipeDetailPage() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Likes state
  const [likeCount, setLikeCount] = useState(0);
  const [likedByMe, setLikedByMe] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [likeError, setLikeError] = useState('');
  const [showLikeSignInPrompt, setShowLikeSignInPrompt] = useState(false);

  // Interactive kitchen tools state (local UI only)
  const [scaleFactor, setScaleFactor] = useState(1);
  const [checkedSteps, setCheckedSteps] = useState(() => new Set());

  // Comments state
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [deletingComment, setDeletingComment] = useState(false);
  const [deleteCommentError, setDeleteCommentError] = useState('');
  const [toast, setToast] = useState(null);

  // Fetch recipe (re-runs when user changes so likedByMe updates cleanly)
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchRecipeById(id)
      .then((res) => {
        if (active) {
          setRecipe(res.recipe);
          setLikeCount(Number(res.recipe?.likeCount || 0));
          setLikedByMe(Boolean(res.recipe?.likedByMe));
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Recipe not found.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, user?._id]);

  // Reset scroll, scale, and step checkboxes when navigating to a different recipe
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setScaleFactor(1);
    setCheckedSteps(new Set());
  }, [id]);

  // Dynamic SEO metadata + schema.org Recipe JSON-LD
  useEffect(() => {
    if (!recipe) return undefined;
    return applyRecipeSeo(recipe);
  }, [recipe]);

  const toggleStepChecked = (stepIdx) => {
    setCheckedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepIdx)) {
        next.delete(stepIdx);
      } else {
        next.add(stepIdx);
      }
      return next;
    });
  };

  // Load comments once recipe _id is available (or when auth state changes for canDelete)
  useEffect(() => {
    if (!recipe?._id) return;
    let active = true;
    setCommentsLoading(true);
    fetchRecipeComments(recipe._id)
      .then((res) => {
        if (active) {
          setComments(res.comments || []);
          setCommentsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setCommentsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [recipe?._id, user?._id, user?.isAdmin]);

  const stepStages = useMemo(
    () => (Array.isArray(recipe?.stepStages) ? recipe.stepStages.filter((s) => s && s.title && Array.isArray(s.steps) && s.steps.length > 0) : []),
    [recipe]
  );
  const hasStagedInstructions = stepStages.length > 0;
  const { leftSteps, rightSteps, splitIndex } = useMemo(() => {
    const steps = Array.isArray(recipe?.instructions) ? recipe.instructions : [];
    const mid = Math.ceil(steps.length / 2);
    return {
      leftSteps: steps.slice(0, mid),
      rightSteps: steps.slice(mid),
      splitIndex: mid,
    };
  }, [recipe]);

  const handleToggleLike = async () => {
    setLikeError('');
    if (!user) {
      setShowLikeSignInPrompt(true);
      return;
    }
    if (!recipe?._id || likeBusy) return;

    setLikeBusy(true);
    try {
      const res = await toggleRecipeLike(recipe._id);
      setLikedByMe(Boolean(res.liked));
      setLikeCount(Number(res.likeCount || 0));
      setShowLikeSignInPrompt(false);
    } catch (err) {
      if (err.status === 401) {
        await refreshUser();
        setShowLikeSignInPrompt(true);
      } else {
        setLikeError(err.message || 'Could not update like.');
      }
    } finally {
      setLikeBusy(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    setCommentError('');
    const trimmed = commentText.trim();
    if (!trimmed) {
      setCommentError('Please write a comment before posting.');
      return;
    }
    if (trimmed.length > 500) {
      setCommentError('Comment cannot exceed 500 characters.');
      return;
    }
    if (!recipe?._id) return;

    setCommentSubmitting(true);
    try {
      const res = await postRecipeComment(recipe._id, trimmed);
      setComments((prev) => [res.comment, ...prev]);
      setCommentText('');
    } catch (err) {
      if (err.status === 401) {
        await refreshUser();
      }
      setCommentError(err.message || 'Could not post comment.');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const openDeleteCommentModal = (comment) => {
    setDeleteCommentError('');
    setCommentToDelete(comment);
  };

  const closeDeleteCommentModal = useCallback(() => {
    if (deletingComment) return;
    setCommentToDelete(null);
    setDeleteCommentError('');
  }, [deletingComment]);

  const confirmDeleteComment = async () => {
    if (!commentToDelete || deletingComment) return;
    const target = commentToDelete;
    setDeletingComment(true);
    setDeleteCommentError('');
    setCommentError('');
    try {
      await deleteComment(target._id);
      setComments((prev) => prev.filter((c) => c._id !== target._id));
      setCommentToDelete(null);
      setToast({
        title: 'COMMENT DELETED',
        message: `Removed note by ${target.author?.name || 'Reader'}.`,
      });
    } catch (err) {
      if (err.status === 401) {
        await refreshUser();
      }
      setDeleteCommentError(err.message || 'Could not delete comment.');
    } finally {
      setDeletingComment(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="border border-[#111111] p-12 text-center">
          <p className="font-pixel text-sm uppercase">LOADING RECIPE SHEET...</p>
        </div>
      </main>
    );
  }

  if (error || !recipe) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="border border-[#111111] p-12 text-center bg-[#F8F8F6]">
          <p className="font-pixel text-lg uppercase">RECIPE NOT FOUND</p>
          <p className="mt-2 text-sm text-[#666666]">{error}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 border border-[#111111] bg-[#111111] text-[#F8F8F6] text-xs uppercase tracking-[0.12em]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to The Kraving Korner
          </Link>
        </div>
      </main>
    );
  }

  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];

  return (
    <main className="print-recipe-sheet max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      {/* Print-only brand header */}
      <div className="hidden print:flex items-center justify-between border-b border-black pb-2 mb-3">
        <span className="font-pixel text-sm uppercase tracking-tight">The Kraving Korner</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
          Home Cooking, Simplified
        </span>
      </div>

      {/* Top Breadcrumb Strip */}
      <div className="no-print pb-5 border-b border-[#111111] flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/#recipes"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#111111] hover:text-[#666666]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Recipes
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/?cuisine=${encodeURIComponent(recipe.cuisine)}#recipes`}
            className="text-[11px] uppercase tracking-[0.14em] px-2.5 py-0.5 border border-[#111111] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
          >
            {recipe.cuisine}
          </Link>
          {recipe.isFiveIngredients && (
            <Link
              to="/?fiveIngredients=true#recipes"
              className="text-[11px] uppercase tracking-[0.14em] px-2.5 py-0.5 border border-[#111111] bg-[#111111] text-[#F8F8F6]"
            >
              5 Ingredients
            </Link>
          )}
          {recipe.withoutOnionGarlic && (
            <Link
              to="/?noOnionGarlic=true#recipes"
              className="text-[11px] uppercase tracking-[0.14em] px-2.5 py-0.5 border border-[#111111]"
            >
              No Onion/Garlic
            </Link>
          )}
        </div>
      </div>

      {/* TOP SECTION: 2-Column Split (Left: Title/Story/Meta/Like/Print | Right: Visual Ingredients Grid + Scaler) */}
      <section className="print-two-col grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left Column */}
        <div className="lg:col-span-5 py-8 sm:py-10 lg:pr-10 lg:border-r border-[#111111] flex flex-col justify-between gap-8">
          <div>
            <h1 className="font-pixel text-3xl sm:text-4xl lg:text-[44px] leading-[1.08] text-[#111111] uppercase break-words">
              {recipe.title}
            </h1>

            <p className="mt-4 sm:mt-5 text-base text-[#666666] leading-relaxed">{recipe.description}</p>

            {/* Hairline-Bordered Like & Print Actions */}
            <div className="no-print mt-6 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleLike}
                  disabled={likeBusy}
                  aria-pressed={likedByMe}
                  className={`inline-flex items-center gap-2.5 px-4 py-2 border border-[#111111] font-mono text-xs uppercase tracking-[0.12em] transition-colors disabled:opacity-60 ${
                    likedByMe
                      ? 'bg-[#111111] text-[#F8F8F6]'
                      : 'bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${likedByMe ? 'fill-[#C86D51] text-[#C86D51]' : ''}`}
                    strokeWidth={1.75}
                  />
                  <span>{likedByMe ? 'LIKED' : 'LIKE'}</span>
                  <span className="pl-2 border-l border-current/40 tabular-nums">{likeCount}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-[#111111] bg-[#F8F8F6] text-[#111111] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors font-mono text-xs uppercase tracking-[0.12em]"
                >
                  <Printer className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Print Recipe</span>
                </button>
              </div>

              {likeError && (
                <p className="font-mono text-xs text-[#C86D51]">{likeError}</p>
              )}

              {showLikeSignInPrompt && !user && (
                <div className="border border-[#111111] bg-white p-4 space-y-2.5">
                  <p className="font-mono text-xs text-[#111111]">
                    Sign in with Google to like this recipe.
                  </p>
                  <GoogleAuthButton
                    size="medium"
                    text="signin_with"
                    onSuccessCallback={() => setShowLikeSignInPrompt(false)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Metadata Tags */}
          <div className="pt-6 border-t border-[#111111]/30 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                Cuisine
              </span>
              <span className="mt-1 block text-sm font-medium text-[#111111]">{recipe.cuisine}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                Prep Time
              </span>
              <span className="mt-1 block text-sm font-medium text-[#111111]">
                {recipe.prepTime || '—'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                Yield{scaleFactor !== 1 ? ` (${scaleFactor}x)` : ''}
              </span>
              <span className="mt-1 block text-sm font-medium text-[#111111]">
                {scaleQuantity(recipe.servings || '2 servings', scaleFactor)}
              </span>
            </div>

            {recipe.withoutOnionGarlic && (
              <div className="col-span-2 sm:col-span-3 pt-2">
                <span className="inline-block text-[11px] uppercase tracking-[0.14em] px-2.5 py-1 border border-[#111111] bg-[#F8F8F6] text-[#111111]">
                  ✓ No Onion / Garlic
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Ingredients Visual Grid + 1x/2x/4x Serving Scaler */}
        <div className="lg:col-span-7 py-8 sm:py-10 lg:pl-10 border-t lg:border-t-0 border-[#111111]">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-baseline gap-3">
              <h2 className="font-pixel text-lg sm:text-xl uppercase text-[#111111]">
                Ingredients:
              </h2>
              <span className="text-xs uppercase tracking-[0.14em] text-[#666666]">
                {ingredients.length} {ingredients.length === 1 ? 'Item' : 'Items'}
                {scaleFactor !== 1 ? ` (${scaleFactor}x)` : ''}
              </span>
            </div>

            {/* 1x / 2x / 4x Serving Scaler */}
            <div
              className="no-print inline-flex items-center border border-[#111111]"
              role="group"
              aria-label="Scale recipe servings"
            >
              {SCALE_OPTIONS.map((factor, idx) => (
                <button
                  key={factor}
                  type="button"
                  onClick={() => setScaleFactor(factor)}
                  aria-pressed={scaleFactor === factor}
                  className={`px-3 py-1 font-mono text-xs uppercase tracking-[0.1em] transition-colors ${
                    idx > 0 ? 'border-l border-[#111111]' : ''
                  } ${
                    scaleFactor === factor
                      ? 'bg-[#111111] text-[#F8F8F6]'
                      : 'bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9]'
                  }`}
                >
                  {factor}x
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const photoIngredients = ingredients.filter(
              (item) => item && typeof item.image === 'string' && item.image.trim()
            );
            const textOnlyIngredients = ingredients.filter(
              (item) => !(item && typeof item.image === 'string' && item.image.trim())
            );

            return (
              <div className="space-y-6">
                {photoIngredients.length > 0 && (
                  <div className="print-ingredient-grid grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-5 gap-y-7">
                    {photoIngredients.map((item, idx) => (
                      <div key={`${item.name}-img-${idx}`} className="flex flex-col items-center text-center">
                        <div className="print-ingredient-img w-full aspect-square max-w-[132px] border border-[#111111] bg-[#FFFFFF] overflow-hidden flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="mt-2.5 text-xs sm:text-sm font-medium text-[#111111] leading-snug">
                          <span className="font-semibold">
                            {scaleQuantity(item.quantity, scaleFactor)}
                          </span>{' '}
                          {item.name}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {textOnlyIngredients.length > 0 && (
                  <div className="print-ingredient-table border border-[#111111] bg-white">
                    <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] border-b border-[#111111] bg-[#EFECE6] font-mono text-[10px] uppercase tracking-[0.14em] text-[#111111]">
                      <div className="px-3.5 py-2 border-r border-[#111111]">Ingredient</div>
                      <div className="px-3.5 py-2">Quantity</div>
                    </div>
                    <div className="divide-y divide-[#111111]/30">
                      {textOnlyIngredients.map((item, idx) => {
                        const groupLabel = typeof item.group === 'string' ? item.group.trim() : '';
                        const prevGroupLabel =
                          idx > 0 && typeof textOnlyIngredients[idx - 1]?.group === 'string'
                            ? textOnlyIngredients[idx - 1].group.trim()
                            : '';
                        const showGroupHeader = Boolean(groupLabel) && groupLabel !== prevGroupLabel;

                        return (
                          <div key={`${item.name}-txt-${idx}`} className="print-ingredient-row">
                            {showGroupHeader && (
                              <div className="px-3.5 py-2 bg-[#F8F8F6] border-b border-[#111111]/30 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] italic text-[#666666]">
                                {groupLabel}
                              </div>
                            )}
                            <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-baseline text-sm">
                              <div className="px-3.5 py-2.5 border-r border-[#111111]/30 text-[#111111] break-words">
                                {item.name}
                              </div>
                              <div className="px-3.5 py-2.5 font-mono text-xs sm:text-sm font-medium text-[#111111] tabular-nums break-words">
                                {scaleQuantity(item.quantity, scaleFactor)}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </section>

      {/* BOTTOM SECTION: 2-Column Split (Left: Large Square Dish Photo | Right: 2-Col Numbered Instructions with Checkboxes) */}
      <section className="print-two-col grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left Column: High-Res Square Photo of Finished Plated Dish */}
        <div className="lg:col-span-5 py-8 sm:py-10 lg:pr-10 lg:border-r border-[#111111]">
          <div className="print-main-photo border border-[#111111] bg-[#EFECE6] aspect-square w-full overflow-hidden flex items-center justify-center">
            {recipe.mainImage ? (
              <img
                src={recipe.mainImage}
                alt={`${recipe.title} plated dish`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 p-6 text-[#666666]">
                <Utensils className="w-7 h-7 stroke-[1.5]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
                  Draft — Photo Pending
                </span>
              </div>
            )}
          </div>
          <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-[#666666]">
            FIG. 01 — {recipe.title}
          </p>
        </div>

        {/* Right Column: Instructions 2-Column Numbered Grid */}
        <div className="lg:col-span-7 py-8 sm:py-10 lg:pl-10 border-t lg:border-t-0 border-[#111111]">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-8">
            <h2 className="font-pixel text-lg sm:text-xl uppercase text-[#111111]">
              Instructions:
            </h2>
            {checkedSteps.size > 0 && (
              <button
                type="button"
                onClick={() => setCheckedSteps(new Set())}
                className="no-print font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666] underline underline-offset-4 hover:text-[#111111]"
              >
                Clear Checked ({checkedSteps.size})
              </button>
            )}
          </div>

          {hasStagedInstructions ? (
            <div className="space-y-8">
              {stepStages.map((stage, stageIdx) => {
                const steps = stage.steps;
                const stageNum = String(stageIdx + 1).padStart(2, '0');
                return (
                  <div
                    key={`${stage.title}-${stageIdx}`}
                    className={stageIdx > 0 ? 'pt-6 border-t border-[#111111]' : ''}
                  >
                    <h3 className="print-stage-header font-pixel text-xs sm:text-sm uppercase tracking-[0.06em] text-[#111111] pb-2 mb-5 border-b border-[#111111]/40">
                      STAGE {stageNum} — {stage.title}
                    </h3>

                    <div className="print-steps-grid grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
                      {steps.map((stepText, stepIdx) => {
                        const stepKey = `${stageIdx}-${stepIdx}`;
                        const checked = checkedSteps.has(stepKey);
                        return (
                          <div
                            key={stepKey}
                            onClick={() => toggleStepChecked(stepKey)}
                            role="checkbox"
                            aria-checked={checked}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === ' ' || e.key === 'Enter') {
                                e.preventDefault();
                                toggleStepChecked(stepKey);
                              }
                            }}
                            className="print-step-item flex items-start gap-3 cursor-pointer group select-none"
                          >
                            <span
                              className={`mt-1 w-4 h-4 border border-[#111111] shrink-0 inline-flex items-center justify-center transition-colors ${
                                checked ? 'bg-[#111111] text-[#F8F8F6]' : 'bg-white group-hover:bg-[#EAE3D9]'
                              }`}
                              aria-hidden="true"
                            >
                              {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                            </span>
                            <span className="font-pixel text-xl sm:text-2xl leading-none text-[#111111] shrink-0 min-w-[2rem]">
                              {stepIdx + 1}.
                            </span>
                            <p
                              className={`text-sm sm:text-[15px] leading-relaxed pt-0.5 transition-colors ${
                                checked ? 'line-through text-[#666666]' : 'text-[#111111]'
                              }`}
                            >
                              {stepText}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
          <div className="print-steps-grid grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
            {/* Left Sub-Column: Steps 1..N/2 */}
            <div className="space-y-6">
              {leftSteps.map((stepText, idx) => {
                const checked = checkedSteps.has(idx);
                return (
                  <div
                    key={idx}
                    onClick={() => toggleStepChecked(idx)}
                    role="checkbox"
                    aria-checked={checked}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        toggleStepChecked(idx);
                      }
                    }}
                    className="print-step-item flex items-start gap-3 cursor-pointer group select-none"
                  >
                    <span
                      className={`mt-1 w-4 h-4 border border-[#111111] shrink-0 inline-flex items-center justify-center transition-colors ${
                        checked ? 'bg-[#111111] text-[#F8F8F6]' : 'bg-white group-hover:bg-[#EAE3D9]'
                      }`}
                      aria-hidden="true"
                    >
                      {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <span className="font-pixel text-xl sm:text-2xl leading-none text-[#111111] shrink-0 min-w-[2rem]">
                      {idx + 1}.
                    </span>
                    <p
                      className={`text-sm sm:text-[15px] leading-relaxed pt-0.5 transition-colors ${
                        checked ? 'line-through text-[#666666]' : 'text-[#111111]'
                      }`}
                    >
                      {stepText}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Right Sub-Column: Steps N/2+1..N */}
            <div className="space-y-6">
              {rightSteps.map((stepText, idx) => {
                const stepNum = splitIndex + idx;
                const checked = checkedSteps.has(stepNum);
                return (
                  <div
                    key={stepNum}
                    onClick={() => toggleStepChecked(stepNum)}
                    role="checkbox"
                    aria-checked={checked}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        toggleStepChecked(stepNum);
                      }
                    }}
                    className="print-step-item flex items-start gap-3 cursor-pointer group select-none"
                  >
                    <span
                      className={`mt-1 w-4 h-4 border border-[#111111] shrink-0 inline-flex items-center justify-center transition-colors ${
                        checked ? 'bg-[#111111] text-[#F8F8F6]' : 'bg-white group-hover:bg-[#EAE3D9]'
                      }`}
                      aria-hidden="true"
                    >
                      {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <span className="font-pixel text-xl sm:text-2xl leading-none text-[#111111] shrink-0 min-w-[2rem]">
                      {stepNum + 1}.
                    </span>
                    <p
                      className={`text-sm sm:text-[15px] leading-relaxed pt-0.5 transition-colors ${
                        checked ? 'line-through text-[#666666]' : 'text-[#111111]'
                      }`}
                    >
                      {stepText}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
          )}
        </div>
      </section>

      {/* MINIMALIST COMMENTS SECTION */}
      <section id="comments" className="pt-10 max-w-4xl">
        <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#111111]">
          <h2 className="font-pixel text-lg sm:text-xl uppercase text-[#111111]">
            Kitchen Notes / Comments
          </h2>
          <span className="font-mono text-xs uppercase tracking-[0.12em] text-[#666666]">
            {comments.length} {comments.length === 1 ? 'Note' : 'Notes'}
          </span>
        </div>

        {/* Add Comment Form or Sign-In Prompt */}
        <div className="py-6 border-b border-[#111111]/30">
          {user ? (
            <form onSubmit={handlePostComment} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <UserAvatar name={user.name} src={user.avatar} sizeClass="w-7 h-7" />
                <span className="font-mono text-xs text-[#111111]">
                  Commenting as <span className="font-medium">{user.name}</span>
                </span>
              </div>

              <textarea
                rows={3}
                maxLength={500}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share a tip, substitution, or how this dish turned out..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#111111] bg-white text-[#111111] placeholder:text-[#666666]/70 focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#666666] tabular-nums">
                  {commentText.length} / 500
                </span>
                <button
                  type="submit"
                  disabled={commentSubmitting || !commentText.trim()}
                  className="px-5 py-2 border border-[#111111] bg-[#111111] text-[#F8F8F6] font-mono text-xs uppercase tracking-[0.12em] hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors disabled:opacity-50"
                >
                  {commentSubmitting ? 'POSTING...' : 'POST COMMENT'}
                </button>
              </div>
            </form>
          ) : (
            <div className="border border-[#111111] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-pixel text-xs uppercase text-[#111111]">JOIN THE TABLE</p>
                <p className="mt-1 font-mono text-xs text-[#666666]">
                  Sign in with Google to leave a note or tip on this recipe.
                </p>
              </div>
              <GoogleAuthButton size="medium" text="signin_with" />
            </div>
          )}

          {commentError && (
            <p className="mt-3 font-mono text-xs text-[#C86D51]">{commentError}</p>
          )}
        </div>

        {/* Comments List (Rendered strictly as plain text) */}
        <div className="pt-6 space-y-4">
          {commentsLoading ? (
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#666666]">
              Loading comments...
            </p>
          ) : comments.length === 0 ? (
            <p className="font-mono text-xs text-[#666666] py-4">
              No comments yet. Be the first to leave a kitchen note.
            </p>
          ) : (
            comments.map((comment) => (
              <article
                key={comment._id}
                className="border border-[#111111] bg-[#F8F8F6] p-4 flex items-start gap-3.5"
              >
                <UserAvatar
                  name={comment.author?.name}
                  src={comment.author?.avatar}
                  sizeClass="w-8 h-8"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-xs font-medium text-[#111111]">
                        {comment.author?.name || 'Reader'}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#666666]">
                        {formatCommentDate(comment.createdAt)}
                      </span>
                    </div>

                    {comment.canDelete && (
                      <button
                        type="button"
                        onClick={() => openDeleteCommentModal(comment)}
                        className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666] hover:text-[#8B2E2E] underline underline-offset-4"
                      >
                        <Trash2 className="w-3 h-3" />
                        DELETE
                      </button>
                    )}
                  </div>

                  {/* Plain text rendering only — no HTML injection */}
                  <p className="mt-2 text-sm text-[#111111] leading-relaxed whitespace-pre-wrap break-words">
                    {comment.text}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={Boolean(commentToDelete)}
        tag="CONFIRM ACTION"
        title="DELETE COMMENT?"
        description="This will permanently remove this kitchen note from the recipe."
        previewTitle={commentToDelete?.author?.name || 'Reader'}
        previewText={commentToDelete?.text}
        note="This action cannot be undone."
        confirmLabel="YES, DELETE"
        confirmingLabel="DELETING..."
        cancelLabel="CANCEL"
        loading={deletingComment}
        error={deleteCommentError}
        onConfirm={confirmDeleteComment}
        onCancel={closeDeleteCommentModal}
      />

      <EditorialToast toast={toast} onDismiss={() => setToast(null)} />
    </main>
  );
}
