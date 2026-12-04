import { SECTIONS } from '../config/schema.js';
import { safeImg } from './image.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmtDate = (d) => (d ? d.split('-').reverse().join('/') : '');
const table = (rows) =>
  `<table>${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b) || '—'}</td></tr>`).join('')}</table>`;
const observationBox = (text, label = 'Observações') =>
  text?.trim()
    ? `<div class="observation-box"><div class="observation-title"><strong>${esc(label).toUpperCase()}</strong></div><div class="observation-text">${esc(text)}</div></div>`
    : '';
const photos = (list = []) => {
  const imgs = list.map(safeImg).filter(Boolean);
  return imgs.length ? `<div class="g">${imgs.map((s) => `<img src="${s}" alt="">`).join('')}</div>` : '';
};

// Remove scripts e atributos de evento do modelo.
const sanitize = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

const inlineMarkdown = (text) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');

const markdownToHtml = (markdown) => {
  const lines = markdown.split(/\r?\n/);
  const out = [];
  let paragraph = [];
  let list = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    out.push(`<p>${paragraph.map(inlineMarkdown).join('<br>')}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (!list.length) return;
    out.push(`<ul>${list.map((item) => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`);
    list = [];
  };

  lines.forEach((line) => {
    const heading = line.match(/^(#{1,2})\s+(.+)$/);
    const bullet = line.match(/^-\s+(.+)$/);
    const standaloneToken = line.trim().match(/^\uE000\d+\uE001$/);
    if (!line.trim()) {
      flushParagraph();
      flushList();
    } else if (standaloneToken) {
      flushParagraph();
      flushList();
      out.push(line.trim());
    } else if (heading) {
      flushParagraph();
      flushList();
      out.push(`<h${heading[1].length}>${inlineMarkdown(heading[2])}</h${heading[1].length}>`);
    } else if (bullet) {
      flushParagraph();
      list.push(bullet[1]);
    } else {
      flushList();
      paragraph.push(line);
    }
  });
  flushParagraph();
  flushList();
  return out.join('\n');
};

export function sectionHtml(sec, visit) {
  const d = visit.data;
  const has = d[`${sec.id}.has`];
  const title = `<h2>${esc(sec.title)}</h2>`;
  if (has !== 'Sim') return title + `<p>${has === 'Não' ? 'A unidade não possui.' : 'Não informado.'}</p>`;
  let h = title + table(sec.fields.map((fl) => [fl.label, d[`${sec.id}.${fl.key}`]]));
  if (d[`${sec.id}.obs`]) h += observationBox(d[`${sec.id}.obs`]);
  return h + photos(visit.photos?.[sec.id]);
}

// Marcadores: {{campo}}, {{id.campo}}, {{secao:id}}, {{secoes}}, {{fotos:id}},
// {{assinatura}}, {{assinatura_tecnico}}, {{assinatura_responsavel}}
export function renderTemplate(template, visit) {
  const d = visit.data;
  const replacements = [];
  const markedTemplate = template.replace(/\{\{\s*([\w.:]+)\s*\}\}/g, (_, tag) => {
    const signatureHtml = (signature, label) => {
      const s = safeImg(signature);
      return s ? `<img class="sig" src="${s}" alt="${esc(label)}">` : `<p>Sem assinatura ${esc(label)}.</p>`;
    };
    let value;
    if (tag === 'secoes') value = SECTIONS.map((s) => sectionHtml(s, visit)).join('');
    else if (tag === 'assinatura_tecnico') value = signatureHtml(visit.signatureTecnico, 'do técnico');
    else if (tag === 'assinatura_responsavel') value = signatureHtml(visit.signatureResponsavel || visit.signature, 'do responsável');
    else if (tag === 'assinatura') {
      value = `<div class="sig-grid">
        <div>
          <p><b>Técnico responsável</b></p>
          ${signatureHtml(visit.signatureTecnico, 'do técnico')}
          <p class="sig-name">${esc(d.tecnico) || 'Não informado'}</p>
        </div>
        <div>
          <p><b>Responsável da unidade</b></p>
          ${signatureHtml(visit.signatureResponsavel || visit.signature, 'do responsável')}
          <p class="sig-name">${esc(d.assNome) || 'Não informado'}</p>
        </div>
      </div>`;
    } else if (tag.startsWith('secao:')) {
      const sec = SECTIONS.find((x) => x.id === tag.slice(6));
      value = sec ? sectionHtml(sec, visit) : '';
    } else if (tag.startsWith('fotos:')) value = photos(visit.photos?.[tag.slice(6)]);
    else if (tag === 'data') value = esc(fmtDate(d.data));
    else if (tag === 'obsg') value = observationBox(d.obsg, 'Observações gerais');
    else value = esc(d[tag]);

    const token = `\uE000${replacements.length}\uE001`;
    replacements.push(value);
    return token;
  });

  const restore = (html) => replacements.reduce(
    (result, value, index) => result.split(`\uE000${index}\uE001`).join(value),
    html,
  );
  const isHtmlTemplate = /<\/?[a-z][^>]*>/i.test(template);
  const rendered = isHtmlTemplate ? markedTemplate : markdownToHtml(markedTemplate);
  return sanitize(restore(rendered));
}

export const REPORT_CSS = `.rp{background:#fff;color:#111;max-width:820px;margin:0 auto;padding:22px;font:14px/1.45 Barlow,Arial,sans-serif}
.rp h1{font:700 26px "Barlow Condensed",Arial Narrow,sans-serif;margin:0}
.rp h2{font:700 18px "Barlow Condensed",Arial Narrow,sans-serif;margin:18px 0 6px;border-bottom:2px solid #15803d;padding-bottom:2px}
.rp .sub{color:#555;margin:2px 0 10px}.rp table{width:100%;border-collapse:collapse}
.rp td{border:1px solid #cfd6dd;padding:5px 8px;vertical-align:top}.rp td:first-child{width:42%;background:#f1f4f7;font-weight:600}
.rp .g{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.rp .g img{width:150px;height:150px;object-fit:cover;border:1px solid #cfd6dd}
.rp .sig{display:block;width:100%;max-width:150px;height:50px;object-fit:contain;margin:0 auto;border-bottom:1px solid #111}
.rp .sig-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.rp .sig-grid>div{border:1.5px solid #aeb8c2;border-radius:10px;padding:7px 10px;text-align:center}
.rp .sig-grid p{margin:0 0 6px}
.rp .sig-name{min-height:18px;margin:2px 0 0;font-size:12px;font-weight:700}
.rp .observation-box{width:100%;box-sizing:border-box;break-inside:avoid;margin:10px 0;padding:0;border:1.5px solid #9ba7b3;border-radius:8px;background:#fff;overflow:hidden}
.rp .observation-title{padding:7px 10px;border-bottom:1.5px solid #9ba7b3;background:#eef3f6;color:#111;font-size:14px;text-align:left}
.rp .observation-title strong{font-weight:800}
.rp .observation-text{min-height:34px;padding:9px 10px;white-space:pre-wrap;overflow-wrap:anywhere}
.rp h1,.rp h2,.rp .sig-grid,.rp .observation-box,.rp .g{break-after:avoid;break-inside:avoid-page}
.rp table{break-inside:auto}.rp tr{break-inside:avoid;break-after:auto}`;

export function downloadReport(html, name) {
  const doc = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Relatório</title><style>@page{size:A4 portrait;margin:12mm 10mm 16mm}body{margin:0;background:#fff}${REPORT_CSS}.rp{max-width:none;width:auto;margin:0;padding:0}</style><div class="rp">${html}</div></html>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([doc], { type: 'text/html' }));
  a.download = `${name}.html`;
  a.click();
  URL.revokeObjectURL(a.href);
}
