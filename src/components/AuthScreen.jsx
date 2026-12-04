import { useState } from 'react';
import { Button, Card, CardTitle } from './ui.jsx';

export default function AuthScreen({ onSignIn, onResetPassword }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await onSignIn(email.trim(), password);
    } catch (err) {
      setError(err.message || 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Informe seu e-mail para receber o link de definição de senha.');
      return;
    }
    setBusy(true);
    try {
      await onResetPassword(email.trim());
      setNotice('Se o endereço estiver cadastrado, você receberá um link para definir a senha.');
    } catch (err) {
      setError(err.message || 'Não foi possível solicitar a redefinição.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-3 pt-12">
      <header className="mb-5 text-center">
        <h1 className="font-[var(--font-heading)] text-3xl font-bold text-slate-100">Visita preventiva</h1>
        <small className="text-emerald-400">DTI VV REFEIÇÕES · acesso da equipe</small>
      </header>
      <Card>
        <CardTitle>Acessar conta</CardTitle>
        <form className="space-y-3" onSubmit={submit}>
          <label className="block text-sm font-semibold text-slate-200">
            E-mail
            <input
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-200">
            Senha
            <input
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
        <Button className="mt-2 w-full" disabled={busy} onClick={resetPassword}>Definir / recuperar senha</Button>
        <p className="mt-3 text-sm text-slate-400">As contas são criadas pelo administrador da equipe.</p>
      </Card>
    </main>
  );
}
