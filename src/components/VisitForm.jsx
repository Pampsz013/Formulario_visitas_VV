import { HEADER, SECTIONS, CLOSING } from '../config/schema.js';
import Field from './Field.jsx';
import EquipmentSection from './EquipmentSection.jsx';
import PhotoPicker from './PhotoPicker.jsx';
import SignaturePad from './SignaturePad.jsx';
import { Button, Card, CardTitle } from './ui.jsx';

export default function VisitForm({ visit, onChange, onSave }) {
  const { data, photos } = visit;
  const setField = (name, value) => onChange({ ...visit, data: { ...data, [name]: value } });
  const setPhotos = (key) => (list) => onChange({ ...visit, photos: { ...photos, [key]: list } });
  const visible = (fl) => !fl.showIf || data[fl.showIf.key] === fl.showIf.equals;
  const render = (fl) => <Field key={fl.key} field={fl} name={fl.key} value={data[fl.key]} onChange={setField} />;

  return (
    <>
      <form onSubmit={(e) => e.preventDefault()} autoComplete="off">
        <Card><CardTitle>Identificação</CardTitle>{HEADER.map(render)}</Card>
        {SECTIONS.map((s) => (
          <EquipmentSection key={s.id} section={s} data={data} photos={photos[s.id]} onField={setField} onPhotos={setPhotos(s.id)} />
        ))}
        <Card>
          <CardTitle>Pendências e encerramento</CardTitle>
          {CLOSING.filter(visible).map(render)}
          <PhotoPicker photos={photos.pend} onChange={setPhotos('pend')} />
        </Card>
        <Card>
          <CardTitle>Assinaturas</CardTitle>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Field field={{ label: 'Técnico responsável', type: 'text' }} name="tecnico" value={data.tecnico} onChange={setField} />
              <SignaturePad
                id="sig-tecnico"
                label="Assinatura do técnico"
                value={visit.signatureTecnico}
                onChange={(signatureTecnico) => onChange({ ...visit, signatureTecnico })}
              />
            </div>
            <div>
              <Field field={{ label: 'Responsável da unidade', type: 'text' }} name="assNome" value={data.assNome} onChange={setField} />
              <SignaturePad
                id="sig-responsavel"
                label="Assinatura do responsável da unidade"
                value={visit.signatureResponsavel || visit.signature}
                onChange={(signatureResponsavel) => onChange({ ...visit, signatureResponsavel, signature: signatureResponsavel })}
              />
            </div>
          </div>
        </Card>
      </form>
      <div className="sticky bottom-0 z-20 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2">
        <Button variant="primary" className="w-full text-lg" onClick={onSave}>Salvar visita</Button>
      </div>
    </>
  );
}
