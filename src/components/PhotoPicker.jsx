import { shrinkImage, safeImg } from '../lib/image.js';

export default function PhotoPicker({ photos = [], onChange }) {
  const add = async (e) => {
    const added = [];
    for (const file of e.target.files) {
      const s = await shrinkImage(file);
      if (s) added.push(s);
    }
    e.target.value = '';
    onChange([...photos, ...added]);
  };
  return (
    <div className="my-2.5">
      <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-600 bg-[#1d2a26] px-4 py-2 font-semibold text-slate-200">
        Adicionar foto
        <input type="file" accept="image/*" multiple hidden onChange={add} />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        {photos.map((s, i) => (
          <span className="relative" key={i}>
            <img className="h-20 w-20 rounded-lg border border-emerald-900/60 object-cover" src={safeImg(s)} alt={`Foto ${i + 1}`} />
            <button
              type="button"
              className="absolute -right-1.5 -top-1.5 h-6 w-6 rounded-full bg-red-700 text-sm font-bold leading-6 text-white"
              aria-label="Remover foto"
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
