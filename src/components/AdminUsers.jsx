import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { Button, Card, CardTitle } from './ui.jsx';

const getFunctionErrorMessage = async (functionError, fallback) => {
  const response = functionError?.context;
  if (response && typeof response.clone === 'function') {
    const body = await response.clone().json().catch(() => null);
    if (typeof body?.error === 'string') return body.error;
  }
  return functionError?.message || fallback;
};

export default function AdminUsers({ currentUserId, accessToken }) {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [editEmail, setEditEmail] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const invokeAdminFunction = (functionName, body) => {
    if (!accessToken) throw new Error('Sessão ausente. Faça login novamente para continuar.');
    return supabase.functions.invoke(functionName, {
      body,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  };

  const reload = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const { data, error: loadError } = await supabase
        .from('profiles')
        .select('id, email, display_name, role, active, created_at')
        .order('created_at', { ascending: true });
      if (loadError) throw loadError;
      setUsers(data || []);
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Não foi possível carregar as contas.');
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const startEditing = (user) => {
    setEditingUser(user);
    setEditEmail(user.email || '');
    setEditDisplayName(user.display_name || '');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setNotice('');
  };

  const cancelEditing = () => {
    setEditingUser(null);
    setNewPassword('');
    setConfirmPassword('');
    setError('');
  };

  const invite = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { error: inviteError } = await invokeAdminFunction('invite-user', {
        email: email.trim(),
        display_name: displayName.trim(),
      });
      if (inviteError) {
        setError(await getFunctionErrorMessage(inviteError, 'Não foi possível enviar o convite.'));
        return;
      }
      setEmail('');
      setDisplayName('');
      setNotice('Convite enviado por e-mail.');
      await reload();
    } catch (inviteError) {
      setError(inviteError.message || 'Não foi possível enviar o convite.');
    } finally {
      setBusy(false);
    }
  };

  const saveAccount = async (event) => {
    event.preventDefault();
    if (!editingUser) return;
    if ((newPassword || confirmPassword) && newPassword.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('As novas senhas não conferem.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { error: saveError } = await invokeAdminFunction('update-user', {
        user_id: editingUser.id,
        email: editEmail.trim(),
        display_name: editDisplayName.trim(),
        ...(newPassword ? { password: newPassword } : {}),
      });
      if (saveError) {
        setError(await getFunctionErrorMessage(saveError, 'Não foi possível atualizar a conta.'));
        return;
      }
      setNotice(`Dados da conta atualizados para ${editEmail.trim()}.`);
      setEditingUser(null);
      setNewPassword('');
      setConfirmPassword('');
      await reload();
    } catch (saveError) {
      setError(saveError.message || 'Não foi possível atualizar a conta.');
    } finally {
      setBusy(false);
    }
  };

  const updateUser = async (user, changes) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update(changes)
        .eq('id', user.id);
      if (updateError) throw updateError;
      setNotice(`Permissões atualizadas para ${user.email}.`);
      await reload();
    } catch (updateError) {
      setError(updateError.message || 'Não foi possível atualizar as permissões.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <Card>
        <CardTitle>Criar login por convite</CardTitle>
        <p className="mb-3 text-sm text-slate-400">A pessoa receberá um e-mail para ativar a conta e definir a própria senha.</p>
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
          <Button type="submit" variant="primary" className="w-full md:col-span-2" disabled={busy}>
            {busy ? 'Enviando…' : 'Enviar convite'}
          </Button>
        </form>
      </Card>

      <Card>
        <CardTitle>Contas e permissões</CardTitle>
        {error && <p role="alert" className="mb-3 text-sm text-red-300">{error}</p>}
        {notice && <p role="status" className="mb-3 text-sm text-emerald-300">{notice}</p>}
        {editingUser && (
          <form className="mb-4 space-y-3 rounded-xl border border-emerald-900/70 bg-[#101816] p-3 sm:p-4" onSubmit={saveAccount}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-100">Editar conta</h3>
                <p className="text-sm text-slate-400">{editingUser.display_name || editingUser.email}</p>
              </div>
              <Button type="button" className="min-h-10 px-3 py-1.5 text-sm" onClick={cancelEditing} disabled={busy}>
                Cancelar
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-200">
                Nome de exibição
                <input
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
                  value={editDisplayName}
                  onChange={(event) => setEditDisplayName(event.target.value)}
                  autoComplete="name"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-200">
                E-mail de login
                <input
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
                  type="email"
                  required
                  value={editEmail}
                  onChange={(event) => setEditEmail(event.target.value)}
                  autoComplete="email"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-200 sm:col-span-2">
                Nova senha
                <input
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                <span className="mt-1 block font-normal text-slate-400">Deixe em branco para manter a senha atual. Mínimo de 8 caracteres.</span>
              </label>
              <label className="block text-sm font-semibold text-slate-200 sm:col-span-2">
                Confirmar nova senha
                <input
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </label>
            </div>
            <p className="text-xs text-slate-500">A alteração do e-mail é aplicada diretamente ao login da conta.</p>
            <Button type="submit" variant="primary" className="w-full sm:w-auto" disabled={busy}>
              {busy ? 'Salvando…' : 'Salvar dados da conta'}
            </Button>
          </form>
        )}
        <div className="space-y-2">
          {users.map((user) => (
            <div className="flex flex-col gap-3 rounded-xl border border-slate-700 p-3 sm:flex-row sm:items-center sm:justify-between" key={user.id}>
              <div className="min-w-0">
                <p className="break-all font-semibold text-slate-100">{user.display_name || user.email}</p>
                {user.display_name && <p className="break-all text-sm text-slate-400">{user.email}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Função de ${user.email}`}
                  className="min-h-10 rounded-lg border border-slate-600 bg-slate-950 px-2 text-slate-100"
                  value={user.role}
                  disabled={user.id === currentUserId || busy}
                  onChange={(event) => updateUser(user, { role: event.target.value })}
                >
                  <option value="technician">Técnico</option>
                  <option value="manager">Gerente</option>
                  <option value="admin">Administrador</option>
                </select>
                <Button
                  variant={user.active ? 'secondary' : 'danger'}
                  disabled={user.id === currentUserId || busy}
                  onClick={() => updateUser(user, { active: !user.active })}
                >
                  {user.active ? 'Ativo' : 'Desativado'}
                </Button>
                <Button
                  className="w-full sm:w-auto"
                  disabled={busy}
                  onClick={() => startEditing(user)}
                >
                  Editar conta
                </Button>
              </div>
            </div>
          ))}
          {loadingUsers && <p className="text-sm text-slate-400">Carregando contas…</p>}
          {!loadingUsers && !users.length && !error && <p className="text-sm text-slate-400">Nenhuma conta cadastrada.</p>}
        </div>
      </Card>
    </div>
  );
}
