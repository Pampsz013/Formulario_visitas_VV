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
  const { data: profile, error: profileError } = await adminClient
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

  let body: { email?: string; display_name?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400, headers: corsHeaders });
  }
  const email = body.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'A valid email is required' }, { status: 400, headers: corsHeaders });
  }

  const { data, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { display_name: body.display_name?.trim() ?? '' },
    redirectTo: origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
  });
  if (inviteError) {
    return Response.json({ error: inviteError.message }, { status: 400, headers: corsHeaders });
  }

  return Response.json({ user_id: data.user.id }, { status: 200, headers: corsHeaders });
});
