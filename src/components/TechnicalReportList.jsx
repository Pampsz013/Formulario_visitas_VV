import { useState } from 'react';
import { Button, Card } from './ui.jsx';

const formatDate = (value) => (value ? value.split('-').reverse().join('/') : '—');
const statusLabel = {
  pending: 'Aguardando aprovação',
  changes_requested: 'Ajustes solicitados',
  approved: 'Aprovado / Finalizado',
};

export default function TechnicalReportList({ reports, currentUserId, isAdmin, loading, onReport, onEdit, onRemove }) {
  const [confirm, setConfirm] = useState(null);
  const visibleReports = isAdmin ? reports : reports.filter((report) => report.ownerId === currentUserId);
  if (loading) return <Card>Carregando relatórios técnicos…</Card>;
  if (!visibleReports.length) return <Card>Nenhum relatório de visita técnica salvo ainda.</Card>;

  return visibleReports.map((report) => (
    <Card className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center" key={`${report.ownerId}:${report.id}`}>
      <div className="min-w-0">
        <h2 className="font-[var(--font-heading)] text-xl font-bold">{report.data.unidade || 'Unidade sem nome'}</h2>
        <p className="text-sm text-slate-400">
          {formatDate(report.data.data)} · {report.data.equipamento || 'Equipamento não informado'} · {report.data.responsavelTecnico || '—'}
        </p>
        <p className={`mt-1 text-sm font-semibold ${report.status === 'approved' ? 'text-emerald-300' : report.status === 'changes_requested' ? 'text-amber-300' : 'text-blue-300'}`}>
          {statusLabel[report.status] || statusLabel.pending}
        </p>
        {report.status === 'changes_requested' && report.approvalFeedback && (
          <p className="mt-1 text-sm text-amber-100">Pendências: {report.approvalFeedback}</p>
        )}
        {isAdmin && <p className="mt-1 text-xs text-slate-500">Criado por: {report.ownerName || 'Técnico'}</p>}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button variant="primary" className="w-full sm:w-auto" onClick={() => onReport(report)}>Relatório</Button>
        {report.ownerId === currentUserId && report.status === 'changes_requested' && (
          <Button className="w-full sm:w-auto" onClick={() => onEdit(report)}>Corrigir e reenviar</Button>
        )}
        {isAdmin && (
          <Button
            variant="danger"
            className="w-full sm:w-auto"
            onClick={() => {
              if (confirm === `${report.ownerId}:${report.id}`) {
                onRemove(report.id, report.ownerId);
                setConfirm(null);
              } else {
                setConfirm(`${report.ownerId}:${report.id}`);
              }
            }}
          >
            {confirm === `${report.ownerId}:${report.id}` ? 'Confirmar?' : 'Excluir'}
          </Button>
        )}
      </div>
    </Card>
  ));
}
