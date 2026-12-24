import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigins = (Deno.env.get('APP_ORIGIN') ?? '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

const corsHeadersFor = (origin: string | null) => ({
  ...(origin && allowedOrigins.includes(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
});

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');
  const corsHeaders = corsHeadersFor(origin);
  const originAllowed = !origin || allowedOrigins.includes(origin);
  if (request.method === 'OPTIONS') {
    return new Response(originAllowed ? 'ok' : 'Origin not allowed', {
      status: originAllowed ? 200 : 403,
      headers: corsHeaders,
    });
  }
  if (!originAllowed) {
    return Response.json({ error: 'Origin not allowed' }, { status: 403, headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
  }

  const authorization = request.headers.get('Authorization');
  if (!authorization) {
    return Response.json({ error: 'Authentication required' }, { status: 401, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !allowedOrigins.length) {
    return Response.json({ error: 'Function environment is not configured' }, { status: 500, headers: corsHeaders });
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) {
    return Response.json({ error: 'Invalid authentication' }, { status: 401, headers: corsHeaders });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
  const { data: profile, error: profileError } = await authClient
    .from('profiles')
    .select('role, active')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    return Response.json({ error: profileError.message }, { status: 500, headers: corsHeaders });
  }
  if (profile?.role !== 'admin' || !profile.active) {
    return Response.json({ error: 'Admin access required' }, { status: 403, headers: corsHeaders });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400, headers: corsHeaders });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Invalid request body' }, { status: 400, headers: corsHeaders });
  }

  const payload = body as Record<string, unknown>;
  const userId = typeof payload.user_id === 'string' ? payload.user_id.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const displayName = typeof payload.display_name === 'string' ? payload.display_name.trim() : null;
  const hasPassword = payload.password !== undefined;
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return Response.json({ error: 'A valid user ID is required' }, { status: 400, headers: corsHeaders });
  }
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'A valid email is required' }, { status: 400, headers: corsHeaders });
  }
  if (displayName === null || displayName.length > 200) {
    return Response.json({ error: 'A display name of up to 200 characters is required' }, { status: 400, headers: corsHeaders });
  }
  if (hasPassword && (typeof payload.password !== 'string' || password.length < 8)) {
    return Response.json({ error: 'The password must contain at least 8 characters' }, { status: 400, headers: corsHeaders });
  }

  const { data: targetProfile, error: targetProfileError } = await authClient
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();
  if (targetProfileError) {
    return Response.json({ error: targetProfileError.message }, { status: 500, headers: corsHeaders });
  }
  if (!targetProfile) {
    return Response.json({ error: 'Account profile not found' }, { status: 404, headers: corsHeaders });
  }

  const { data: targetUserData, error: targetUserError } = await adminClient.auth.admin.getUserById(userId);
  if (targetUserError || !targetUserData.user) {
    return Response.json({ error: targetUserError?.message || 'Authentication account not found' }, { status: 404, headers: corsHeaders });
  }

  const attributes: {
    email?: string;
    email_confirm?: boolean;
    password?: string;
    user_metadata: Record<string, unknown>;
  } = {
    user_metadata: {
      ...(targetUserData.user.user_metadata || {}),
      display_name: displayName,
    },
  };
  if (email !== (targetUserData.user.email || '').toLowerCase()) {
    attributes.email = email;
    attributes.email_confirm = true;
  }
  if (hasPassword) attributes.password = password;

  const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(userId, attributes);
  if (authUpdateError) {
    return Response.json({ error: authUpdateError.message }, { status: 400, headers: corsHeaders });
  }

  const { data: updatedProfile, error: profileUpdateError } = await authClient
    .from('profiles')
    .update({ email, display_name: displayName })
    .eq('id', userId)
    .select('id')
    .maybeSingle();
  if (profileUpdateError || !updatedProfile) {
    return Response.json({
      error: `Login atualizado, mas não foi possível sincronizar o perfil: ${profileUpdateError?.message || 'perfil não encontrado'}. Tente salvar novamente.`,
    }, { status: 500, headers: corsHeaders });
  }

  return Response.json({ user_id: userId }, { status: 200, headers: corsHeaders });
});
