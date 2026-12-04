import { useState } from 'react';
import VisitForm from './components/VisitForm.jsx';
import VisitList from './components/VisitList.jsx';
import ReportView from './components/ReportView.jsx';
import TemplateEditor from './components/TemplateEditor.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import AdminUsers from './components/AdminUsers.jsx';
import PasswordSetup from './components/PasswordSetup.jsx';
import { useVisits } from './hooks/useVisits.js';
import { useTemplate } from './hooks/useTemplate.js';
import { useAuth } from './hooks/useAuth.js';
import { isSupabaseConfigured } from './lib/supabase.js';
import { newVisit } from './lib/visit.js';
import { Button } from './components/ui.jsx';

const TABS = [['new', 'Nova visita'], ['saved', 'Visitas salvas'], ['model', 'Modelo']];

export default function App() {
  const auth = useAuth();

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto max-w-xl px-3 pt-12">
        <section className="rounded-2xl border border-emerald-950/70 bg-[#15201d] p-5 text-slate-200">
          <h1 className="mb-2 text-2xl font-bold text-slate-100">Configuração do Supabase necessária</h1>
          <p>Crie um arquivo <code>.env.local</code> na raiz do projeto com:</p>
          <pre className="my-3 overflow-auto rounded-lg bg-slate-950 p-3 text-sm">
            VITE_SUPABASE_URL=https://ubhphfnwmoligplzvlul.supabase.co<br />
            VITE_SUPABASE_PUBLISHABLE_KEY=sua_chave_publicavel
          </pre>
          <p>Use a chave publishable/anon do projeto. Nunca coloque a chave <code>service_role</code> no frontend.</p>
          <p className="mt-2">Depois, reinicie o servidor de desenvolvimento.</p>
        </section>
      </main>
    );
  }

  if (auth.loading) return <p className="p-6 text-center text-slate-300">Carregando…</p>;
  if (!auth.session) return <AuthScreen onSignIn={auth.signIn} onResetPassword={auth.resetPassword} />;
  if (auth.passwordSetupRequired) return <PasswordSetup onUpdatePassword={auth.updatePassword} />;
  if (auth.error) {
    return (
      <main className="mx-auto max-w-xl px-3 pt-12">
        <section role="alert" className="rounded-2xl border border-red-900 bg-[#15201d] p-5 text-red-200">
          Não foi possível carregar o perfil: {auth.error}
          <Button className="mt-3 w-full" onClick={auth.signOut}>Sair</Button>
        </section>
      </main>
    );
  }
  if (!auth.profile || !auth.profile.active) {
    return (
      <main className="mx-auto max-w-xl px-3 pt-12">
        <section className="rounded-2xl border border-emerald-950/70 bg-[#15201d] p-5 text-slate-200">
          <p>Sua conta está desativada ou ainda não foi provisionada. Fale com o administrador da equipe.</p>
          <Button className="mt-3 w-full" onClick={auth.signOut}>Sair</Button>
        </section>
      </main>
    );
  }

  return <VisitApp auth={auth} />;
}

function VisitApp({ auth }) {
  const { visits, save, remove, error: visitsError } = useVisits();
  const { template, update, reset } = useTemplate();
  const [tab, setTab] = useState('new');
  const [visit, setVisit] = useState(newVisit);
  const [report, setReport] = useState(null);
  const [toast, setToast] = useState('');

  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 3200); };
  const tabs = auth.profile.role === 'admin' ? [...TABS, ['admin', 'Acessos']] : TABS;

  const handleSave = async () => {
    const { unidade, tecnico } = visit.data;
    if (!unidade || !tecnico) return say('Preencha unidade e técnico.');
    const assinaturaTecnico = visit.signatureTecnico;
    const assinaturaResponsavel = visit.signatureResponsavel || visit.signature;
    if (!assinaturaTecnico) return say('A assinatura do técnico é necessária.');
    if (!assinaturaResponsavel) return say('A assinatura do responsável da unidade é necessária.');
    try {
      await save(visit);
      say('Visita salva.');
      setReport(visit);
      setVisit(newVisit());
      window.scrollTo(0, 0);
    } catch (error) {
      say(`Não foi possível salvar a visita: ${error.message}`);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-3 pb-24 pt-[calc(16px+env(safe-area-inset-top))]">
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl font-bold text-slate-100">Visita preventiva</h1>
          <small className="text-emerald-400">DTI VV REFEIÇOES · {auth.profile.display_name || auth.profile.email}</small>
        </div>
        <Button onClick={async () => {
          try { await auth.signOut(); } catch (error) { say(`Não foi possível sair: ${error.message}`); }
        }}>Sair</Button>
      </header>
      {visitsError && <p role="alert" className="mb-3 rounded-xl bg-red-950 p-3 text-sm text-red-200">{visitsError}</p>}
      <nav className="mb-3 flex gap-2" aria-label="Seções">
        {tabs.map(([id, label]) => (
          <Button
            key={id}
            variant={tab === id ? 'primary' : 'secondary'}
            className="flex-1"
            onClick={() => setTab(id)}
          >
            {label}
          </Button>
        ))}
      </nav>

      {tab === 'new' && <VisitForm visit={visit} onChange={setVisit} onSave={handleSave} />}
      {tab === 'saved' && (
        <VisitList
          visits={visits}
          currentUserId={auth.profile.id}
          onReport={setReport}
          onEdit={(v) => { setVisit(v); setTab('new'); window.scrollTo(0, 0); }}
          onRemove={async (id, ownerId) => {
            try { await remove(id, ownerId); } catch (error) { say(`Não foi possível excluir a visita: ${error.message}`); }
          }}
        />
      )}
      {tab === 'model' && (
        <TemplateEditor
          template={template}
          onChange={update}
          onReset={reset}
          onPreview={() => setReport(visits[0] || visit)}
        />
      )}
      {tab === 'admin' && auth.profile.role === 'admin' && <AdminUsers currentUserId={auth.profile.id} />}

      {report && <ReportView visit={report} template={template} onClose={() => setReport(null)} />}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-[60] max-w-[90%] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </main>
  );
}
