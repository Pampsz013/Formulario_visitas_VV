import { CHECKLIST_SECTIONS, PROCEDURES } from '../config/schema.js';
import { safeImg } from './image.js';

export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));

const date = (value) => (value ? String(value).split('-').reverse().join('/') : '');
const text = (value) => {
  const content = String(value ?? '').trim();
  return content ? esc(content).replace(/\r?\n/g, '<br>') : '&nbsp;';
};

const heading = (number, title) =>
  `<h2><span>${number}.</span> ${esc(title)}</h2>`;

const header = (page) => `
  <header class="report-header">
    <div class="brand">
      <div class="brand-name"><span>vv</span> refeições</div>
      <div class="brand-tagline">A refeição caseira da sua empresa</div>
    </div>
    <div class="report-title">
      <strong>Ordem de Serviço</strong>
      <span>Manutenção Corretiva Preventiva T.I</span>
    </div>
    <div class="report-meta">
      <div>Cód.: <strong>FOR_TI_05</strong></div>
      <div>Revisão: 01</div>
      <div>Aprovação: 19/02/2026</div>
      <strong>Página ${page} de 4</strong>
    </div>
  </header>`;

const page = (number, content) =>
  `<article class="report-page">${header(number)}${content}</article>`;

const inventoryRows = (visit) => {
  const data = visit.data || {};
  const rows = Array.isArray(data.inventario)
    ? data.inventario.filter((item) => item && Object.values(item).some((value) => String(value || '').trim()))
    : [];
  if (data['comp.has'] === 'Sim') {
    rows.push({
      tipo: data['comp.tipo'] || 'PC / Notebook',
      patrimonio: data['comp.ident'],
      marcaModelo: '',
      numeroSerie: '',
      localSetor: data.setor,
      ip: '',
      status: data['comp.func'],
      acaoObs: [data['comp.esp'], data['comp.obs']].filter(Boolean).join(' — '),
    });
  }
  if (data['imp.has'] === 'Sim') {
    rows.push({
      tipo: 'Impressora',
      patrimonio: '',
      marcaModelo: data['imp.mod'],
      numeroSerie: data['imp.sn'],
      localSetor: data.setor,
      ip: '',
      status: data['imp.impr'],
      acaoObs: [data['imp.scan'], data['imp.com'], data['imp.toner'], data['imp.obs']].filter(Boolean).join(' — '),
    });
  }
  return rows;
};

const statusFromLegacy = (value) => {
  if (['Sim', 'OK'].includes(value)) return 'OK';
  if (value === 'Não possui') return 'N/A';
  if (['Não', 'Atenção', 'Falha', 'Desatualizado', 'Necessita reparo', 'Necessita troca', 'Necessita upgrade'].includes(value)) {
    return 'Pendente';
  }
  return '';
};

const legacyValues = (data, sectionId, itemId) => {
  const fields = {
    satisfacao: { appInstalado: 'psq.app' },
    sistemas: { windows: 'comp.av' },
    rede: { internet: 'net.func', wifi: 'net.wifi' },
    cftv: { dvr: 'cftv.grav', cameras: 'cftv.img', acessoRemoto: 'cftv.rem' },
    telefonia: { find: 'cel.find', linhas: 'cel.linha', emailsTi: 'cel.email' },
    dispositivosMoveis: { notebooks: 'comp.func' },
  };
  const key = fields[sectionId]?.[itemId];
  if (sectionId === 'rede' && itemId === 'switches' && data['rack.has'] === 'Sim') {
    return {
      status: statusFromLegacy(data['rack.org']),
      observacoes: [
        data['rack.org'] && `Rack organizado: ${data['rack.org']}`,
        data['rack.cab'] && `Cabos: ${data['rack.cab']}`,
        data['rack.ele'] && `Ligação elétrica: ${data['rack.ele']}`,
        data['rack.obs'],
      ].filter(Boolean).join(' | '),
    };
  }
  if (!key) return {};
  const notes = data[`${key.split('.')[0]}.obs`];
  return { status: statusFromLegacy(data[key]), observacoes: notes || '' };
};

const checklistItem = (item, value = {}) => `
  <tr>
    <td class="check-description">
      <strong>${esc(item.label)}</strong>
      <span>${esc(item.description)}</span>
    </td>
    ${['OK', 'N/A', 'Pendente'].map((status) => `
      <td class="check-cell" aria-label="${status}">
        <span class="checkbox">${value.status === status ? '&#10003;' : ''}</span>
      </td>`).join('')}
    <td class="check-notes">${text(value.observacoes)}</td>
  </tr>`;

const checklistTable = (section, visit, itemIndexes) => {
  const values = visit.data?.checklists?.[section.id] || {};
  const items = itemIndexes.map((index) => section.items[index]);
  return `
    ${heading(section.number, section.title)}
    <table class="checklist-table">
      <thead><tr>
        <th>Item / Verificação</th><th>OK</th><th>N/A</th><th>Pendente</th><th>Observações / Ações</th>
      </tr></thead>
      <tbody>${items.map((item) => checklistItem(item, values[item.id] || legacyValues(visit.data || {}, section.id, item.id))).join('')}</tbody>
    </table>`;
};

const checklistSection = (section, visit) =>
  checklistTable(section, visit, section.items.map((_, index) => index));

const inventoryTable = (visit) => {
  const rows = inventoryRows(visit);
  while (rows.length < 8) rows.push({});
  return `
    ${heading(3, 'LEVANTAMENTO DE PATRIMÔNIO — INVENTÁRIO NA VISITA')}
    <table class="inventory-table">
      <thead><tr>
        <th>Tipo</th><th>ID Patrimônio</th><th>Marca / Modelo</th><th>Nº Série</th>
        <th>Local / Setor</th><th>IP</th><th>Status</th><th>Ação / Obs.</th>
      </tr></thead>
      <tbody>${rows.map((item) => `<tr>
        <td>${text(item.tipo)}</td><td>${text(item.patrimonio || item.idPatrimonio)}</td>
        <td>${text(item.marcaModelo)}</td><td>${text(item.numeroSerie)}</td>
        <td>${text(item.localSetor)}</td><td>${text(item.ip)}</td>
        <td>${text(item.status)}</td><td>${text(item.acaoObs)}</td>
      </tr>`).join('')}</tbody>
    </table>`;
};

const visitDetails = (visit) => {
  const data = visit.data || {};
  return `
    ${heading(1, 'DADOS DA VISITA')}
    <table class="visit-table">
      <tbody>
        <tr><th>Unidade / Setor</th><td colspan="3">${text(data.unidade)}</td></tr>
        <tr><th>Endereço</th><td colspan="3">${text(data.endereco)}</td></tr>
        <tr><th>Data</th><td>${text(date(data.data))}</td><th>Hora início / fim</th><td>${text([data.horaInicio || data.chegada, data.horaFim || data.saida].filter(Boolean).join(' / '))}</td></tr>
        <tr><th>Técnico</th><td>${text(data.tecnico)}</td><th>Responsável unidade</th><td>${text(data.responsavelUnidade || data.assNome || data.acomp)}</td></tr>
      </tbody>
    </table>`;
};

const identification = () => `
  ${heading(2, 'PADRÃO DE IDENTIFICAÇÃO DE PATRIMÔNIO')}
  <table class="reference-table">
    <tbody>
      <tr><th colspan="3">Referência de codificação dos equipamentos:</th></tr>
      <tr><td>PC / Notebook: CO-XXX</td><td>Impressora: IM-XXX</td><td>Nobreak: NB-XXX</td></tr>
      <tr><td>Switch: SW-XXX</td><td>Servidor: SV-XXX</td><td>AP / Roteador: AP-XXX</td></tr>
    </tbody>
  </table>`;

const pendingRows = (value, count, offset = 0) => {
  const lines = String(value || '').split(/\r?\n/);
  const rowCount = offset ? Math.max(count, lines.length - offset) : count;
  return Array.from({ length: rowCount }, (_, index) =>
    `<tr><td>${text(lines[index + offset] || '')}</td></tr>`).join('');
};

const pendingSection = (visit, continuation = false) => {
  const data = visit.data || {};
  const notes = [
    data.pendencias,
    data.pend,
    data.obsg,
    data.corr && `Pendência corrigida: ${data.corr}`,
    data.motivo && `Motivo: ${data.motivo}`,
    data.sit && `Situação da unidade: ${data.sit}`,
    data.subst && `Necessita substituição de equipamento: ${data.subst}`,
    data.substEq && `Equipamento para substituição: ${data.substEq}`,
  ].filter(Boolean).join('\n');
  return `
    ${!continuation ? heading(10, 'PENDÊNCIAS, AÇÕES CORRETIVAS E RECOMENDAÇÕES') : ''}
    <table class="pending-table"><tbody>${pendingRows(notes, 3, continuation ? 3 : 0)}</tbody></table>`;
};

const procedures = () => `
  ${heading(11, 'PROCEDIMENTOS E PRAZOS — REFERÊNCIA')}
  <table class="reference-table">
    <tbody>
      <tr><th>Prazos e procedimentos padrão:</th></tr>
      ${PROCEDURES.map((procedure) => `<tr><td>${esc(procedure)}</td></tr>`).join('')}
    </tbody>
  </table>`;

const signatureImage = (signature, label) => {
  const image = safeImg(signature);
  return image
    ? `<img class="signature-image" src="${image}" alt="Assinatura ${esc(label)}">`
    : '<div class="signature-line"></div>';
};

const signatures = (visit) => {
  const data = visit.data || {};
  return `
    ${heading(12, 'APROVAÇÃO E ASSINATURAS')}
    <div class="signature-grid">
      <section>
        <strong>Técnico Responsável</strong>
        <p>Nome: ${text(data.tecnico)}</p>
        ${signatureImage(visit.signatureTecnico, 'do técnico')}
        <p>Assinatura:</p>
        <p>Data: ${text(date(data.dataAssinaturaTecnico))}</p>
      </section>
      <section>
        <strong>Responsável da Unidade</strong>
        <p>Nome: ${text(data.responsavelUnidade || data.assNome || data.acomp)}</p>
        ${signatureImage(visit.signatureResponsavel || visit.signature, 'do responsável da unidade')}
        <p>Assinatura:</p>
        <p>Data: ${text(date(data.dataAssinaturaResponsavel))}</p>
      </section>
    </div>`;
};

export function renderReport(visit) {
  const satisfaction = CHECKLIST_SECTIONS[0];
  const remainingSatisfaction = { ...satisfaction, items: satisfaction.items.slice(1) };
  const page1 = visitDetails(visit)
    + identification()
    + inventoryTable(visit)
    + checklistTable(satisfaction, visit, [0]);
  const page2 = checklistTable(remainingSatisfaction, visit, remainingSatisfaction.items.map((_, index) => index))
    + checklistSection(CHECKLIST_SECTIONS[1], visit)
    + checklistSection(CHECKLIST_SECTIONS[2], visit);
  const page3 = checklistSection(CHECKLIST_SECTIONS[3], visit)
    + checklistSection(CHECKLIST_SECTIONS[4], visit)
    + checklistSection(CHECKLIST_SECTIONS[5], visit)
    + pendingSection(visit);
  const page4 = pendingSection(visit, true) + procedures() + signatures(visit);
  return [page(1, page1), page(2, page2), page(3, page3), page(4, page4)].join('');
}

export const REPORT_CSS = `
  *{box-sizing:border-box}
  .rp{color:#111;background:#fff;font:12px/1.35 Arial,Helvetica,sans-serif}
  .report-page{position:relative;width:100%;max-width:820px;min-height:1080px;margin:0 auto 18px;padding:14px;background:#fff;break-after:page;page-break-after:always}
  .report-page:last-child{break-after:auto;page-break-after:auto}
  .report-header{display:grid;grid-template-columns:30% 45% 25%;min-height:88px;margin-bottom:28px;border:2px solid #111;color:#111}
  .brand,.report-title,.report-meta{display:flex;flex-direction:column;justify-content:center;padding:8px}
  .brand{align-items:center;border-right:2px solid #111}
  .brand-name{font-size:25px;font-weight:800;letter-spacing:-1.3px;color:#183f34;white-space:nowrap}
  .brand-name span{color:#92bd35;font-size:31px}
  .brand-tagline{margin-top:5px;font-size:9px;color:#183f34;text-align:center}
  .report-title{align-items:center;border-right:2px solid #111;text-align:center;font-size:17px;font-weight:700}
  .report-title span{margin-top:3px}
  .report-meta{justify-content:center;font-size:12px;line-height:1.55}
  .report-meta strong:last-child{font-weight:800}
  .rp h2{margin:18px 0 12px;padding:9px 12px;background:#1e3d6d;color:#fff;font-size:16px;line-height:1.2;font-weight:700}
  .rp table{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 18px}
  .rp th,.rp td{border:1px solid #c7d0dc;padding:5px 6px;vertical-align:middle;overflow-wrap:anywhere}
  .visit-table th{width:14%;background:#f2f4f8;color:#26436d;text-align:left}
  .visit-table td{width:36%;height:34px}
  .technical-details-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:18px}
  .technical-details-grid table{margin:0}
  .technical-details-table th{width:38%;background:#f2f4f8;color:#26436d;text-align:left}
  .technical-details-table td{height:34px}
  .reference-table th{background:#d7e5f7;color:#26436d;text-align:left}
  .reference-table td{height:30px}
  .inventory-table th,.checklist-table thead th{background:#3264a1;color:#fff;text-align:center;font-weight:700}
  .inventory-table{font-size:9px}
  .inventory-table th,.inventory-table td{padding:5px 3px;text-align:center}
  .inventory-table th:nth-child(1){width:11%}.inventory-table th:nth-child(2){width:12%}
  .inventory-table th:nth-child(3){width:14%}.inventory-table th:nth-child(4){width:11%}
  .inventory-table th:nth-child(5){width:14%}.inventory-table th:nth-child(6){width:8%}
  .inventory-table th:nth-child(7){width:11%}.inventory-table th:nth-child(8){width:19%}
  .inventory-table tbody tr{height:26px}
  .checklist-table{font-size:10px}
  .checklist-table th:first-child{width:44%}.checklist-table th:nth-child(2),
  .checklist-table th:nth-child(3),.checklist-table th:nth-child(4){width:10%}
  .checklist-table th:last-child{width:26%}
  .checklist-table tbody tr:nth-child(even),.pending-table tbody tr:nth-child(even){background:#edf3fb}
  .checklist-table td{height:34px}
  .check-description strong,.check-description span{display:block}
  .check-description strong{font-size:10px}
  .check-description span{margin-top:2px;color:#667085;font-size:9px;line-height:1.2}
  .check-cell{text-align:center}
  .checkbox{display:inline-flex;width:13px;height:13px;align-items:center;justify-content:center;border:1px solid #111;font-size:12px;font-weight:700;line-height:1}
  .check-notes{white-space:normal}
  .pending-table td{height:36px}
  .signature-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .signature-grid section{min-height:154px;border:1px solid #c7d0dc;background:#f2f4f8;padding:10px 12px}
  .signature-grid section>strong{display:block;margin-bottom:10px;color:#26436d;font-size:13px}
  .signature-grid p{min-height:19px;margin:6px 0}
  .signature-image{display:block;width:100%;height:34px;object-fit:contain;object-position:left center;border-bottom:1px solid #111}
  .signature-line{height:34px;border-bottom:1px solid #111}
  .technical-copy{min-height:48px;padding:8px 10px;border:1px solid #c7d0dc;overflow-wrap:anywhere}
  .technical-copy ul{margin:0;padding-left:24px;list-style:disc}
  .technical-copy li{margin:4px 0}
  .technical-attachments{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .technical-attachments figure{margin:0;border:1px solid #c7d0dc;padding:8px;break-inside:avoid}
  .technical-attachments img{display:block;width:100%;max-height:260px;object-fit:contain}
  .technical-attachments figcaption{padding-top:6px;overflow-wrap:anywhere;font-weight:700;text-align:center}
  @media screen{.report-page{box-shadow:0 2px 18px #0002}}
  @media print{
    @page{size:A4 portrait;margin:12mm 10mm 16mm}
    .rp{width:auto;margin:0;padding:0}
    .report-page{width:auto;max-width:none;min-height:269mm;margin:0;padding:0;box-shadow:none}
    .rp h2,.report-header,.signature-grid,.reference-table,.pending-table{break-inside:avoid;break-after:avoid}
    .rp table{break-inside:auto}
    .rp tr{break-inside:avoid;break-after:auto}
    .rp th,.rp td,.report-header,.rp h2{print-color-adjust:exact;-webkit-print-color-adjust:exact}
  }
`;

export function downloadReport(html, name, title = 'Ordem de Serviço') {
  const documentHtml = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4 portrait;margin:12mm 10mm 16mm}body{margin:0;background:#fff}${REPORT_CSS}</style></head><body><main class="rp">${html}</main></body></html>`;
  const url = URL.createObjectURL(new Blob([documentHtml], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.html`;
  link.click();
  URL.revokeObjectURL(url);
}
