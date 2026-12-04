import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const recoveryInUrl = () => {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  return ['invite', 'recovery'].includes(hash.get('type')) || ['invite', 'recovery'].includes(query.get('type'));
};

export function useAuth() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [passwordSetupRequired, setPasswordSetupRequired] = useState(recoveryInUrl);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setAuthReady(true);
    }).catch((sessionError) => {
      if (!active) return;
      setError(sessionError.message || 'Não foi possível consultar a sessão.');
      setAuthReady(true);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY' || recoveryInUrl()) setPasswordSetupRequired(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady) return undefined;
    if (!session?.user) {
      setProfile(null);
      setError('');
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setProfile(null);
    setError('');
    supabase
      .from('profiles')
      .select('id, email, display_name, role, active')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data, error: profileError }) => {
        if (!active) return;
        if (profileError) setError(profileError.message);
        setProfile(data);
        setLoading(false);
      })
      .catch((profileError) => {
        if (!active) return;
        setError(profileError.message || 'Não foi possível carregar o perfil.');
        setProfile(null);
        setLoading(false);
      });

    return () => { active = false; };
  }, [authReady, session?.user?.id]);

  const signIn = async (email, password) => {
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
  };

  const signOut = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;
  };

  const resetPassword = async (email) => {
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (resetError) throw resetError;
  };

  const updatePassword = async (password) => {
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) throw updateError;
    setPasswordSetupRequired(false);
    window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
  };

  return {
    session,
    profile,
    loading,
    error,
    passwordSetupRequired,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
  };
}
