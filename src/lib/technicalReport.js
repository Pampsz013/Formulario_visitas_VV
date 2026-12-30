import { esc } from './report.js';
import { safeImg } from './image.js';

export function newTechnicalReport(profile) {
  const today = new Date();
  const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  return {
    id: crypto.randomUUID(),
    ownerId: profile.id,
    createdAt: Date.now(),
    status: 'pending',
    data: {
      unidade: '',
      data: localDate,
      equipamento: '',
      horaEntrada: '',
      chamado: '',
      horaSaida: '',
      responsavelTecnico: profile.display_name || '',
      causa: '',
      descricaoServico: '',
      procedures: [],
      observacoes: '',
      resultados: '',
      attachments: [],
      assinanteResponsavel: '',
    },
    signatureResponsavel: '',
  };
}

const date = (value) => (value ? String(value).split('-').reverse().join('/') : '');
const approvalDate = (value) => (value ? new Date(value).toLocaleDateString('pt-BR') : '—');
const text = (value) => {
  const content = String(value ?? '').trim();
  return content ? esc(content).replace(/\r?\n/g, '<br>') : '&nbsp;';
};

const detailRow = (label, value) =>
  `<tr><th>${esc(label)}</th><td>${text(value)}</td></tr>`;

const section = (title, content) => `<h2>${esc(title)}</h2>${content}`;
const statusLabel = {
  pending: 'Aguardando aprovação',
  changes_requested: 'Ajustes solicitados',
  approved: 'Aprovado / Finalizado',
};

const signature = (value, label) => {
  const image = safeImg(value);
  return image
    ? `<img class="signature-image" src="${image}" alt="Assinatura ${esc(label)}">`
    : '<div class="signature-line"></div>';
};

export function renderTechnicalReport(report) {
  const data = report.data || {};
  const procedures = Array.isArray(data.procedures) ? data.procedures.filter(Boolean) : [];
  const attachments = Array.isArray(data.attachments) ? data.attachments : [];
  const proceduresHtml = procedures.length
    ? `<ul>${procedures.map((item) => `<li>${text(item)}</li>`).join('')}</ul>`
    : '<p>&nbsp;</p>';
  const attachmentsHtml = attachments.length
    ? `<div class="technical-attachments">${attachments.map((item, index) => {
      const image = safeImg(item.image);
      return `<figure>${image ? `<img src="${image}" alt="Anexo ${index + 1}">` : ''}
        <figcaption>${text(item.description)}</figcaption></figure>`;
    }).join('')}</div>`
    : '<p>&nbsp;</p>';

  return `
    <article class="report-page">
      <header class="report-header">
        <div class="brand">
          <div class="brand-name"><span>vv</span> refeições</div>
          <div class="brand-tagline">A refeição caseira da sua empresa</div>
        </div>
        <div class="report-title">
          <strong>Relatório de Visita Técnica</strong>
          <span>TI</span>
        </div>
        <div class="report-meta">
          <div>Cód.: <strong>FOR_TI_XX</strong></div>
          <div>Revisão: 00</div>
          <div>Aprovação: ${approvalDate(report.approvedAt)}</div>
          <strong>${esc(statusLabel[report.status] || statusLabel.pending)}</strong>
        </div>
      </header>
      ${section('1. Dados da visita', `<div class="technical-details-grid">
        <table class="technical-details-table"><tbody>
          ${detailRow('Unidade', data.unidade)}
          ${detailRow('Equipamento', data.equipamento)}
          ${detailRow('Chamado', data.chamado)}
          ${detailRow('Técnico', data.responsavelTecnico)}
        </tbody></table>
        <table class="technical-details-table"><tbody>
          ${detailRow('Data', date(data.data))}
          ${detailRow('Hora de entrada', data.horaEntrada)}
          ${detailRow('Hora de saída', data.horaSaida)}
        </tbody></table>
      </div>`)}
      ${section('2. Causa', `<div class="technical-copy">${text(data.causa)}</div>`)}
      ${section('3. Descrição do serviço', `<div class="technical-copy">${text(data.descricaoServico)}</div>`)}
      ${section('4. Procedimentos realizados', `<div class="technical-copy">${proceduresHtml}</div>`)}
      ${section('5. Observações', `<div class="technical-copy">${text(data.observacoes)}</div>`)}
      ${section('6. Resultados', `<div class="technical-copy">${text(data.resultados)}</div>`)}
      ${section('7. Anexos', attachmentsHtml)}
      ${section('8. Assinaturas', `<div class="signature-grid">
        <section>
          <strong>Responsável</strong>
          <p>Nome: ${text(data.assinanteResponsavel)}</p>
          ${signature(report.signatureResponsavel, 'do responsável')}
          <p>Assinatura:</p>
        </section>
        <section>
          <strong>Gerência</strong>
          <p>Nome: ${text(report.approvedByName)}</p>
          ${signature(report.managerSignature, 'da gerência')}
          <p>Assinatura:</p>
        </section>
      </div>`)}
      ${report.status === 'changes_requested'
        ? section('Pendências para o reenvio', `<div class="technical-copy">${text(report.approvalFeedback)}</div>`)
        : ''}
    </article>`;
}
