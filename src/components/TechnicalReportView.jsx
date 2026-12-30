import { useEffect, useState } from 'react';
import { renderTechnicalReport } from '../lib/technicalReport.js';
import { downloadReport } from '../lib/report.js';
import SignaturePad from './SignaturePad.jsx';
import { Button, Card, CardTitle } from './ui.jsx';

export default function TechnicalReportView({ report, isAdmin, onClose, onApprove, onRequestChanges }) {
  const [managerSignature, setManagerSignature] = useState('');
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    setManagerSignature('');
    setFeedback('');
  }, [report.id, report.updatedAt, report.status]);
  const html = renderTechnicalReport(report);
  const name = `FOR_TI_XX-${(report.data.unidade || 'visita').replace(/[^\w-]+/g, '_')}-${report.data.data || ''}`;
  return (
    <div id="rv">
      <div className="print-hidden mx-auto mb-2.5 flex max-w-[820px] flex-wrap gap-2">
        <Button onClick={onClose}>Fechar</Button>
        <Button variant="primary" onClick={() => downloadReport(html, name, 'Relatório de Visita Técnica')}>Baixar relatório</Button>
        <Button onClick={() => window.print()}>Imprimir / PDF</Button>
      </div>
      <div className="rp" dangerouslySetInnerHTML={{ __html: html }} />
      {isAdmin && report.status === 'pending' && (
        <Card className="print-hidden mx-auto max-w-[820px]">
          <CardTitle>Aprovação do gerente</CardTitle>
          <label className="mb-3 block">
            <span className="mb-1 block text-sm text-slate-400">Pendências ou alterações solicitadas</span>
            <textarea
              className="min-h-24 w-full resize-y rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
            />
          </label>
          <p className="mb-2 text-sm text-slate-400">Para aprovar e finalizar, registre a assinatura do gerente.</p>
          <SignaturePad
            id={`sig-gerencia-${report.id}`}
            label="Assinatura do gerente"
            value={managerSignature}
            onChange={setManagerSignature}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => onApprove(report, managerSignature)}
            >
              Aprovar e finalizar
            </Button>
            <Button
              variant="danger"
              onClick={() => onRequestChanges(report, feedback)}
            >
              Solicitar alterações
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
