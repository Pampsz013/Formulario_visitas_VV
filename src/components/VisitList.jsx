import { useState } from 'react';
import { Button, Card } from './ui.jsx';

const fmt = (d) => (d ? d.split('-').reverse().join('/') : '—');

export default function VisitList({ visits, currentUserId, isAdmin, onReport, onEdit, onRemove }) {
  const [confirm, setConfirm] = useState(null);
  const visibleVisits = isAdmin ? visits : visits.filter((visit) => visit.ownerId === currentUserId);
  if (!visibleVisits.length) return <Card>Nenhuma visita salva ainda.</Card>;
  return visibleVisits.map((v) => (
    <Card className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center" key={`${v.ownerId}:${v.id}`}>
      <div className="min-w-0">
        <h2 className="font-[var(--font-heading)] text-xl font-bold">{v.data.unidade || 'Sem nome'}</h2>
        <p className="text-sm text-slate-400">
          {fmt(v.data.data)} · {v.data.tecnico || '—'} · {v.data.pendencias || v.data.pend ? 'Com pendências' : v.data.sit || 'Ordem de serviço'}
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button variant="primary" className="w-full sm:w-auto" onClick={() => onReport(v)}>Relatório</Button>
        {v.ownerId === currentUserId && (
          <>
            <Button className="w-full sm:w-auto" onClick={() => onEdit(v)}>Editar</Button>
            <Button variant="danger" className="w-full sm:w-auto" onClick={() => (confirm === `${v.ownerId}:${v.id}` ? (onRemove(v.id, v.ownerId), setConfirm(null)) : setConfirm(`${v.ownerId}:${v.id}`))}>
              {confirm === `${v.ownerId}:${v.id}` ? 'Confirmar?' : 'Excluir'}
            </Button>
          </>
        )}
      </div>
    </Card>
  ));
}
