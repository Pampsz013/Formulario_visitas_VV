import Pills from './Pills.jsx';

// Renderiza um campo do schema. `name` é a chave completa (ex.: "comp.func").
export default function Field({ field, name, value = '', onChange }) {
  const { label, type, options } = field;
  if (type === 'pills') {
    return (
      <div className="my-2.5">
        <span className="mb-1 block text-sm text-slate-400">{label}</span>
        <Pills value={value} options={options} onChange={(v) => onChange(name, v)} />
      </div>
    );
  }
  const common = { value, onChange: (e) => onChange(name, e.target.value) };
  return (
    <label className="my-2.5 block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      {type === 'textarea'
        ? <textarea className="min-h-20 w-full resize-y rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100 placeholder-slate-500" {...common} />
        : <input className="min-h-11 w-full rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2.5 text-slate-100" type={type} {...common} />}
    </label>
  );
}
