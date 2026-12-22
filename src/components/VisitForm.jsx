import { CHECKLIST_SECTIONS, CHECKLIST_STATUSES, INVENTORY_TYPES, PROCEDURES } from '../config/schema.js';
import SignaturePad from './SignaturePad.jsx';
import { Button, Card, CardTitle } from './ui.jsx';

const blankInventoryItem = () => ({
  tipo: '',
  patrimonio: '',
  marcaModelo: '',
  numeroSerie: '',
  localSetor: '',
  ip: '',
  status: '',
  acaoObs: '',
});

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

function ChecklistSection({ section, values = {}, onChange }) {
  return (
    <Card>
      <CardTitle>{section.number}. {section.title}</CardTitle>
      <div className="space-y-3">
        {section.items.map((item) => {
          const value = values[item.id] || {};
          return (
            <div className="rounded-xl border border-slate-700 p-3" key={item.id}>
              <strong className="block text-slate-100">{item.label}</strong>
              <span className="mt-1 block text-sm text-slate-400">{item.description}</span>
              <div className="my-2 flex flex-wrap gap-2" role="group" aria-label={`Status: ${item.label}`}>
                {CHECKLIST_STATUSES.map((status) => (
                  <button
                    type="button"
                    key={status}
                    aria-pressed={value.status === status}
                    className={`min-h-10 rounded-xl border px-3 py-2 text-sm font-medium ${
                      value.status === status
                        ? 'border-blue-500 bg-blue-700 text-white'
                        : 'border-slate-600 bg-[#1d2a26] text-slate-200'
                    }`}
                    onClick={() => onChange(item.id, 'status', value.status === status ? '' : status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="mb-1 block text-sm text-slate-400">Observações / Ações</span>
                <textarea
                  className="min-h-16 w-full resize-y rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
                  value={value.observacoes || ''}
                  onChange={(event) => onChange(item.id, 'observacoes', event.target.value)}
                />
              </label>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function VisitForm({ visit, onChange, onSave }) {
  const { data } = visit;
  const setField = (key, value) => onChange({ ...visit, data: { ...data, [key]: value } });
  const inventory = Array.isArray(data.inventario) ? data.inventario : [];

  const setChecklistValue = (sectionId, itemId, key, value) => {
    const section = data.checklists?.[sectionId] || {};
    const item = section[itemId] || {};
    setField('checklists', {
      ...data.checklists,
      [sectionId]: {
        ...section,
        [itemId]: { ...item, [key]: value },
      },
    });
  };

  const setInventoryValue = (index, key, value) => {
    const next = inventory.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [key]: value } : item
    ));
    setField('inventario', next);
  };

  const setSignature = (key, value) => onChange({ ...visit, [key]: value });
  const responsibleName = data.responsavelUnidade || data.assNome || data.acomp || '';

  return (
    <>
      <form onSubmit={(event) => event.preventDefault()} autoComplete="off">
        <Card>
          <CardTitle>1. Dados da visita</CardTitle>
          <div className="grid gap-3 md:grid-cols-2">
            <TextInput label="Unidade / Setor" value={data.unidade || ''} required onChange={(value) => setField('unidade', value)} />
            <TextInput label="Endereço" value={data.endereco || ''} onChange={(value) => setField('endereco', value)} />
            <TextInput label="Data" type="date" value={data.data || ''} onChange={(value) => setField('data', value)} />
            <div className="grid grid-cols-2 gap-3">
              <TextInput label="Hora início" type="time" value={data.horaInicio || data.chegada || ''} onChange={(value) => setField('horaInicio', value)} />
              <TextInput label="Hora fim" type="time" value={data.horaFim || data.saida || ''} onChange={(value) => setField('horaFim', value)} />
            </div>
            <TextInput label="Técnico responsável" value={data.tecnico || ''} required onChange={(value) => setField('tecnico', value)} />
            <TextInput label="Responsável da unidade" value={responsibleName} required onChange={(value) => setField('responsavelUnidade', value)} />
          </div>
        </Card>

        <Card>
          <CardTitle>2. Padrão de identificação de patrimônio</CardTitle>
          <div className="rounded-lg border border-blue-900 bg-blue-50 text-slate-900">
            <strong className="block border-b border-blue-900 bg-blue-100 px-3 py-2 text-blue-950">
              Referência de codificação dos equipamentos:
            </strong>
            <p className="border-b border-slate-300 px-3 py-2">
              PC / Notebook: CO-XXX&nbsp; | &nbsp;Impressora: IM-XXX&nbsp; | &nbsp;Nobreak: NB-XXX
            </p>
            <p className="px-3 py-2">
              Switch: SW-XXX&nbsp; | &nbsp;Servidor: SV-XXX&nbsp; | &nbsp;AP / Roteador: AP-XXX
            </p>
          </div>
        </Card>

        <Card>
          <CardTitle>3. Levantamento de patrimônio — inventário na visita</CardTitle>
          <div className="space-y-3">
            {inventory.map((item, index) => (
              <div className="rounded-xl border border-slate-700 p-3" key={`inventory-${index}`}>
                <div className="mb-2 flex items-center justify-between">
                  <strong className="text-slate-200">Equipamento {index + 1}</strong>
                  <Button
                    type="button"
                    className="min-h-9 px-3 py-1 text-sm"
                    onClick={() => setField('inventario', inventory.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    Remover
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-sm text-slate-400">Tipo</span>
                    <select
                      className="min-h-11 w-full rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
                      value={item.tipo || ''}
                      onChange={(event) => setInventoryValue(index, 'tipo', event.target.value)}
                    >
                      <option value="">Selecione</option>
                      {INVENTORY_TYPES.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </label>
                  <TextInput label="ID Patrimônio" value={item.patrimonio || ''} onChange={(value) => setInventoryValue(index, 'patrimonio', value)} />
                  <TextInput label="Marca / Modelo" value={item.marcaModelo || ''} onChange={(value) => setInventoryValue(index, 'marcaModelo', value)} />
                  <TextInput label="Nº Série" value={item.numeroSerie || ''} onChange={(value) => setInventoryValue(index, 'numeroSerie', value)} />
                  <TextInput label="Local / Setor" value={item.localSetor || ''} onChange={(value) => setInventoryValue(index, 'localSetor', value)} />
                  <TextInput label="IP" value={item.ip || ''} onChange={(value) => setInventoryValue(index, 'ip', value)} />
                  <TextInput label="Status" value={item.status || ''} onChange={(value) => setInventoryValue(index, 'status', value)} />
                  <TextInput label="Ação / Observações" value={item.acaoObs || ''} onChange={(value) => setInventoryValue(index, 'acaoObs', value)} />
                </div>
              </div>
            ))}
            <Button type="button" onClick={() => setField('inventario', [...inventory, blankInventoryItem()])}>
              Adicionar equipamento
            </Button>
          </div>
        </Card>

        {CHECKLIST_SECTIONS.map((section) => (
          <ChecklistSection
            key={section.id}
            section={section}
            values={data.checklists?.[section.id]}
            onChange={(itemId, key, value) => setChecklistValue(section.id, itemId, key, value)}
          />
        ))}

        <Card>
          <CardTitle>10. Pendências, ações corretivas e recomendações</CardTitle>
          <label className="block">
            <span className="mb-1 block text-sm text-slate-400">Descreva as pendências, ações corretivas e recomendações</span>
            <textarea
              className="min-h-40 w-full resize-y rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100"
              value={data.pendencias || data.pend || ''}
              onChange={(event) => setField('pendencias', event.target.value)}
            />
          </label>
        </Card>

        <Card>
          <CardTitle>11. Procedimentos e prazos — referência</CardTitle>
          <div className="rounded-lg border border-slate-600 bg-white text-slate-900">
            <strong className="block border-b border-blue-900 bg-blue-100 px-3 py-2 text-blue-950">
              Prazos e procedimentos padrão:
            </strong>
            {PROCEDURES.map((procedure) => (
              <p className="border-b border-slate-300 px-3 py-2 last:border-b-0" key={procedure}>{procedure}</p>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle>12. Aprovação e assinaturas</CardTitle>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="mb-2 font-semibold text-slate-200">Técnico Responsável</h3>
              <TextInput label="Nome" value={data.tecnico || ''} onChange={(value) => setField('tecnico', value)} />
              <TextInput label="Data" type="date" value={data.dataAssinaturaTecnico || ''} onChange={(value) => setField('dataAssinaturaTecnico', value)} />
              <SignaturePad
                id="sig-tecnico"
                label="Assinatura"
                value={visit.signatureTecnico}
                onChange={(value) => setSignature('signatureTecnico', value)}
              />
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-slate-200">Responsável da Unidade</h3>
              <TextInput label="Nome" value={responsibleName} onChange={(value) => setField('responsavelUnidade', value)} />
              <TextInput label="Data" type="date" value={data.dataAssinaturaResponsavel || ''} onChange={(value) => setField('dataAssinaturaResponsavel', value)} />
              <SignaturePad
                id="sig-responsavel"
                label="Assinatura"
                value={visit.signatureResponsavel || visit.signature}
                onChange={(value) => onChange({ ...visit, signatureResponsavel: value, signature: value })}
              />
            </div>
          </div>
        </Card>
      </form>
      <div className="sticky bottom-0 z-20 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2">
        <Button variant="primary" className="w-full text-lg" onClick={onSave}>Salvar ordem de serviço</Button>
      </div>
    </>
  );
}
