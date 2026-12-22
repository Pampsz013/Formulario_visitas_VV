import { useState } from 'react';
import { Button, Card } from './ui.jsx';

const fmt = (d) => (d ? d.split('-').reverse().join('/') : '—');

export default function VisitList({ visits, currentUserId, onReport, onEdit, onRemove }) {
  const [confirm, setConfirm] = useState(null);
  if (!visits.length) return <Card>Nenhuma visita salva ainda.</Card>;
  return visits.map((v) => (
    <Card className="flex items-center justify-between gap-3" key={`${v.ownerId}:${v.id}`}>
      <div>
        <h2 className="font-[var(--font-heading)] text-xl font-bold">{v.data.unidade || 'Sem nome'}</h2>
        <p className="text-sm text-slate-400">
          {fmt(v.data.data)} · {v.data.tecnico || '—'} · {v.data.pendencias || v.data.pend ? 'Com pendências' : v.data.sit || 'Ordem de serviço'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => onReport(v)}>Relatório</Button>
        {v.ownerId === currentUserId && (
          <>
            <Button onClick={() => onEdit(v)}>Editar</Button>
            <Button variant="danger" onClick={() => (confirm === `${v.ownerId}:${v.id}` ? (onRemove(v.id, v.ownerId), setConfirm(null)) : setConfirm(`${v.ownerId}:${v.id}`))}>
              {confirm === `${v.ownerId}:${v.id}` ? 'Confirmar?' : 'Excluir'}
            </Button>
          </>
        )}
      </div>
    </Card>
  ));
}
