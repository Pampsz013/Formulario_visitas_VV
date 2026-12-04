import { useEffect, useRef } from 'react';
import { shrinkImage } from '../lib/image.js';
import { Button } from './ui.jsx';

const W = 600, H = 220;

export default function SignaturePad({ value, onChange, label = 'Assinatura', id = 'sig' }) {
  const ref = useRef(null);
  const last = useRef('');
  const drawing = useRef(false);

  const ctx = () => ref.current.getContext('2d');
  const blank = () => {
    const c = ctx();
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#111'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
  };
  const place = (src, cb) => {
    const i = new Image();
    i.onload = () => {
      blank();
      const k = Math.min(W / i.width, H / i.height);
      ctx().drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k);
      cb?.();
    };
    i.src = src;
  };

  // Redesenha só quando o valor muda por fora (ex.: editar outra visita).
  useEffect(() => {
    if (value === last.current) return;
    last.current = value;
    value ? place(value) : blank();
  }, [value]);

  const commit = () => { last.current = ref.current.toDataURL('image/png'); onChange(last.current); };
  const pos = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
  };
  const down = (e) => {
    drawing.current = true;
    ref.current.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    ctx().beginPath(); ctx().moveTo(x, y); ctx().lineTo(x + 0.1, y + 0.1); ctx().stroke();
  };
  const move = (e) => {
    if (!drawing.current) return;
    const [x, y] = pos(e);
    ctx().lineTo(x, y); ctx().stroke();
  };
  const up = () => { if (drawing.current) { drawing.current = false; commit(); } };
  const clear = () => { blank(); last.current = ''; onChange(''); };
  const fromPhoto = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) place(await shrinkImage(f, W, 0.7), commit);
  };

  return (
    <div className="my-2.5">
      <span className="mb-1 block text-sm text-slate-400">{label} (desenhe com o dedo ou envie uma foto)</span>
      <canvas ref={ref} id={id} className="sig-pad" width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button onClick={clear}>Limpar</Button>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-600 bg-[#1d2a26] px-4 py-2 font-semibold text-slate-200">
          Enviar foto da assinatura
          <input type="file" accept="image/*" hidden onChange={fromPhoto} />
        </label>
      </div>
    </div>
  );
}
