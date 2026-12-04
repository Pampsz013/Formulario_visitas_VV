import { SECTIONS, HEADER, CLOSING } from '../config/schema.js';
import { Button, Card, CardTitle, Hint } from './ui.jsx';

const fields = [...HEADER, ...CLOSING].map((f) => f.key).concat('assNome');

export default function TemplateEditor({ template, onChange, onReset, onPreview }) {
  const format = /<\/?[a-z][^>]*>/i.test(template) ? 'HTML avançado' : 'Markdown';
  const load = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) onChange(await file.text());
  };
  return (
    <Card>
      <CardTitle>Modelo do relatório</CardTitle>
      <Hint>
        Formato atual: <b>{format}</b>. Use Markdown para alterações rápidas ou HTML quando precisar de layout avançado.
      </Hint>
      <details>
        <summary className="mt-3 cursor-pointer text-sm font-semibold text-emerald-400">Exemplo rápido de Markdown</summary>
        <pre className="mt-2 overflow-auto rounded-lg border border-slate-700 bg-[#0f1715] p-3 text-sm text-slate-300">
          {'# Título\n'}{'## Subtítulo\n'}{'- **Campo:** {{tecnico}}\n'}{'Texto em **negrito**\n'}{'{{secoes}}\n'}{'{{assinatura}}'}
        </pre>
      </details>
      <textarea
        className="mt-3 min-h-72 w-full resize-y rounded-xl border-2 border-emerald-900/60 bg-slate-950 p-3 font-mono text-[13px] leading-5 text-slate-100"
        value={template}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        rows={18}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" onClick={onPreview}>Pré-visualizar</Button>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-600 bg-[#1d2a26] px-4 py-2 font-semibold text-slate-200">
          Carregar arquivo
          <input type="file" accept=".html,.htm,.md,.txt" hidden onChange={load} />
        </label>
        <Button onClick={onReset}>Restaurar padrão</Button>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">Marcadores disponíveis</summary>
        <ul className="mt-2 space-y-1 text-sm text-slate-500">
          <li>Campos gerais: {fields.map((k) => `{{${k}}}`).join(' ')}</li>
          <li>Seção completa: {SECTIONS.map((s) => `{{secao:${s.id}}}`).join(' ')} ou todas com {'{{secoes}}'}</li>
          <li>Campo de equipamento: {'{{comp.func}}'}, {'{{imp.sn}}'}, {'{{net.tipo}}'}… (formato {'{{id.campo}}'})</li>
          <li>Fotos: {SECTIONS.map((s) => `{{fotos:${s.id}}}`).join(' ')} {'{{fotos:pend}}'}</li>
          <li>Assinaturas: {'{{assinatura_tecnico}}'} {'{{assinatura_responsavel}}'} (compatibilidade: {'{{assinatura}}'})</li>
        </ul>
      </details>
    </Card>
  );
}
