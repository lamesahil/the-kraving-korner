import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  LogOut,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  checkUploadStatus,
  createRecipe,
  deleteRecipe,
  fetchRecipes,
  updateRecipe,
  uploadImage,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import GoogleAuthButton from '../components/GoogleAuthButton';
import ConfirmModal from '../components/ConfirmModal';
import EditorialToast from '../components/EditorialToast';

const CUISINES = ['American', 'Mexican', 'French', 'Indian', 'Italian', 'Korean', 'Chinese', 'Other'];
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB cap (matches server Multer & Vercel Hobby limit)

const EMPTY_FORM = {
  title: '',
  description: '',
  cuisine: 'American',
  status: 'published',
  prepTime: '20 mins',
  servings: '2 servings',
  servingLabel: '',
  withoutOnionGarlic: false,
  featured: false,
  mainImage: '',
  mainImagePublicId: '',
  ingredients: [
    { name: '', quantity: '', group: '', image: '', imagePublicId: '' },
    { name: '', quantity: '', group: '', image: '', imagePublicId: '' },
  ],
  instructions: ['', ''],
  stepStages: [{ title: '', steps: [''] }],
};

export default function AdminPage() {
  const { user, loading: authLoading, authError, signOut, refreshUser } = useAuth();

  // Dashboard state
  const [recipes, setRecipes] = useState([]);
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [cloudinaryReady, setCloudinaryReady] = useState(null);

  // Editor state
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [instructionMode, setInstructionMode] = useState('simple');
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState({ main: null, ingredients: null });
  const [submitFeedback, setSubmitFeedback] = useState({ type: '', text: '' });
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });

  // Custom delete confirmation modal & auto-dismissing toast
  const [recipeToDelete, setRecipeToDelete] = useState(null);
  const [deletingRecipe, setDeletingRecipe] = useState(false);
  const [deleteModalError, setDeleteModalError] = useState('');
  const [toast, setToast] = useState(null);

  // Warn before accidental refresh when uploaded images / edits haven't been saved yet
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const loadDashboardData = useCallback(async () => {
    setLoadingRecipes(true);
    try {
      const [recipesRes, uploadRes] = await Promise.all([
        fetchRecipes({ includeDrafts: true, limit: 50 }),
        checkUploadStatus().catch((err) => {
          if (err.status === 401 || err.status === 403) {
            refreshUser();
          }
          return { configured: false };
        }),
      ]);
      setRecipes(recipesRes.items || []);
      setCloudinaryReady(Boolean(uploadRes?.configured));
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.message || 'Failed to load recipes.' });
    } finally {
      setLoadingRecipes(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    if (user && user.isAdmin && !authLoading) {
      loadDashboardData();
    }
  }, [user, authLoading, loadDashboardData]);

  const handleLogout = async () => {
    await signOut();
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const startNewRecipe = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setInstructionMode('simple');
    setHasUnsavedChanges(false);
    setUploadFeedback({ main: null, ingredients: null });
    setSubmitFeedback({ type: '', text: '' });
    setStatusBanner({ type: '', text: '' });
  };

  const startEditRecipe = (recipe) => {
    const existingStages =
      Array.isArray(recipe.stepStages) && recipe.stepStages.length > 0
        ? recipe.stepStages.map((s) => ({
            title: s.title || '',
            steps: Array.isArray(s.steps) && s.steps.length > 0 ? [...s.steps] : [''],
          }))
        : null;
    setEditingId(recipe._id);
    setInstructionMode(existingStages ? 'staged' : 'simple');
    setHasUnsavedChanges(false);
    setUploadFeedback({ main: null, ingredients: null });
    setSubmitFeedback({ type: '', text: '' });
    setForm({
      title: recipe.title || '',
      description: recipe.description || '',
      cuisine: recipe.cuisine || 'American',
      status: recipe.status === 'draft' ? 'draft' : 'published',
      prepTime: recipe.prepTime || '',
      servings: recipe.servings || '2 servings',
      servingLabel: recipe.servingLabel || '',
      withoutOnionGarlic: Boolean(recipe.withoutOnionGarlic),
      featured: Boolean(recipe.featured),
      mainImage: recipe.mainImage || '',
      mainImagePublicId: recipe.mainImagePublicId || '',
      ingredients:
        Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0
          ? recipe.ingredients.map((i) => ({
              name: i.name || '',
              quantity: i.quantity || '',
              group: i.group || '',
              image: i.image || '',
              imagePublicId: i.imagePublicId || '',
            }))
          : [{ name: '', quantity: '', group: '', image: '', imagePublicId: '' }],
      instructions:
        Array.isArray(recipe.instructions) && recipe.instructions.length > 0
          ? [...recipe.instructions]
          : [''],
      stepStages: existingStages || [{ title: '', steps: [''] }],
    });
    setStatusBanner({ type: '', text: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthFailure = async (err) => {
    if (err.status === 401 || err.status === 403) {
      await refreshUser();
    }
  };

  const openDeleteModal = (recipe) => {
    setDeleteModalError('');
    setRecipeToDelete(recipe);
  };

  const closeDeleteModal = useCallback(() => {
    if (deletingRecipe) return;
    setRecipeToDelete(null);
    setDeleteModalError('');
  }, [deletingRecipe]);

  const confirmDeleteRecipe = async () => {
    if (!recipeToDelete || deletingRecipe) return;
    const target = recipeToDelete;
    setDeletingRecipe(true);
    setDeleteModalError('');
    try {
      await deleteRecipe(target._id);
      if (editingId === target._id) {
        startNewRecipe();
      }
      setRecipeToDelete(null);
      setToast({ title: 'RECIPE DELETED', message: target.title });
      setStatusBanner({ type: 'success', text: `Deleted "${target.title}".` });
      await loadDashboardData();
    } catch (err) {
      await handleAuthFailure(err);
      setDeleteModalError(err.message || 'Failed to delete recipe.');
    } finally {
      setDeletingRecipe(false);
    }
  };

  const handleMainImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      const errMsg = `Image is ${sizeMB} MB — maximum allowed size is 4 MB. Please resize or compress it and try again.`;
      setUploadFeedback((prev) => ({ ...prev, main: { type: 'error', text: errMsg } }));
      setStatusBanner({ type: 'error', text: errMsg });
      return;
    }
    setUploadingTarget('main');
    setUploadFeedback((prev) => ({ ...prev, main: null }));
    setStatusBanner({ type: '', text: '' });
    try {
      const res = await uploadImage(file, 'dishes');
      if (!res || !res.url) {
        throw new Error('Upload succeeded but no image URL was returned.');
      }
      setForm((prev) => ({
        ...prev,
        mainImage: res.url,
        mainImagePublicId: res.publicId || '',
      }));

      // When editing an existing recipe, persist mainImage + publicId immediately so orphan cleanup runs & refresh never drops it
      if (editingId) {
        await updateRecipe(editingId, {
          mainImage: res.url,
          mainImagePublicId: res.publicId || '',
        });
        await loadDashboardData();
        const savedMsg = 'Main dish image uploaded to Cloudinary and saved to this recipe.';
        setUploadFeedback((prev) => ({ ...prev, main: { type: 'success', text: savedMsg } }));
        setStatusBanner({ type: 'success', text: savedMsg });
      } else {
        setHasUnsavedChanges(true);
        const warnMsg =
          'Uploaded to Cloudinary (NOT saved yet) — click PUBLISH RECIPE below to save this dish.';
        setUploadFeedback((prev) => ({ ...prev, main: { type: 'warn', text: warnMsg } }));
        setStatusBanner({ type: 'warn', text: warnMsg });
      }
    } catch (err) {
      await handleAuthFailure(err);
      const errMsg = err.message || 'Image upload failed.';
      setUploadFeedback((prev) => ({ ...prev, main: { type: 'error', text: errMsg } }));
      setStatusBanner({ type: 'error', text: errMsg });
    } finally {
      setUploadingTarget('');
    }
  };

  const handleIngredientImageUpload = async (idx, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      const errMsg = `Ingredient #${idx + 1} image is ${sizeMB} MB — maximum allowed size is 4 MB. Please resize or compress it and try again.`;
      setUploadFeedback((prev) => ({ ...prev, ingredients: { type: 'error', text: errMsg } }));
      setStatusBanner({ type: 'error', text: errMsg });
      return;
    }
    setUploadingTarget(`ing-${idx}`);
    setUploadFeedback((prev) => ({ ...prev, ingredients: null }));
    setStatusBanner({ type: '', text: '' });
    try {
      const res = await uploadImage(file, 'ingredients');
      if (!res || !res.url) {
        throw new Error('Upload succeeded but no image URL was returned.');
      }
      setForm((prev) => {
        const nextIngs = [...prev.ingredients];
        nextIngs[idx] = {
          ...nextIngs[idx],
          image: res.url,
          imagePublicId: res.publicId || '',
        };
        return { ...prev, ingredients: nextIngs };
      });
      setHasUnsavedChanges(true);
      const warnMsg = editingId
        ? `Uploaded ingredient #${idx + 1} photo (NOT saved yet) — click UPDATE RECIPE below to save.`
        : `Uploaded ingredient #${idx + 1} photo (NOT saved yet) — click PUBLISH RECIPE below to save.`;
      setUploadFeedback((prev) => ({ ...prev, ingredients: { type: 'warn', text: warnMsg } }));
      setStatusBanner({ type: 'warn', text: warnMsg });
    } catch (err) {
      await handleAuthFailure(err);
      const errMsg = err.message || 'Ingredient image upload failed.';
      setUploadFeedback((prev) => ({ ...prev, ingredients: { type: 'error', text: errMsg } }));
      setStatusBanner({ type: 'error', text: errMsg });
    } finally {
      setUploadingTarget('');
    }
  };

  const updateIngredient = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.ingredients];
      // Clear stored Cloudinary public_id if admin manually edits/clears the image URL
      if (field === 'image') {
        next[idx] = { ...next[idx], image: value, imagePublicId: '' };
      } else {
        next[idx] = { ...next[idx], [field]: value };
      }
      return { ...prev, ingredients: next };
    });
  };

  const addIngredient = () => {
    setForm((prev) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        { name: '', quantity: '', group: '', image: '', imagePublicId: '' },
      ],
    }));
  };

  const removeIngredient = (idx) => {
    setForm((prev) => ({
      ...prev,
      ingredients:
        prev.ingredients.length > 1
          ? prev.ingredients.filter((_, i) => i !== idx)
          : [{ name: '', quantity: '', group: '', image: '', imagePublicId: '' }],
    }));
  };

  const updateInstruction = (idx, value) => {
    setForm((prev) => {
      const next = [...prev.instructions];
      next[idx] = value;
      return { ...prev, instructions: next };
    });
  };

  const addInstruction = () => {
    setForm((prev) => ({ ...prev, instructions: [...prev.instructions, ''] }));
  };

  const removeInstruction = (idx) => {
    setForm((prev) => ({
      ...prev,
      instructions:
        prev.instructions.length > 1
          ? prev.instructions.filter((_, i) => i !== idx)
          : [''],
    }));
  };

  const moveInstruction = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= form.instructions.length) return;
    setForm((prev) => {
      const next = [...prev.instructions];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return { ...prev, instructions: next };
    });
  };

  const switchInstructionMode = (nextMode) => {
    if (nextMode === instructionMode) return;
    if (nextMode === 'staged') {
      const existingSteps = form.instructions.map((s) => String(s || ''));
      const nonEmpty = existingSteps.filter((s) => s.trim());
      setForm((prev) => ({
        ...prev,
        stepStages: [
          {
            title: prev.stepStages?.[0]?.title || '',
            steps: nonEmpty.length > 0 ? nonEmpty : [''],
          },
        ],
      }));
    } else {
      const flattened = (form.stepStages || [])
        .flatMap((stage) => (Array.isArray(stage.steps) ? stage.steps : []))
        .map((s) => String(s || ''))
        .filter((s) => s.trim());
      setForm((prev) => ({
        ...prev,
        instructions: flattened.length > 0 ? flattened : [''],
      }));
    }
    setInstructionMode(nextMode);
  };

  const addStage = () => {
    setForm((prev) => ({
      ...prev,
      stepStages: [...(prev.stepStages || []), { title: '', steps: [''] }],
    }));
  };

  const removeStage = (stageIdx) => {
    setForm((prev) => ({
      ...prev,
      stepStages:
        prev.stepStages.length > 1
          ? prev.stepStages.filter((_, i) => i !== stageIdx)
          : [{ title: '', steps: [''] }],
    }));
  };

  const moveStage = (stageIdx, direction) => {
    const targetIdx = stageIdx + direction;
    if (targetIdx < 0 || targetIdx >= form.stepStages.length) return;
    setForm((prev) => {
      const next = [...prev.stepStages];
      const temp = next[stageIdx];
      next[stageIdx] = next[targetIdx];
      next[targetIdx] = temp;
      return { ...prev, stepStages: next };
    });
  };

  const updateStageTitle = (stageIdx, value) => {
    setForm((prev) => {
      const next = [...prev.stepStages];
      next[stageIdx] = { ...next[stageIdx], title: value };
      return { ...prev, stepStages: next };
    });
  };

  const addStageStep = (stageIdx) => {
    setForm((prev) => {
      const next = [...prev.stepStages];
      next[stageIdx] = {
        ...next[stageIdx],
        steps: [...(next[stageIdx].steps || []), ''],
      };
      return { ...prev, stepStages: next };
    });
  };

  const updateStageStep = (stageIdx, stepIdx, value) => {
    setForm((prev) => {
      const next = [...prev.stepStages];
      const nextSteps = [...(next[stageIdx].steps || [])];
      nextSteps[stepIdx] = value;
      next[stageIdx] = { ...next[stageIdx], steps: nextSteps };
      return { ...prev, stepStages: next };
    });
  };

  const removeStageStep = (stageIdx, stepIdx) => {
    setForm((prev) => {
      const next = [...prev.stepStages];
      const curSteps = next[stageIdx].steps || [];
      next[stageIdx] = {
        ...next[stageIdx],
        steps: curSteps.length > 1 ? curSteps.filter((_, i) => i !== stepIdx) : [''],
      };
      return { ...prev, stepStages: next };
    });
  };

  const moveStageStep = (stageIdx, stepIdx, direction) => {
    const curSteps = form.stepStages[stageIdx]?.steps || [];
    const targetIdx = stepIdx + direction;
    if (targetIdx < 0 || targetIdx >= curSteps.length) return;
    setForm((prev) => {
      const next = [...prev.stepStages];
      const nextSteps = [...next[stageIdx].steps];
      const temp = nextSteps[stepIdx];
      nextSteps[stepIdx] = nextSteps[targetIdx];
      nextSteps[targetIdx] = temp;
      next[stageIdx] = { ...next[stageIdx], steps: nextSteps };
      return { ...prev, stepStages: next };
    });
  };

  const validIngredients = form.ingredients.filter(
    (i) => i.name.trim() && i.quantity.trim()
  );
  const autoIsFiveIngredients =
    validIngredients.length > 0 && validIngredients.length <= 5;

  const isValidHttpUrl = (value) => {
    try {
      const parsed = new URL(String(value || '').trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_err) {
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusBanner({ type: '', text: '' });
    setSubmitFeedback({ type: '', text: '' });

    const fail = (message) => {
      setSubmitFeedback({ type: 'error', text: message });
      setStatusBanner({ type: 'error', text: message });
    };

    const title = form.title.trim();
    const description = form.description.trim();
    const mainImage = form.mainImage.trim();

    if (!title) return fail('Dish Title is required.');
    if (!description) return fail('Short Description is required.');
    if (form.status === 'published' && !mainImage) {
      return fail('Main Dish Image is required to publish — upload a photo, paste a URL, or save as Draft.');
    }
    if (mainImage && !isValidHttpUrl(mainImage)) {
      return fail('Main Dish Image must be a valid URL starting with https:// or http://.');
    }

    // Auto-clear completely blank trailing/empty ingredient rows; catch partial rows explicitly
    const cleanedIngredients = [];
    for (let idx = 0; idx < form.ingredients.length; idx += 1) {
      const row = form.ingredients[idx];
      const name = String(row.name || '').trim();
      const quantity = String(row.quantity || '').trim();
      const group = String(row.group || '').trim();
      const image = String(row.image || '').trim();
      const imagePublicId = image ? String(row.imagePublicId || '').trim() : '';

      if (!name && !quantity && !image) continue;
      if (!name || !quantity) {
        return fail(
          `Ingredient #${idx + 1} needs both a quantity and a name (or click the trash icon to remove it).`
        );
      }
      if (group.length > 60) {
        return fail(`Ingredient #${idx + 1} group name cannot exceed 60 characters.`);
      }
      if (image && !isValidHttpUrl(image)) {
        return fail(
          `Ingredient #${idx + 1} image URL must start with https:// or http:// (or leave it blank).`
        );
      }
      cleanedIngredients.push({ name, quantity, group, image, imagePublicId });
    }

    if (cleanedIngredients.length === 0) {
      return fail('Add at least one ingredient with both a quantity and a name.');
    }

    // Validate instructions according to active mode (SIMPLE LIST vs GROUP BY STAGES)
    let cleanedInstructions = [];
    let cleanedStages = [];

    if (instructionMode === 'staged') {
      const rawStages = Array.isArray(form.stepStages) ? form.stepStages : [];
      for (let sIdx = 0; sIdx < rawStages.length; sIdx += 1) {
        const stage = rawStages[sIdx];
        const stageTitle = String(stage.title || '').trim();
        const nonEmptySteps = (Array.isArray(stage.steps) ? stage.steps : [])
          .map((s) => String(s || '').trim())
          .filter(Boolean);

        // Auto-drop completely blank trailing/empty stages
        if (!stageTitle && nonEmptySteps.length === 0) continue;
        if (!stageTitle) {
          return fail(`Stage #${sIdx + 1} needs a title (e.g., Cake Batter).`);
        }
        if (stageTitle.length > 80) {
          return fail(`Stage #${sIdx + 1} title cannot exceed 80 characters.`);
        }
        if (nonEmptySteps.length === 0) {
          return fail(`Stage "${stageTitle}" needs at least one instruction step.`);
        }
        cleanedStages.push({ title: stageTitle, steps: nonEmptySteps });
      }

      if (cleanedStages.length === 0) {
        return fail('Add at least one stage with a title and step (or switch to SIMPLE LIST).');
      }
      if (cleanedStages.length > 12) {
        return fail('Cannot exceed 12 instruction stages.');
      }
      cleanedInstructions = cleanedStages.flatMap((s) => s.steps);
    } else {
      cleanedInstructions = form.instructions
        .map((s) => String(s || '').trim())
        .filter(Boolean);

      if (cleanedInstructions.length === 0) {
        return fail('Add at least one instruction step.');
      }
    }

    const payload = {
      title,
      description,
      cuisine: form.cuisine,
      status: form.status === 'draft' ? 'draft' : 'published',
      prepTime: form.prepTime.trim(),
      servings: form.servings.trim() || '2 servings',
      servingLabel: (form.servingLabel || '').trim(),
      withoutOnionGarlic: Boolean(form.withoutOnionGarlic),
      featured: Boolean(form.featured),
      mainImage,
      mainImagePublicId: String(form.mainImagePublicId || '').trim(),
      ingredients: cleanedIngredients,
      instructions: cleanedInstructions,
      stepStages: cleanedStages,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateRecipe(editingId, payload);
        const okMsg =
          payload.status === 'draft'
            ? `Saved "${payload.title}" as draft.`
            : `Updated "${payload.title}".`;
        setSubmitFeedback({ type: 'success', text: okMsg });
        setStatusBanner({ type: 'success', text: okMsg });
      } else {
        await createRecipe(payload);
        const okMsg =
          payload.status === 'draft'
            ? `Saved "${payload.title}" as draft (hidden from public feed).`
            : `Published "${payload.title}" to the archive.`;
        setSubmitFeedback({ type: 'success', text: okMsg });
        setStatusBanner({ type: 'success', text: okMsg });
        setForm(EMPTY_FORM);
        setInstructionMode('simple');
      }
      setHasUnsavedChanges(false);
      setUploadFeedback({ main: null, ingredients: null });
      await loadDashboardData();
    } catch (err) {
      await handleAuthFailure(err);
      fail(err.message || 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="border border-[#111111] p-10 text-center">
          <p className="font-pixel text-sm uppercase">VERIFYING SESSION...</p>
        </div>
      </main>
    );
  }

  // LOGGED OUT VIEW
  if (!user) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="border border-[#111111] bg-[#F8F8F6] p-8">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 border border-[#111111]">
            OWNER ACCESS
          </span>
          <h1 className="mt-4 font-pixel text-2xl uppercase">ADMIN PANEL</h1>
          <p className="mt-2 text-sm text-[#666666]">
            Sign in with Google to continue. Only allowlisted admin Gmail accounts can manage
            recipes and uploads.
          </p>

          {authError && (
            <div className="mt-4 border border-[#111111] bg-white p-3 font-mono text-xs text-[#C86D51]">
              {authError}
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-[#111111] flex flex-col items-start gap-4">
            <GoogleAuthButton size="large" text="signin_with" />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#666666] hover:text-[#111111]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Recipes
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // NON-ADMIN UNAUTHORIZED VIEW
  if (!user.isAdmin) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16">
        <div className="border border-[#111111] bg-[#F8F8F6] p-8">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 border border-[#111111] bg-[#111111] text-[#F8F8F6] font-mono text-[10px] uppercase tracking-[0.14em]">
            <ShieldAlert className="w-3.5 h-3.5" />
            403 — UNAUTHORIZED
          </div>
          <h1 className="mt-4 font-pixel text-2xl uppercase">ACCESS RESTRICTED</h1>
          <p className="mt-3 text-sm text-[#666666] leading-relaxed">
            You are signed in as <span className="text-[#111111] font-medium">{user.email}</span>,
            which does not have admin privileges. All admin API routes are strictly restricted to
            allowlisted owner accounts.
          </p>

          <div className="mt-6 pt-6 border-t border-[#111111] flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#111111] bg-[#111111] text-[#F8F8F6] font-mono text-xs uppercase tracking-[0.12em] hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Recipes
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#111111] bg-[#F8F8F6] text-[#111111] font-mono text-xs uppercase tracking-[0.12em] hover:bg-[#EAE3D9] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </main>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
      {/* Header Bar */}
      <div className="pb-6 border-b border-[#111111] flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#666666]">
            SIGNED IN AS {user.email}
          </span>
          <h1 className="mt-1 font-pixel text-2xl sm:text-3xl uppercase">KITCHEN DESK / ADMIN</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {editingId && (
            <button
              type="button"
              onClick={startNewRecipe}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#111111] bg-[#F8F8F6] text-xs uppercase tracking-[0.12em] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> New Recipe
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#111111] bg-[#111111] text-[#F8F8F6] text-xs uppercase tracking-[0.12em] hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div
          className={`mt-6 border border-[#111111] p-4 text-xs flex items-center justify-between ${
            statusBanner.type === 'error' ? 'bg-white' : 'bg-[#EFECE6]'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner({ type: '', text: '' })}
            className="uppercase tracking-wider underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        {/* LEFT COLUMN: CREATE / EDIT FORM */}
        <section className="lg:col-span-7 border border-[#111111] bg-[#F8F8F6] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#111111]">
            <h2 className="font-pixel text-lg uppercase">
              {editingId ? 'EDIT RECIPE' : 'PUBLISH NEW RECIPE'}
            </h2>
            <span className="text-[11px] uppercase tracking-[0.12em] px-2.5 py-0.5 border border-[#111111]">
              5-ING AUTO: {autoIsFiveIngredients ? 'YES (<=5)' : 'NO (>5)'}
            </span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                Dish Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Miso Blistered Cherry Tomato Pasta"
                className="w-full px-3 py-2 text-sm border border-[#111111] bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                Short Story / Description *
              </label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="A concise editorial intro describing flavor, texture, and timing..."
                className="w-full px-3 py-2 text-sm border border-[#111111] bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Cuisine *
                </label>
                <select
                  value={form.cuisine}
                  onChange={(e) => setForm({ ...form, cuisine: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#111111] bg-white focus:outline-none"
                >
                  {CUISINES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Prep Time
                </label>
                <input
                  type="text"
                  value={form.prepTime}
                  onChange={(e) => setForm({ ...form, prepTime: e.target.value })}
                  placeholder="e.g. 20 mins"
                  className="w-full px-3 py-2 text-sm border border-[#111111] bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Servings
                </label>
                <input
                  type="text"
                  value={form.servings}
                  onChange={(e) => setForm({ ...form, servings: e.target.value })}
                  placeholder="2 servings"
                  className="w-full px-3 py-2 text-sm border border-[#111111] bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Serving / Yield Label
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={form.servingLabel}
                  onChange={(e) => setForm({ ...form, servingLabel: e.target.value })}
                  placeholder="approx 1.6 kg / 260 mini cookies"
                  className="w-full px-3 py-2 text-sm border border-[#111111] bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 py-3 px-4 border border-[#111111] bg-white">
              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.1em] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.withoutOnionGarlic}
                    onChange={(e) => setForm({ ...form, withoutOnionGarlic: e.target.checked })}
                    className="w-4 h-4 accent-[#111111]"
                  />
                  Without Onion &amp; Garlic
                </label>

                <label className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.1em] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="w-4 h-4 accent-[#111111]"
                  />
                  Featured on Homepage
                </label>
              </div>

              {/* Draft / Publish CMS Toggle */}
              <div className="flex items-center gap-2" role="group" aria-label="Recipe status">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#666666]">
                  Status:
                </span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, status: 'draft' })}
                  className={`px-2.5 py-1 border border-[#111111] font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                    form.status === 'draft'
                      ? 'bg-[#D4A359] text-[#111111] font-medium'
                      : 'bg-[#F8F8F6] text-[#666666] hover:text-[#111111]'
                  }`}
                >
                  Draft
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, status: 'published' })}
                  className={`px-2.5 py-1 border border-[#111111] font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                    form.status === 'published'
                      ? 'bg-[#6B8E78] text-[#F8F8F6] font-medium'
                      : 'bg-[#F8F8F6] text-[#666666] hover:text-[#111111]'
                  }`}
                >
                  Published
                </button>
              </div>
            </div>

            <div className="border border-[#111111] p-4 bg-white space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] uppercase tracking-[0.14em]">
                  Main Finished Dish Image {form.status === 'published' ? '*' : '(Optional for Draft)'}
                </label>
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#666666]">
                  {cloudinaryReady === false
                    ? 'Cloudinary not configured — paste URL or set env vars'
                    : 'Cloudinary Upload Ready · Max 4 MB (JPEG/PNG/WebP)'}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="url"
                  value={form.mainImage}
                  onChange={(e) =>
                    setForm({ ...form, mainImage: e.target.value, mainImagePublicId: '' })
                  }
                  placeholder="https://res.cloudinary.com/... or upload file →"
                  className="flex-1 px-3 py-2 text-xs border border-[#111111] bg-[#F8F8F6] focus:outline-none"
                />

                <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-[#111111] bg-[#111111] text-[#F8F8F6] text-xs uppercase tracking-[0.1em] cursor-pointer hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingTarget === 'main' ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingTarget === 'main'}
                    onChange={handleMainImageUpload}
                  />
                </label>
              </div>

              {uploadFeedback.main && (
                <p
                  className={`font-mono text-[11px] ${
                    uploadFeedback.main.type === 'error'
                      ? 'text-[#C86D51]'
                      : uploadFeedback.main.type === 'warn'
                        ? 'text-[#B57B1C]'
                        : 'text-[#6B8E78]'
                  }`}
                >
                  {uploadFeedback.main.text}
                </p>
              )}

              {form.mainImage && (
                <div className="w-28 h-28 border border-[#111111] overflow-hidden bg-[#EFECE6]">
                  <img
                    src={form.mainImage}
                    alt="Main preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[#111111] pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-pixel text-sm uppercase">
                    INGREDIENTS ({validIngredients.length})
                  </h3>
                  <p className="text-xs text-[#666666]">
                    Quantity + Name + optional cutout/square ingredient photo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addIngredient}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#111111] text-xs uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              {uploadFeedback.ingredients && (
                <p
                  className={`font-mono text-[11px] ${
                    uploadFeedback.ingredients.type === 'error'
                      ? 'text-[#C86D51]'
                      : uploadFeedback.ingredients.type === 'warn'
                        ? 'text-[#B57B1C]'
                        : 'text-[#6B8E78]'
                  }`}
                >
                  {uploadFeedback.ingredients.text}
                </p>
              )}

              <div className="space-y-3">
                {form.ingredients.map((ing, idx) => (
                  <div
                    key={idx}
                    className="border border-[#111111] bg-white p-3 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <input
                        type="text"
                        value={ing.quantity}
                        onChange={(e) => updateIngredient(idx, 'quantity', e.target.value)}
                        placeholder="Qty (e.g. 1 Tbsp)"
                        className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[#111111] bg-[#F8F8F6] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={ing.name}
                        onChange={(e) => updateIngredient(idx, 'name', e.target.value)}
                        placeholder="Ingredient name (e.g. Basil leaves)"
                        className="sm:col-span-4 px-2.5 py-1.5 text-xs border border-[#111111] bg-[#F8F8F6] focus:outline-none"
                      />
                      <input
                        type="url"
                        value={ing.image}
                        onChange={(e) => updateIngredient(idx, 'image', e.target.value)}
                        placeholder="Optional image URL"
                        className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[#111111] bg-[#F8F8F6] focus:outline-none"
                      />
                      <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                        <label
                          title="Upload ingredient photo"
                          className={`inline-flex items-center justify-center w-8 h-8 border border-[#111111] cursor-pointer hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors ${
                            uploadingTarget === `ing-${idx}` ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          {uploadingTarget === `ing-${idx}` ? (
                            <span className="font-mono text-[9px]">...</span>
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingTarget === `ing-${idx}`}
                            onChange={(e) => handleIngredientImageUpload(idx, e)}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => removeIngredient(idx)}
                          title="Remove ingredient"
                          className="inline-flex items-center justify-center w-8 h-8 border border-[#111111] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      maxLength={60}
                      value={ing.group || ''}
                      onChange={(e) => updateIngredient(idx, 'group', e.target.value)}
                      placeholder="Optional: For the pesto"
                      aria-label={`Ingredient #${idx + 1} group or section`}
                      className="w-full px-2.5 py-1 text-[11px] font-mono border border-[#111111]/40 bg-[#F8F8F6] text-[#111111] placeholder:text-[#666666]/80 focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[#111111] pt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-pixel text-sm uppercase">
                    INSTRUCTIONS (
                    {instructionMode === 'staged'
                      ? (form.stepStages || []).reduce(
                          (acc, s) => acc + (s.steps || []).filter((st) => st.trim()).length,
                          0
                        )
                      : form.instructions.filter((s) => s.trim()).length}
                    )
                  </h3>
                  <p className="text-xs text-[#666666]">
                    {instructionMode === 'staged'
                      ? 'Group steps into named stages (e.g., Cake Batter, Filling, Frosting).'
                      : 'Steps render automatically in the 2-column numbered zine grid.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="inline-flex items-center border border-[#111111]"
                    role="group"
                    aria-label="Instruction layout mode"
                  >
                    <button
                      type="button"
                      onClick={() => switchInstructionMode('simple')}
                      aria-pressed={instructionMode === 'simple'}
                      className={`px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                        instructionMode === 'simple'
                          ? 'bg-[#111111] text-[#F8F8F6]'
                          : 'bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9]'
                      }`}
                    >
                      Simple List
                    </button>
                    <button
                      type="button"
                      onClick={() => switchInstructionMode('staged')}
                      aria-pressed={instructionMode === 'staged'}
                      className={`px-2.5 py-1.5 border-l border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                        instructionMode === 'staged'
                          ? 'bg-[#111111] text-[#F8F8F6]'
                          : 'bg-[#F8F8F6] text-[#111111] hover:bg-[#EAE3D9]'
                      }`}
                    >
                      Group by Stages
                    </button>
                  </div>

                  {instructionMode === 'staged' ? (
                    <button
                      type="button"
                      onClick={addStage}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#111111] text-xs uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Stage
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={addInstruction}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#111111] text-xs uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Step
                    </button>
                  )}
                </div>
              </div>

              {instructionMode === 'staged' ? (
                <div className="space-y-4">
                  {(form.stepStages || []).map((stage, stageIdx) => (
                    <div
                      key={stageIdx}
                      className="border border-[#111111] bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pb-3 border-b border-[#111111]/30">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-1 border border-[#111111] bg-[#EAE3D9] shrink-0">
                          STAGE {String(stageIdx + 1).padStart(2, '0')}
                        </span>
                        <input
                          type="text"
                          maxLength={80}
                          value={stage.title}
                          onChange={(e) => updateStageTitle(stageIdx, e.target.value)}
                          placeholder="e.g., Cake Batter"
                          className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs border border-[#111111] bg-[#F8F8F6] focus:outline-none"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveStage(stageIdx, -1)}
                            disabled={stageIdx === 0}
                            title="Move stage up"
                            className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveStage(stageIdx, 1)}
                            disabled={stageIdx === form.stepStages.length - 1}
                            title="Move stage down"
                            className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStage(stageIdx)}
                            title="Remove stage"
                            className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center hover:bg-[#111111] hover:text-[#F8F8F6]"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {(stage.steps || []).map((stepText, stepIdx) => (
                          <div key={stepIdx} className="flex items-start gap-2">
                            <span className="font-pixel text-sm pt-2 w-6 shrink-0">
                              {stepIdx + 1}.
                            </span>
                            <textarea
                              rows={2}
                              value={stepText}
                              onChange={(e) => updateStageStep(stageIdx, stepIdx, e.target.value)}
                              placeholder={`Describe step ${stepIdx + 1} for ${stage.title || 'this stage'}...`}
                              className="flex-1 px-3 py-2 text-xs border border-[#111111] bg-[#F8F8F6] focus:outline-none"
                            />
                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => moveStageStep(stageIdx, stepIdx, -1)}
                                disabled={stepIdx === 0}
                                title="Move step up"
                                className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center disabled:opacity-30"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveStageStep(stageIdx, stepIdx, 1)}
                                disabled={stepIdx === stage.steps.length - 1}
                                title="Move step down"
                                className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center disabled:opacity-30"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeStageStep(stageIdx, stepIdx)}
                                title="Remove step"
                                className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center hover:bg-[#111111] hover:text-[#F8F8F6]"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => addStageStep(stageIdx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] font-mono text-[10px] uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
                      >
                        <Plus className="w-3 h-3" /> Add Step to Stage
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {form.instructions.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <span className="font-pixel text-base pt-2 w-7 shrink-0">{idx + 1}.</span>
                      <textarea
                        rows={2}
                        value={step}
                        onChange={(e) => updateInstruction(idx, e.target.value)}
                        placeholder={`Describe step ${idx + 1}...`}
                        className="flex-1 px-3 py-2 text-xs border border-[#111111] bg-white focus:outline-none"
                      />
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => moveInstruction(idx, -1)}
                          disabled={idx === 0}
                          title="Move up"
                          className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center disabled:opacity-30"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveInstruction(idx, 1)}
                          disabled={idx === form.instructions.length - 1}
                          title="Move down"
                          className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center disabled:opacity-30"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeInstruction(idx)}
                          title="Remove step"
                          className="w-7 h-7 border border-[#111111] bg-white inline-flex items-center justify-center hover:bg-[#111111] hover:text-[#F8F8F6]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#111111] space-y-3">
              {hasUnsavedChanges && (
                <p className="font-mono text-[11px] text-[#B57B1C] border border-[#B57B1C] bg-white px-3 py-2">
                  Unsaved uploaded image(s) in this form — click{' '}
                  {editingId ? 'UPDATE RECIPE' : 'PUBLISH RECIPE'} to persist to MongoDB.
                </p>
              )}
              {submitFeedback.text && (
                <p
                  role="alert"
                  className={`font-mono text-xs border px-3 py-2.5 ${
                    submitFeedback.type === 'error'
                      ? 'border-[#C86D51] bg-white text-[#C86D51]'
                      : 'border-[#6B8E78] bg-[#EFECE6] text-[#111111]'
                  }`}
                >
                  {submitFeedback.text}
                </p>
              )}
              <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving || Boolean(uploadingTarget)}
                className="px-6 py-3 border border-[#111111] bg-[#111111] text-[#F8F8F6] hover:bg-[#F8F8F6] hover:text-[#111111] transition-colors font-pixel text-xs uppercase tracking-wider disabled:opacity-60"
              >
                {saving
                  ? 'SAVING...'
                  : uploadingTarget
                    ? 'UPLOADING IMAGE...'
                    : editingId
                      ? form.status === 'draft'
                        ? 'SAVE AS DRAFT'
                        : 'UPDATE RECIPE'
                      : form.status === 'draft'
                        ? 'SAVE DRAFT'
                        : 'PUBLISH RECIPE'}
              </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={startNewRecipe}
                    className="px-4 py-3 border border-[#111111] bg-[#F8F8F6] text-xs uppercase tracking-[0.12em]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </div>
          </form>
        </section>

        {/* RIGHT COLUMN: EXISTING RECIPES MANAGER */}
        <section className="lg:col-span-5 space-y-4">
          <div className="border border-[#111111] bg-[#F8F8F6] p-5 flex items-center justify-between">
            <h2 className="font-pixel text-base uppercase">PUBLISHED ARCHIVE</h2>
            <span className="text-xs px-2 py-0.5 border border-[#111111]">
              {recipes.length} TOTAL
            </span>
          </div>

          {loadingRecipes ? (
            <div className="border border-[#111111] p-8 text-center text-xs uppercase">
              Loading archive...
            </div>
          ) : recipes.length === 0 ? (
            <div className="border border-[#111111] p-8 text-center text-xs text-[#666666]">
              No recipes published yet. Create one using the form or run the seed script.
            </div>
          ) : (
            <div className="space-y-3">
              {recipes.map((r) => (
                <div
                  key={r._id}
                  className={`border border-[#111111] p-4 bg-[#F8F8F6] flex gap-4 items-start ${
                    editingId === r._id ? 'bg-white' : ''
                  }`}
                >
                  {r.mainImage ? (
                    <img
                      src={r.mainImage}
                      alt={r.title}
                      className="w-16 h-16 object-cover border border-[#111111] shrink-0 bg-[#EFECE6]"
                    />
                  ) : (
                    <div className="w-16 h-16 border border-[#111111] shrink-0 bg-[#EFECE6] flex items-center justify-center font-mono text-[9px] uppercase tracking-[0.1em] text-[#666666] text-center p-1">
                      No Photo
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h3 className="font-pixel text-xs leading-snug truncate">{r.title}</h3>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] uppercase tracking-[0.1em]">
                      <span
                        className={`px-1.5 py-0.5 border border-[#111111] font-medium ${
                          r.status === 'draft'
                            ? 'bg-[#D4A359] text-[#111111]'
                            : 'bg-[#6B8E78] text-[#F8F8F6]'
                        }`}
                      >
                        {r.status === 'draft' ? 'DRAFT' : 'PUBLISHED'}
                      </span>
                      <span className="px-1.5 py-0.5 border border-[#111111]">{r.cuisine}</span>
                      {r.isFiveIngredients && (
                        <span className="px-1.5 py-0.5 bg-[#111111] text-[#F8F8F6]">5-ING</span>
                      )}
                      {r.withoutOnionGarlic && (
                        <span className="px-1.5 py-0.5 border border-[#111111]">NO O/G</span>
                      )}
                      {r.featured && (
                        <span className="px-1.5 py-0.5 border border-[#111111]">FEATURED</span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEditRecipe(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] text-[11px] uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <Link
                        to={`/recipes/${r.slug || r._id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] text-[11px] uppercase tracking-[0.1em] hover:bg-[#111111] hover:text-[#F8F8F6] transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" /> View
                      </Link>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(r)}
                        aria-label={`Delete ${r.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#111111] text-[11px] uppercase tracking-[0.1em] hover:bg-[#8B2E2E] hover:text-[#F8F8F6] transition-colors ml-auto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(recipeToDelete)}
        tag="CONFIRM ACTION"
        title="DELETE RECIPE?"
        description="This will permanently remove the recipe and its associated comments from The Kraving Korner."
        previewTitle={recipeToDelete?.title}
        thumbnailUrl={recipeToDelete?.mainImage}
        thumbnailAlt={recipeToDelete?.title}
        note="This action cannot be undone."
        confirmLabel="YES, DELETE"
        confirmingLabel="DELETING..."
        cancelLabel="CANCEL"
        loading={deletingRecipe}
        error={deleteModalError}
        onConfirm={confirmDeleteRecipe}
        onCancel={closeDeleteModal}
      />

      <EditorialToast toast={toast} onDismiss={() => setToast(null)} />
    </main>
  );
}
