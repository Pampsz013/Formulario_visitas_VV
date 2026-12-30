import { supabase } from './supabase.js';

const VISIT_ASSETS = 'visit-assets';
const TECHNICAL_REPORT_ASSETS = 'technical-report-assets';
const STORAGE_PREFIX = 'storage:';
const TECHNICAL_STORAGE_PREFIX = 'technical-storage:';

const requireSupabase = () => {
  if (!supabase) throw new Error('Supabase não configurado. Defina as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY.');
  return supabase;
};
const mapAssets = async (value, mapper, storagePrefix = STORAGE_PREFIX) => {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/') || value.startsWith(storagePrefix)) return mapper(value);
    return value;
  }
  if (Array.isArray(value)) return Promise.all(value.map((item) => mapAssets(item, mapper, storagePrefix)));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await mapAssets(item, mapper, storagePrefix)])),
    );
  }
  return value;
};

const getAssetPaths = (value, paths = [], storagePrefix = STORAGE_PREFIX) => {
  if (typeof value === 'string' && value.startsWith(storagePrefix)) {
    paths.push(value.slice(storagePrefix.length));
  } else if (Array.isArray(value)) {
    value.forEach((item) => getAssetPaths(item, paths, storagePrefix));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => getAssetPaths(item, paths, storagePrefix));
  }
  return paths;
};

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Não foi possível carregar uma imagem salva.'));
  reader.readAsDataURL(blob);
});

const uploadAssets = async (
  value,
  userId,
  createdPaths,
  cache = new Map(),
  bucket = VISIT_ASSETS,
  storagePrefix = STORAGE_PREFIX,
) => mapAssets(value, async (asset) => {
  if (asset.startsWith(storagePrefix)) return asset;
  if (cache.has(asset)) return cache.get(asset);

  const blob = await fetch(asset).then((response) => response.blob());
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) {
    throw new Error('Formato de imagem não suportado. Use JPEG, PNG ou WebP.');
  }
  const extension = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1];
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const client = requireSupabase();
  const { error } = await client.storage.from(bucket).upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  if (error) throw error;

  const reference = `${storagePrefix}${path}`;
  createdPaths.push(path);
  cache.set(asset, reference);
  return reference;
}, storagePrefix);

const hydrateAssets = async (
  value,
  cache = new Map(),
  bucket = VISIT_ASSETS,
  storagePrefix = STORAGE_PREFIX,
) => mapAssets(value, async (reference) => {
  if (!reference.startsWith(storagePrefix)) return reference;
  const path = reference.slice(storagePrefix.length);
  if (cache.has(path)) return cache.get(path);

  const client = requireSupabase();
  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, 300);
  if (error) throw error;
  const response = await fetch(data.signedUrl);
  if (!response.ok) throw new Error(`Não foi possível carregar uma imagem salva (${response.status}).`);
  const result = await blobToDataUrl(await response.blob());
  cache.set(path, result);
  return result;
}, storagePrefix);

const removeAssets = async (paths, bucket = VISIT_ASSETS) => {
  if (!paths.length) return;
  const { error } = await requireSupabase().storage.from(bucket).remove([...new Set(paths)]);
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

    return data.map((row) => ({
      ...row.payload,
      id: row.external_id,
      ownerId: row.owner_id,
      updatedAt: new Date(row.updated_at).getTime(),
    }));
  },

  async hydrate(visit) {
    return hydrateAssets(visit);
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

export const technicalReportsApi = {
  async summary() {
    const client = requireSupabase();
    const countByStatus = async (status) => {
      const { count, error } = await client
        .from('technical_visit_reports')
        .select('id', { count: 'exact', head: true })
        .eq('status', status);
      if (error) throw error;
      return count || 0;
    };

    const [pending, approved] = await Promise.all([
      countByStatus('pending'),
      countByStatus('approved'),
    ]);
    return { pending, approved };
  },

  async list(canViewAllReports = false) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('technical_visit_reports')
      .select('external_id, owner_id, payload, status, approval_feedback, approved_by, approved_by_name, approved_at, manager_signature, created_at, updated_at')
      .order('updated_at', { ascending: false });
    if (error) throw error;

    let ownerNames = new Map();
    if (canViewAllReports && data.length) {
      const ownerIds = [...new Set(data.map((row) => row.owner_id))];
      const { data: profiles, error: profilesError } = await client.rpc(
        'get_technical_report_owner_names',
        { requested_owner_ids: ownerIds },
      );
      if (profilesError) throw profilesError;
      ownerNames = new Map(profiles.map((profile) => [
        profile.id,
        profile.display_name || '',
      ]));
    }

    return data.map((row) => ({
      ...row.payload,
      id: row.external_id,
      ownerId: row.owner_id,
      ownerName: ownerNames.get(row.owner_id) || '',
      status: row.status,
      approvalFeedback: row.approval_feedback || '',
      approvedBy: row.approved_by,
      approvedByName: row.approved_by_name || '',
      approvedAt: row.approved_at ? new Date(row.approved_at).getTime() : null,
      managerSignature: row.manager_signature || '',
      createdAt: new Date(row.created_at).getTime(),
      updatedAt: new Date(row.updated_at).getTime(),
    }));
  },

  async hydrate(report) {
    return hydrateAssets(report, new Map(), TECHNICAL_REPORT_ASSETS, TECHNICAL_STORAGE_PREFIX);
  },

  async save(report) {
    const client = requireSupabase();
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!user) throw new Error('Faça login novamente para salvar o relatório.');
    if (report.status === 'approved') throw new Error('Relatórios aprovados estão finalizados.');

    const createdPaths = [];
    try {
      const reportContent = { ...report };
      [
        'id',
        'ownerId',
        'createdAt',
        'updatedAt',
        'status',
        'approvalFeedback',
        'approvedBy',
        'approvedByName',
        'approvedAt',
        'managerSignature',
        'signatureGerencia',
        'ownerName',
      ].forEach((key) => delete reportContent[key]);
      const payloadData = { ...(reportContent.data || {}) };
      delete payloadData.assinanteGerencia;
      const payload = await uploadAssets({
        ...reportContent,
        data: payloadData,
      }, user.id, createdPaths, new Map(), TECHNICAL_REPORT_ASSETS, TECHNICAL_STORAGE_PREFIX);

      const { data: existing, error: existingError } = await client
        .from('technical_visit_reports')
        .select('id')
        .eq('external_id', report.id)
        .eq('owner_id', user.id)
        .maybeSingle();
      if (existingError) throw existingError;

      const values = {
        payload,
        status: 'pending',
        approval_feedback: null,
        updated_at: new Date().toISOString(),
      };
      if (existing) {
        let query = client
          .from('technical_visit_reports')
          .update(values)
          .eq('external_id', report.id)
          .eq('owner_id', user.id);
        if (report.status === 'changes_requested') query = query.eq('status', 'changes_requested');
        else query = query.eq('status', 'pending');
        const { data, error } = await query.select('id').maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('O relatório não está mais aberto para edição.');
      } else {
        const { error } = await client.from('technical_visit_reports').insert({
          external_id: report.id,
          owner_id: user.id,
          payload,
        });
        if (error) throw error;
      }
      return true;
    } catch (error) {
      if (createdPaths.length) await removeAssets(createdPaths, TECHNICAL_REPORT_ASSETS);
      throw error;
    }
  },

  async remove(id, ownerId) {
    const client = requireSupabase();
    const { data, error: readError } = await client
      .from('technical_visit_reports')
      .select('id, payload')
      .eq('external_id', id)
      .eq('owner_id', ownerId);
    if (readError) throw readError;

    const { error } = await client
      .from('technical_visit_reports')
      .delete()
      .eq('external_id', id)
      .eq('owner_id', ownerId);
    if (error) throw error;
    await removeAssets(
      data.flatMap((row) => getAssetPaths(row.payload, [], TECHNICAL_STORAGE_PREFIX)),
      TECHNICAL_REPORT_ASSETS,
    );
  },

  async approve(id, ownerId, managerSignature) {
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(managerSignature || '')) {
      throw new Error('Registre a assinatura do gerente para aprovar.');
    }
    const { data, error } = await requireSupabase()
      .from('technical_visit_reports')
      .update({
        status: 'approved',
        manager_signature: managerSignature,
        updated_at: new Date().toISOString(),
      })
      .eq('external_id', id)
      .eq('owner_id', ownerId)
      .eq('status', 'pending')
      .select('external_id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('O relatório não está mais aguardando aprovação.');
  },

  async requestChanges(id, ownerId, feedback) {
    const notes = String(feedback || '').trim();
    if (!notes) throw new Error('Descreva as pendências ou alterações necessárias.');
    const { data, error } = await requireSupabase()
      .from('technical_visit_reports')
      .update({
        status: 'changes_requested',
        approval_feedback: notes,
        updated_at: new Date().toISOString(),
      })
      .eq('external_id', id)
      .eq('owner_id', ownerId)
      .eq('status', 'pending')
      .select('external_id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('O relatório não está mais aguardando aprovação.');
  },
};
