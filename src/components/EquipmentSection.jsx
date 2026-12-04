import Field from './Field.jsx';
import PhotoPicker from './PhotoPicker.jsx';
import { Card, CardTitle } from './ui.jsx';

// Pergunta se a unidade possui o equipamento; só abre os campos se a resposta for "Sim".
export default function EquipmentSection({ section, data, photos, onField, onPhotos }) {
  const { id, title, ask, fields } = section;
  const has = data[`${id}.has`];
  const askField = { label: ask, type: 'pills', options: ['Sim', 'Não'] };
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      <Field field={askField} name={`${id}.has`} value={has} onChange={onField} />
      {has === 'Sim' && (
        <>
          {fields.map((fl) => (
            <Field key={fl.key} field={fl} name={`${id}.${fl.key}`} value={data[`${id}.${fl.key}`]} onChange={onField} />
          ))}
          <Field field={{ label: 'Observações', type: 'textarea' }} name={`${id}.obs`} value={data[`${id}.obs`]} onChange={onField} />
          <PhotoPicker photos={photos} onChange={onPhotos} />
        </>
      )}
    </Card>
  );
}
