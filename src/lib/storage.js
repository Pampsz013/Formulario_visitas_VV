import { supabase } from './supabase.js';

const VISIT_ASSETS = 'visit-assets';
const STORAGE_PREFIX = 'storage:';
const TEMPLATE = 'semp.modelo';

const requireSupabase = () => {
  if (!supabase) throw new Error('Supabase não configurado. Defina as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY.');
  return supabase;
};

const mapAssets = async (value, mapper) => {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/') || value.startsWith(STORAGE_PREFIX)) return mapper(value);
    return value;
  }
  if (Array.isArray(value)) return Promise.all(value.map((item) => mapAssets(item, mapper)));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await mapAssets(item, mapper)])),
    );
  }
  return value;
};

const getAssetPaths = (value, paths = []) => {
  if (typeof value === 'string' && value.startsWith(STORAGE_PREFIX)) {
    paths.push(value.slice(STORAGE_PREFIX.length));
  } else if (Array.isArray(value)) {
    value.forEach((item) => getAssetPaths(item, paths));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => getAssetPaths(item, paths));
  }
  return paths;
};

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Não foi possível carregar uma imagem salva.'));
  reader.readAsDataURL(blob);
});

const uploadAssets = async (value, userId, createdPaths, cache = new Map()) => mapAssets(value, async (asset) => {
  if (asset.startsWith(STORAGE_PREFIX)) return asset;
  if (cache.has(asset)) return cache.get(asset);

  const blob = await fetch(asset).then((response) => response.blob());
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) {
    throw new Error('Formato de imagem não suportado. Use JPEG, PNG ou WebP.');
  }
  const extension = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1];
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const client = requireSupabase();
  const { error } = await client.storage.from(VISIT_ASSETS).upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  if (error) throw error;

  const reference = `${STORAGE_PREFIX}${path}`;
  createdPaths.push(path);
  cache.set(asset, reference);
  return reference;
});

const hydrateAssets = async (value, cache = new Map()) => mapAssets(value, async (reference) => {
  if (!reference.startsWith(STORAGE_PREFIX)) return reference;
  const path = reference.slice(STORAGE_PREFIX.length);
  if (cache.has(path)) return cache.get(path);

  const client = requireSupabase();
  const { data, error } = await client.storage.from(VISIT_ASSETS).createSignedUrl(path, 300);
  if (error) throw error;
  const response = await fetch(data.signedUrl);
  if (!response.ok) throw new Error(`Não foi possível carregar uma imagem salva (${response.status}).`);
  const result = await blobToDataUrl(await response.blob());
  cache.set(path, result);
  return result;
});

const removeAssets = async (paths) => {
  if (!paths.length) return;
  const { error } = await requireSupabase().storage.from(VISIT_ASSETS).remove([...new Set(paths)]);
  if (error) throw error;
};

export const visitsApi = {
  async list() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('visits')
      .select('external_id, owner_id, payload, updated_at')
      .order('updated_at', { ascending: false });
    if (error) throw error;

    return Promise.all(data.map(async (row) => ({
      ...await hydrateAssets(row.payload),
      id: row.external_id,
      ownerId: row.owner_id,
      updatedAt: new Date(row.updated_at).getTime(),
    })));
  },

  async save(visit) {
    const client = requireSupabase();
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!user) throw new Error('Faça login novamente para salvar a visita.');

    const createdPaths = [];
    try {
      const payload = await uploadAssets(visit, user.id, createdPaths);
      const { error } = await client.from('visits').upsert({
        external_id: visit.id,
        owner_id: user.id,
        payload,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'owner_id,external_id' });
      if (error) throw error;
      return true;
    } catch (error) {
      if (createdPaths.length) await removeAssets(createdPaths);
      throw error;
    }
  },

  async remove(id, ownerId) {
    const client = requireSupabase();
    const { data, error: readError } = await client
      .from('visits')
      .select('id, payload')
      .eq('external_id', id)
      .eq('owner_id', ownerId);
    if (readError) throw readError;

    const { error } = await client
      .from('visits')
      .delete()
      .eq('external_id', id)
      .eq('owner_id', ownerId);
    if (error) throw error;
    await removeAssets(data.flatMap((row) => getAssetPaths(row.payload)));
  },
};

const readLocal = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const writeLocal = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
};

export const templateApi = {
  load: (fallback) => readLocal(TEMPLATE, fallback),
  save: (template) => writeLocal(TEMPLATE, template),
  reset: () => localStorage.removeItem(TEMPLATE),
};
