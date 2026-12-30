import { lazy, Suspense, useEffect, useState } from 'react';
import VisitForm from './components/VisitForm.jsx';
import VisitList from './components/VisitList.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import PasswordSetup from './components/PasswordSetup.jsx';
import { useVisits } from './hooks/useVisits.js';
import { useTechnicalReportSummary, useTechnicalReports } from './hooks/useTechnicalReports.js';
import { useAuth } from './hooks/useAuth.js';
import { isSupabaseConfigured } from './lib/supabase.js';
import { newVisit } from './lib/visit.js';
import { newTechnicalReport } from './lib/technicalReport.js';
import { Button } from './components/ui.jsx';

const ReportView = lazy(() => import('./components/ReportView.jsx'));
const Dashboard = lazy(() => import('./components/Dashboard.jsx'));
const AdminUsers = lazy(() => import('./components/AdminUsers.jsx'));
const TechnicalReportForm = lazy(() => import('./components/TechnicalReportForm.jsx'));
const TechnicalReportList = lazy(() => import('./components/TechnicalReportList.jsx'));
const TechnicalReportView = lazy(() => import('./components/TechnicalReportView.jsx'));

const TABS = [
  ['new', 'Visita Preventiva'],
  ['saved', 'Visitas salvas'],
  ['technical', 'Relatórios técnicos'],
  ['dashboard', 'Dashboard'],
];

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
  const [tab, setTab] = useState('new');
  const { visits, save, remove, hydrate: hydrateVisit, error: visitsError } = useVisits(tab === 'saved' || tab === 'dashboard');
  const isAdmin = auth.profile.role === 'admin';
  const hasAdminPrivileges = isAdmin || auth.profile.role === 'manager';
  const [menuOpen, setMenuOpen] = useState(false);
  const [visit, setVisit] = useState(newVisit);
  const [report, setReport] = useState(null);
  const [technicalReport, setTechnicalReport] = useState(() => newTechnicalReport(auth.profile));
  const [editingTechnicalReport, setEditingTechnicalReport] = useState(false);
  const [selectedTechnicalReport, setSelectedTechnicalReport] = useState(null);
  const [toast, setToast] = useState('');
  const {
    reports: technicalReports,
    save: saveTechnicalReport,
    remove: removeTechnicalReport,
    hydrate: hydrateTechnicalReport,
    approve: approveTechnicalReport,
    requestChanges: requestTechnicalReportChanges,
    error: technicalReportsError,
    loading: technicalReportsLoading,
  } = useTechnicalReports(tab === 'technical', hasAdminPrivileges);
  const technicalReportOverview = useTechnicalReportSummary(tab === 'dashboard');

  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 3200); };
  const tabs = isAdmin ? [...TABS, ['admin', 'Logins']] : TABS;
  const currentTabLabel = tabs.find(([id]) => id === tab)?.[1] || 'Ordem de Serviço';
  const sectionFallback = <p role="status" className="p-4 text-center text-slate-400">Carregando seção…</p>;

  const handleOpenVisit = async (savedVisit, shouldEdit = false) => {
    try {
      const hydratedVisit = await hydrateVisit(savedVisit);
      if (shouldEdit) {
        setVisit(hydratedVisit);
        setTab('new');
        window.scrollTo(0, 0);
      } else {
        setReport(hydratedVisit);
      }
    } catch (error) {
      say(`Não foi possível carregar as imagens da visita: ${error.message}`);
    }
  };

  const handleOpenTechnicalReport = async (savedReport, shouldEdit = false) => {
    try {
      const hydratedReport = await hydrateTechnicalReport(savedReport);
      if (shouldEdit) {
        setTechnicalReport(hydratedReport);
        setEditingTechnicalReport(true);
        window.scrollTo(0, 0);
      } else {
        setSelectedTechnicalReport(hydratedReport);
      }
    } catch (error) {
      say(`Não foi possível carregar os anexos do relatório técnico: ${error.message}`);
    }
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const handleSave = async () => {
    const visitToSave = {
      ...visit,
      data: {
        ...visit.data,
        unidade: String(visit.data.unidade || '').trim().toLocaleUpperCase('pt-BR'),
        tecnico: String(visit.data.tecnico || '').trim().toLocaleUpperCase('pt-BR'),
      },
    };
    const { unidade, tecnico } = visitToSave.data;
    const responsavelUnidade = visitToSave.data.responsavelUnidade || visitToSave.data.assNome || visitToSave.data.acomp;
    if (!unidade || !tecnico || !responsavelUnidade) {
      return say('Preencha unidade, técnico e responsável da unidade.');
    }
    const assinaturaTecnico = visitToSave.signatureTecnico;
    const assinaturaResponsavel = visitToSave.signatureResponsavel || visitToSave.signature;
    if (!assinaturaTecnico) return say('A assinatura do técnico é necessária.');
    if (!assinaturaResponsavel) return say('A assinatura do responsável da unidade é necessária.');
    try {
      await save(visitToSave);
      say('Ordem de serviço salva.');
      setReport(visitToSave);
      setVisit(newVisit());
      window.scrollTo(0, 0);
    } catch (error) {
      say(`Não foi possível salvar a visita: ${error.message}`);
    }
  };

  const handleApproveTechnicalReport = async (savedReport, signature) => {
    try {
      await approveTechnicalReport(savedReport.id, savedReport.ownerId, signature);
      setSelectedTechnicalReport({
        ...savedReport,
        status: 'approved',
        approvalFeedback: '',
        approvedAt: Date.now(),
        approvedByName: auth.profile.display_name || auth.profile.email,
        managerSignature: signature,
      });
      say('Relatório aprovado e finalizado.');
    } catch (error) {
      say(`Não foi possível aprovar o relatório: ${error.message}`);
    }
  };

  const handleRequestTechnicalReportChanges = async (savedReport, feedback) => {
    try {
      await requestTechnicalReportChanges(savedReport.id, savedReport.ownerId, feedback);
      setSelectedTechnicalReport({
        ...savedReport,
        status: 'changes_requested',
        approvalFeedback: feedback.trim(),
        updatedAt: Date.now(),
      });
      say('Relatório devolvido com as alterações solicitadas.');
    } catch (error) {
      say(`Não foi possível devolver o relatório: ${error.message}`);
    }
  };

  const handleSaveTechnicalReport = async () => {
    const isResubmission = technicalReport.status === 'changes_requested';
    const reportToSave = {
      ...technicalReport,
      ownerId: auth.profile.id,
      data: {
        ...technicalReport.data,
        unidade: String(technicalReport.data.unidade || '').trim(),
        responsavelTecnico: String(technicalReport.data.responsavelTecnico || '').trim(),
      },
    };
    if (!reportToSave.data.unidade || !reportToSave.data.data || !reportToSave.data.responsavelTecnico) {
      return say('Preencha unidade, data e responsável técnico.');
    }
    try {
      await saveTechnicalReport(reportToSave);
      const savedReport = {
        ...reportToSave,
        status: 'pending',
        approvalFeedback: '',
        ownerName: auth.profile.display_name || auth.profile.email,
      };
      say(isResubmission ? 'Relatório reenviado para aprovação.' : 'Relatório enviado para aprovação.');
      setSelectedTechnicalReport(savedReport);
      setTechnicalReport(newTechnicalReport(auth.profile));
      setEditingTechnicalReport(false);
      window.scrollTo(0, 0);
    } catch (error) {
      say(`Não foi possível salvar o relatório técnico: ${error.message}`);
    }
  };

  const handleRemoveTechnicalReport = async (id, ownerId) => {
    try {
      await removeTechnicalReport(id, ownerId);
      if (selectedTechnicalReport?.id === id && selectedTechnicalReport.ownerId === ownerId) {
        setSelectedTechnicalReport(null);
      }
      say('Relatório técnico excluído.');
    } catch (error) {
      say(`Não foi possível excluir o relatório técnico: ${error.message}`);
    }
  };

  const handleSignOut = async () => {
    try { await auth.signOut(); } catch (error) { say(`Não foi possível sair: ${error.message}`); }
  };

  return (
    <div className="min-h-screen">
      {menuOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-800 bg-[#101816] px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-[calc(16px+env(safe-area-inset-top))] transition-transform duration-200 md:w-64 md:translate-x-0 ${
        menuOpen ? 'translate-x-0' : '-translate-x-full'
      }`} aria-label="Navegação principal">
        <div className="mb-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 font-bold tracking-wide text-white">VV</span>
            <div>
              <p className="font-[var(--font-heading)] text-xl font-bold text-slate-100">DTI Infra 🦊</p>
              <p className="text-center text-xs uppercase tracking-[0.16em] text-slate-400">VV Refeições</p>
            </div>
          </div>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 text-slate-300 md:hidden"
            aria-label="Fechar menu"
            onClick={() => setMenuOpen(false)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav className="space-y-1" aria-label="Seções">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              className={`flex min-h-12 w-full items-center rounded-xl px-3 text-left font-semibold transition ${
                tab === id
                  ? 'border border-emerald-800/80 bg-emerald-950/60 text-emerald-200'
                  : 'border border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
              onClick={() => {
                setTab(id);
                setMenuOpen(false);
              }}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-800 pt-4">
          <p className="text-xs leading-relaxed text-slate-500">Sistema de visitas técnicas<br />DTI VV Refeições - Suporte e Infraestrutura</p>
        </div>
      </aside>

      <div className="min-w-0 md:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0b1110]/95 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="mx-auto flex min-h-14 max-w-[1600px] items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 text-slate-200 md:hidden"
                aria-label="Abrir menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-[var(--font-heading)] text-xl font-bold text-slate-100 sm:text-2xl">{currentTabLabel}</h1>
                <p className="hidden text-xs text-slate-500 sm:block">DTI VV Refeições</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden max-w-48 truncate text-sm text-slate-400 lg:block">
                {auth.profile.display_name || auth.profile.email}
              </span>
              <Button className="min-h-10 px-3 py-1.5 text-sm" onClick={handleSignOut}>Sair</Button>
            </div>
          </div>
        </header>

        <main className={`mx-auto w-full px-3 pb-20 pt-4 sm:px-6 sm:pt-6 lg:px-8 ${
          tab === 'dashboard' ? 'max-w-[1600px]' : 'max-w-5xl'
        }`}>
          {visitsError && <p role="alert" className="mb-3 rounded-xl bg-red-950 p-3 text-sm text-red-200">{visitsError}</p>}
          {tab === 'technical' && technicalReportsError && (
            <p role="alert" className="mb-3 rounded-xl bg-red-950 p-3 text-sm text-red-200">{technicalReportsError}</p>
          )}
          {tab === 'new' && <VisitForm visit={visit} onChange={setVisit} onSave={handleSave} />}
          {tab === 'saved' && (
            <VisitList
              visits={visits}
              currentUserId={auth.profile.id}
              isAdmin={hasAdminPrivileges}
              onReport={(savedVisit) => handleOpenVisit(savedVisit)}
              onEdit={(savedVisit) => handleOpenVisit(savedVisit, true)}
              onRemove={async (id, ownerId) => {
                try { await remove(id, ownerId); } catch (error) { say(`Não foi possível excluir a visita: ${error.message}`); }
              }}
            />
          )}
          {tab === 'technical' && (
            <Suspense fallback={sectionFallback}>
              {editingTechnicalReport ? (
                <TechnicalReportForm
                  report={technicalReport}
                  onChange={setTechnicalReport}
                  onSave={handleSaveTechnicalReport}
                  onCancel={() => {
                    setTechnicalReport(newTechnicalReport(auth.profile));
                    setEditingTechnicalReport(false);
                  }}
                  onError={say}
                />
              ) : (
                <>
                  <div className="mb-3 flex justify-end">
                    <Button
                      variant="primary"
                      onClick={() => {
                        setTechnicalReport(newTechnicalReport(auth.profile));
                        setEditingTechnicalReport(true);
                      }}
                    >
                      Novo relatório técnico
                    </Button>
                  </div>
                  <TechnicalReportList
                    reports={technicalReports}
                    currentUserId={auth.profile.id}
                    isAdmin={hasAdminPrivileges}
                    loading={technicalReportsLoading}
                    onReport={(savedReport) => handleOpenTechnicalReport(savedReport)}
                    onEdit={(savedReport) => handleOpenTechnicalReport(savedReport, true)}
                    onRemove={handleRemoveTechnicalReport}
                  />
                </>
              )}
            </Suspense>
          )}
          {tab === 'dashboard' && (
            <Suspense fallback={sectionFallback}>
              <Dashboard
                visits={visits}
                technicalReportSummary={technicalReportOverview.summary}
                technicalReportSummaryLoading={technicalReportOverview.loading}
                technicalReportSummaryError={technicalReportOverview.error}
                isAdmin={hasAdminPrivileges}
              />
            </Suspense>
          )}
          {tab === 'admin' && isAdmin && (
            <Suspense fallback={sectionFallback}>
              <AdminUsers currentUserId={auth.profile.id} accessToken={auth.session.access_token} />
            </Suspense>
          )}
        </main>
      </div>

      {report && (
        <Suspense fallback={sectionFallback}>
          <ReportView visit={report} onClose={() => setReport(null)} />
        </Suspense>
      )}
      {selectedTechnicalReport && (
        <Suspense fallback={sectionFallback}>
          <TechnicalReportView
            report={selectedTechnicalReport}
            isAdmin={hasAdminPrivileges}
            onClose={() => setSelectedTechnicalReport(null)}
            onApprove={handleApproveTechnicalReport}
            onRequestChanges={handleRequestTechnicalReportChanges}
          />
        </Suspense>
      )}
      {toast && (
        <div className="fixed bottom-[calc(84px+env(safe-area-inset-bottom))] left-1/2 z-[60] max-w-[90%] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg md:bottom-5">
          {toast}
        </div>
      )}
    </div>
  );
}
