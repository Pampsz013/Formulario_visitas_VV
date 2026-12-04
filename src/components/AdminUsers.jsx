import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { Button, Card, CardTitle } from './ui.jsx';

export default function AdminUsers({ currentUserId }) {
  const [users, setUsers] = useState([]);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('profiles')
      .select('id, email, display_name, role, active, created_at')
      .order('created_at', { ascending: true });
    if (loadError) {
      setError(loadError.message);
      return;
    }
    setUsers(data);
    setError('');
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const invite = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const { error: inviteError } = await supabase.functions.invoke('invite-user', {
      body: { email: email.trim(), display_name: displayName.trim() },
    });
    setBusy(false);
    if (inviteError) {
      setError(inviteError.message || 'Não foi possível enviar o convite.');
      return;
    }
    setEmail('');
    setDisplayName('');
    setNotice('Convite enviado por e-mail.');
    await reload();
  };

  const updateUser = async (user, changes) => {
    setError('');
    setNotice('');
    const { error: updateError } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', user.id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setNotice(`Permissões atualizadas para ${user.email}.`);
    await reload();
  };

  return (
    <div className="space-y-3">
      <Card>
        <CardTitle>Convidar técnico</CardTitle>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={invite}>
          <label className="text-sm font-semibold text-slate-200">
            Nome
            <input
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              autoComplete="name"
            />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            E-mail
            <input
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </label>
          <Button type="submit" variant="primary" className="md:col-span-2" disabled={busy}>
            {busy ? 'Enviando…' : 'Enviar convite'}
          </Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Usuários e permissões</CardTitle>
        {error && <p role="alert" className="mb-3 text-sm text-red-300">{error}</p>}
        {notice && <p role="status" className="mb-3 text-sm text-emerald-300">{notice}</p>}
        <div className="space-y-2">
          {users.map((user) => (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700 p-3" key={user.id}>
              <div className="min-w-0">
                <p className="break-all font-semibold text-slate-100">{user.display_name || user.email}</p>
                {user.display_name && <p className="break-all text-sm text-slate-400">{user.email}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Função de ${user.email}`}
                  className="min-h-10 rounded-lg border border-slate-600 bg-slate-950 px-2 text-slate-100"
                  value={user.role}
                  disabled={user.id === currentUserId}
                  onChange={(event) => updateUser(user, { role: event.target.value })}
                >
                  <option value="technician">Técnico</option>
                  <option value="admin">Administrador</option>
                </select>
                <Button
                  variant={user.active ? 'secondary' : 'danger'}
                  disabled={user.id === currentUserId}
                  onClick={() => updateUser(user, { active: !user.active })}
                >
                  {user.active ? 'Ativo' : 'Desativado'}
                </Button>
              </div>
            </div>
          ))}
          {!users.length && !error && <p className="text-sm text-slate-400">Carregando usuários…</p>}
        </div>
      </Card>
    </div>
  );
}
