import { renderTemplate, downloadReport } from '../lib/report.js';
import { Button } from './ui.jsx';

export default function ReportView({ visit, template, onClose }) {
  const html = renderTemplate(template, visit);
  const name = `relatorio-${(visit.data.unidade || 'visita').replace(/[^\w-]+/g, '_')}-${visit.data.data || ''}`;
  return (
    <div id="rv">
      <div className="print-hidden mx-auto mb-2.5 flex max-w-[820px] flex-wrap gap-2">
        <Button onClick={onClose}>Fechar</Button>
        <Button variant="primary" onClick={() => downloadReport(html, name)}>Baixar relatório</Button>
        <Button onClick={() => window.print()}>Imprimir / PDF</Button>
      </div>
      <div className="rp" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
