const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message = (data && data.error) || `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.details = data && Array.isArray(data.details) ? data.details : null;
    throw err;
  }

  return data;
}

// Public Recipe Reads (supports page, limit, includeDrafts for admins, AbortController signal)
export async function fetchRecipes(filters = {}, { signal } = {}) {
  const params = new URLSearchParams();
  if (filters.cuisine && filters.cuisine !== 'All') params.set('cuisine', filters.cuisine);
  if (filters.fiveIngredients) params.set('fiveIngredients', 'true');
  if (filters.noOnionGarlic) params.set('noOnionGarlic', 'true');
  if (filters.featured) params.set('featured', 'true');
  if (filters.search && filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.includeDrafts) params.set('includeDrafts', 'true');
  if (filters.status) params.set('status', filters.status);

  const query = params.toString();
  return request(`/api/recipes${query ? `?${query}` : ''}`, { signal });
}

export async function fetchRecipeById(idOrSlug) {
  return request(`/api/recipes/${encodeURIComponent(idOrSlug)}`);
}

// Google Auth + httpOnly Session Cookie
export async function signInWithGoogle(credential) {
  return request('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  });
}

export async function fetchMe() {
  return request('/api/auth/me');
}

export async function logoutUser() {
  return request('/api/auth/logout', {
    method: 'POST',
  });
}

// Likes & Comments
export async function toggleRecipeLike(recipeId) {
  return request(`/api/recipes/${encodeURIComponent(recipeId)}/like`, {
    method: 'POST',
  });
}

export async function fetchRecipeComments(recipeId) {
  return request(`/api/recipes/${encodeURIComponent(recipeId)}/comments`);
}

export async function postRecipeComment(recipeId, text) {
  return request(`/api/recipes/${encodeURIComponent(recipeId)}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
}

export async function deleteComment(commentId) {
  return request(`/api/comments/${encodeURIComponent(commentId)}`, {
    method: 'DELETE',
  });
}

// Admin-only Recipe Management & Uploads
export async function createRecipe(payload) {
  return request('/api/recipes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function updateRecipe(id, payload) {
  return request(`/api/recipes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function deleteRecipe(id) {
  return request(`/api/recipes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function checkUploadStatus() {
  return request('/api/upload/status');
}

export async function uploadImage(file, folder) {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('folder', folder || 'dishes');

  return request('/api/upload', {
    method: 'POST',
    body: formData,
  });
}
