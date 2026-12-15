'use client';

import { useRef, useState } from 'react';

function optimizeSquareJpeg(file, maxSide = 480, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no soportado.'));
      img.onload = () => {
        const srcSide = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - srcSide) / 2);
        const sy = Math.floor((img.height - srcSide) / 2);
        const target = Math.min(maxSide, srcSide);

        const canvas = document.createElement('canvas');
        canvas.width = target;
        canvas.height = target;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, srcSide, srcSide, 0, 0, target, target);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ImagePickerCard({ value, onChange, canUpload = true, label = 'Imagen / Logo' }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    setErr('');
    if (!file.type.startsWith('image/')) {
      setErr('Seleccioná un archivo de imagen (JPG, PNG o WebP).');
      return;
    }
    setBusy(true);
    try {
      const optimized = await optimizeSquareJpeg(file, 480, 0.82);
      onChange(optimized);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
        {label}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F5F5F7]">
          {value ? (
            <img src={value} alt="Vista previa" className="h-full w-full object-cover" />
          ) : (
            <span className="text-xs font-medium text-[#6E6E73]">Sin foto</span>
          )}
        </div>

        <div className="flex-1 space-y-2">
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://... o subí una imagen desde tu PC/Mac"
            className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1D1D1F] outline-none transition focus:border-[#530618] focus:ring-2 focus:ring-[#530618]/15"
          />

          {canUpload && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  handleFile(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0D4DA] bg-[#FFF8F9] px-3 py-1.5 text-xs font-semibold text-[#530618] transition hover:bg-[#FFECEF] disabled:opacity-50"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {busy ? 'Optimizando imagen...' : 'Seleccionar imagen desde PC / Mac'}
              </button>
              <span className="text-[11px] text-[#6E6E73]">Recorte automático 480×480 JPEG</span>
            </div>
          )}

          {err && <p className="text-xs font-medium text-red-600">{err}</p>}
        </div>
      </div>
    </div>
  );
}
