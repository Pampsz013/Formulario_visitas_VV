import { useState } from 'react';
import { Button, Card, CardTitle } from './ui.jsx';

export default function PasswordSetup({ onUpdatePassword }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmation) {
      setError('As senhas não conferem.');
      return;
    }

    setBusy(true);
    try {
      await onUpdatePassword(password);
    } catch (err) {
      setError(err.message || 'Não foi possível atualizar a senha.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-3 pt-12">
      <Card>
        <CardTitle>Defina sua senha</CardTitle>
        <form className="space-y-3" onSubmit={submit}>
          <label className="block text-sm font-semibold text-slate-200">
            Nova senha
            <input
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-200">
            Confirmar senha
            <input
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </label>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar senha'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
