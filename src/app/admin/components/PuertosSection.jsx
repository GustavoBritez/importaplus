'use client';

import { useMemo, useState } from 'react';

const VIAS = [
  { value: 'MARITIMA_FLUVIAL', label: 'Marítima / Fluvial' },
  { value: 'AEREA', label: 'Aérea' },
  { value: 'TERRESTRE', label: 'Terrestre' }
];

const EMPTY_PUERTO = {
  id: '',
  nombre: '',
  via_ingreso: 'MARITIMA_FLUVIAL',
  provincia: '',
  codigo_sim: '',
  operador: '',
  infraestructura: '',
  latitud: '',
  longitud: '',
  google_maps_url: ''
};

export default function PuertosSection({ items = [], hasPerm, busy, onAction }) {
  const canSave = hasPerm('btnGuardarPto');
  const canNew = hasPerm('btnNuevoPto');
  const canDelete = hasPerm('btnBorrarPto');
  const canUpdateMaps = hasPerm('btnActualizarLinkMapsPto');

  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_PUERTO);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (p) =>
        String(p.nombre || '').toLowerCase().includes(q) ||
        String(p.provincia || '').toLowerCase().includes(q) ||
        String(p.codigo_sim || '').toLowerCase().includes(q)
    );
  }, [items, search]);

  const selectPuerto = (p) => {
    setForm({
      id: p.id,
      nombre: p.nombre || '',
      via_ingreso: p.via_ingreso || 'MARITIMA_FLUVIAL',
      provincia: p.provincia || '',
      codigo_sim: p.codigo_sim || '',
      operador: p.operador || '',
      infraestructura: p.infraestructura || '',
      latitud: p.latitud ?? '',
      longitud: p.longitud ?? '',
      google_maps_url: p.google_maps_url || ''
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await onAction('save_puerto', form);
    if (res?.ok && !form.id) setForm(EMPTY_PUERTO);
  };

  const handleUpdateMaps = async () => {
    if (!form.id) return;
    await onAction('update_puerto_maps', {
      id: form.id,
      google_maps_url: form.google_maps_url
    });
  };

  const handleDelete = async () => {
    if (!form.id) return;
    if (!window.confirm(`¿Eliminar el puerto/aduana "${form.nombre}"?`)) return;
    const res = await onAction('delete_puerto', { id: form.id });
    if (res?.ok) setForm(EMPTY_PUERTO);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Puertos y Aduanas</h2>
          <p className="text-sm text-[#6E6E73]">
            Geolocalización, códigos SIM y enlaces directos de Google Maps para el mapa interactivo.
          </p>
        </div>
        {canNew && (
          <button
            type="button"
            onClick={() => setForm(EMPTY_PUERTO)}
            className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#731028]"
          >
            + Nuevo Puerto / Aduana
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm xl:col-span-6">
          <div className="mb-3 flex items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, provincia o SIM..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F5F7] px-3.5 py-2 text-sm outline-none focus:border-[#530618] focus:bg-white"
            />
            <span className="shrink-0 rounded-full bg-[#FFF8F9] px-3 py-1 text-xs font-semibold text-[#530618]">
              {filtered.length}
            </span>
          </div>

          <div className="divide-y divide-[#F0F2F5] overflow-hidden rounded-xl border border-[#F0F2F5]">
            {filtered.map((p) => {
              const selected = form.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPuerto(p)}
                  className={`flex w-full items-center justify-between gap-3 p-3 text-left transition ${
                    selected ? 'bg-[#FFF0F3]' : 'bg-white hover:bg-[#FAFAFB]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1D1D1F]">{p.nombre}</p>
                    <p className="mt-0.5 truncate text-xs text-[#6E6E73]">
                      {p.provincia} {p.codigo_sim ? `· SIM ${p.codigo_sim}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#530618]">
                    {p.via_ingreso === 'AEREA' ? 'Aérea' : p.via_ingreso === 'TERRESTRE' ? 'Terrestre' : 'Marítima'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-3.5 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:col-span-6"
        >
          <h3 className="border-b border-[#F0F2F5] pb-3 text-base font-bold text-[#1D1D1F]">
            {form.id ? 'Editar Puerto / Aduana' : 'Nuevo Puerto / Aduana'}
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Nombre</label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Vía de Ingreso</label>
              <select
                value={form.via_ingreso}
                onChange={(e) => setForm({ ...form, via_ingreso: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#530618]"
              >
                {VIAS.map((v) => (
                  <option key={v.value} value={v.value}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Provincia</label>
              <input
                type="text"
                required
                value={form.provincia}
                onChange={(e) => setForm({ ...form, provincia: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Código SIM</label>
              <input
                type="text"
                value={form.codigo_sim}
                onChange={(e) => setForm({ ...form, codigo_sim: e.target.value })}
                placeholder="ADU-001-PBA"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Operador</label>
            <input
              type="text"
              value={form.operador}
              onChange={(e) => setForm({ ...form, operador: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Infraestructura</label>
            <textarea
              rows={2}
              value={form.infraestructura}
              onChange={(e) => setForm({ ...form, infraestructura: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Latitud</label>
              <input
                type="number"
                step="any"
                value={form.latitud}
                onChange={(e) => setForm({ ...form, latitud: e.target.value })}
                placeholder="-34.5985"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Longitud</label>
              <input
                type="number"
                step="any"
                value={form.longitud}
                onChange={(e) => setForm({ ...form, longitud: e.target.value })}
                placeholder="-58.3731"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
              Link Google Maps
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.google_maps_url}
                onChange={(e) => setForm({ ...form, google_maps_url: e.target.value })}
                placeholder="https://www.google.com/maps/place/..."
                className="flex-1 rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
              {form.google_maps_url && (
                <a
                  href={form.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-xl border border-[#E5E7EB] bg-[#F5F5F7] px-3 text-xs font-semibold text-[#1D1D1F] hover:bg-[#E5E7EB]"
                >
                  Abrir
                </a>
              )}
            </div>
            {canUpdateMaps && form.id && (
              <button
                type="button"
                disabled={busy}
                onClick={handleUpdateMaps}
                className="rounded-lg border border-[#F0D4DA] bg-[#FFF8F9] px-3 py-1.5 text-xs font-semibold text-[#530618] hover:bg-[#FFECEF]"
              >
                Actualizar solo Link de Google Maps
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {canSave && (
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-[#530618] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#731028] disabled:opacity-50"
              >
                {busy ? 'Guardando...' : 'Guardar Puerto / Aduana'}
              </button>
            )}
            {canDelete && form.id && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
              >
                Eliminar
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
