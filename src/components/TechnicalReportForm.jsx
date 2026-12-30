import SignaturePad from './SignaturePad.jsx';
import { shrinkImage } from '../lib/image.js';
import { Button, Card, CardTitle } from './ui.jsx';

function TextInput({ label, value = '', onChange, type = 'text', required = false }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      <input
        className="min-h-11 w-full rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
        type={type}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TextArea({ label, value = '', onChange }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      <textarea
        className="min-h-28 w-full resize-y rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export default function TechnicalReportForm({ report, onChange, onSave, onCancel, onError }) {
  const { data } = report;
  const setField = (key, value) => onChange({ ...report, data: { ...data, [key]: value } });
  const procedures = Array.isArray(data.procedures) ? data.procedures : [];
  const attachments = Array.isArray(data.attachments) ? data.attachments : [];

  const addAttachments = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.some((file) => !file.type.startsWith('image/'))) {
      throw new Error('Os anexos devem ser imagens.');
    }
    const added = [];
    for (const file of files) {
      const image = await shrinkImage(file);
      if (!image) throw new Error(`Não foi possível carregar a imagem ${file.name}.`);
      added.push({ image, description: '' });
    }
    setField('attachments', [...attachments, ...added]);
  };

  const updateAttachment = (index, key, value) => {
    setField('attachments', attachments.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [key]: value } : item
    )));
  };

  return (
    <>
      <form onSubmit={(event) => event.preventDefault()} autoComplete="off">
        <Card>
          <CardTitle>Dados da visita técnica</CardTitle>
          <div className="grid gap-3 md:grid-cols-2">
            <TextInput label="Unidade" value={data.unidade} required onChange={(value) => setField('unidade', value)} />
            <TextInput label="Data" type="date" value={data.data} required onChange={(value) => setField('data', value)} />
            <TextInput label="Equipamento" value={data.equipamento} onChange={(value) => setField('equipamento', value)} />
            <TextInput label="Chamado" value={data.chamado} onChange={(value) => setField('chamado', value)} />
            <TextInput label="Hora de entrada" type="time" value={data.horaEntrada} onChange={(value) => setField('horaEntrada', value)} />
            <TextInput label="Hora de saída" type="time" value={data.horaSaida} onChange={(value) => setField('horaSaida', value)} />
            <TextInput label="Responsável técnico" value={data.responsavelTecnico} required onChange={(value) => setField('responsavelTecnico', value)} />
          </div>
        </Card>

        <Card>
          <CardTitle>Causa e descrição do serviço</CardTitle>
          <div className="space-y-3">
            <TextArea label="Causa" value={data.causa} onChange={(value) => setField('causa', value)} />
            <TextArea label="Descrição do serviço" value={data.descricaoServico} onChange={(value) => setField('descricaoServico', value)} />
          </div>
        </Card>

        <Card>
          <CardTitle>Procedimentos realizados</CardTitle>
          <div className="space-y-3">
            {procedures.map((procedure, index) => (
              <div className="flex items-start gap-2" key={`procedure-${index}`}>
                <span aria-hidden="true" className="pt-3 text-slate-400">•</span>
                <textarea
                  aria-label={`Procedimento ${index + 1}`}
                  className="min-h-20 w-full resize-y rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
                  value={procedure}
                  onChange={(event) => setField('procedures', procedures.map((item, itemIndex) => (
                    itemIndex === index ? event.target.value : item
                  )))}
                />
                <Button
                  aria-label={`Remover procedimento ${index + 1}`}
                  className="px-3"
                  onClick={() => setField('procedures', procedures.filter((_, itemIndex) => itemIndex !== index))}
                >
                  Remover
                </Button>
              </div>
            ))}
            <Button onClick={() => setField('procedures', [...procedures, ''])}>Adicionar procedimento</Button>
          </div>
        </Card>

        <Card>
          <CardTitle>Observações e resultados</CardTitle>
          <div className="space-y-3">
            <TextArea label="Observações" value={data.observacoes} onChange={(value) => setField('observacoes', value)} />
            <TextArea label="Resultados" value={data.resultados} onChange={(value) => setField('resultados', value)} />
          </div>
        </Card>

        <Card>
          <CardTitle>Anexos</CardTitle>
          <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-600 bg-[#1d2a26] px-4 py-2 font-semibold text-slate-200">
            Adicionar imagens
            <input type="file" accept="image/*" multiple hidden onChange={(event) => {
              addAttachments(event).catch((error) => onError(error.message));
            }} />
          </label>
          <div className="mt-3 space-y-3">
            {attachments.map((attachment, index) => (
              <div className="grid gap-3 rounded-xl border border-slate-700 p-3 sm:grid-cols-[6rem_1fr_auto]" key={`attachment-${index}`}>
                <img className="h-24 w-24 rounded-lg object-cover" src={attachment.image} alt={`Anexo ${index + 1}`} />
                <label className="block">
                  <span className="mb-1 block text-sm text-slate-400">Descrição da imagem</span>
                  <textarea
                    className="min-h-20 w-full resize-y rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
                    value={attachment.description}
                    onChange={(event) => updateAttachment(index, 'description', event.target.value)}
                  />
                </label>
                <Button variant="danger" onClick={() => setField('attachments', attachments.filter((_, itemIndex) => itemIndex !== index))}>
                  Remover
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle>Assinaturas</CardTitle>
          <div className="max-w-xl">
            <TextInput label="Nome do responsável" value={data.assinanteResponsavel} onChange={(value) => setField('assinanteResponsavel', value)} />
            <SignaturePad
              id="sig-tecnico-responsavel"
              label="Assinatura do responsável"
              value={report.signatureResponsavel}
              onChange={(value) => onChange({ ...report, signatureResponsavel: value })}
            />
          </div>
          <p className="mt-2 text-sm text-slate-400">A assinatura da gerência será registrada por um administrador ao aprovar o relatório.</p>
        </Card>
      </form>
      <div className="sticky bottom-0 z-20 flex gap-2 bg-[#0b1110]/95 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2 backdrop-blur">
        <Button variant="primary" className="w-full text-lg" onClick={onSave}>Salvar relatório técnico</Button>
        <Button className="shrink-0" onClick={onCancel}>Cancelar</Button>
      </div>
    </>
  );
}
