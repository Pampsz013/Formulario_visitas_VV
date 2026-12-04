export default function Pills({ value, options, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          className={`min-h-10 rounded-xl border px-3 py-2 text-sm font-medium ${
            value === o
              ? 'border-emerald-500 bg-emerald-600 text-white'
              : 'border-slate-600 bg-[#1d2a26] text-slate-200'
          }`}
          onClick={() => onChange(value === o ? '' : o)}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
