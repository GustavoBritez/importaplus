'use client';

import { useEffect, useMemo, useState } from 'react';
import ImagePickerCard from './ImagePickerCard';

export default function OperadoresSection({
  mode = 'forwarders',
  items = [],
  hasPerm,
  busy,
  onAction
}) {
  const isFwd = mode === 'forwarders';
  const titulo = isFwd ? 'Forwarders' : 'Despachantes de Aduana';
  const singular = isFwd ? 'Forwarder' : 'Despachante';

  const canSave = hasPerm(isFwd ? 'btnGuardarFwd' : 'btnGuardarDesp');
  const canNew = hasPerm(isFwd ? 'btnNuevoFwd' : 'btnNuevoDesp');
  const canDelete = hasPerm(isFwd ? 'btnEliminarFwd' : 'btnEliminarDesp');
  const canUpload = hasPerm(isFwd ? 'btnSubirFoto' : 'btnSubirFotoDesp');

  const nextOrder = useMemo(
    () => items.reduce((max, x) => Math.max(max, Number(x.orden || 0)), 0) + 1,
    [items]
  );

  const emptyForm = () => ({
    id: '',
    nombre: '',
    orden: nextOrder,
    whatsapp: '+54911',
    email: '',
    imagen_url: '',
    activo: true
  });

  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setForm((prev) => (prev.id ? prev : { ...prev, orden: nextOrder }));
  }, [nextOrder]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (x) =>
        String(x.nombre || '').toLowerCase().includes(q) ||
        String(x.email || '').toLowerCase().includes(q) ||
        String(x.whatsapp || '').toLowerCase().includes(q)
    );
  }, [items, search]);

  const selectItem = (item) => {
    setForm({
      id: item.id,
      nombre: item.nombre || '',
      orden: Number(item.orden ?? 1),
      whatsapp: item.whatsapp || '',
      email: item.email || '',
      imagen_url: item.imagen_url || '',
      activo: item.activo !== false
    });
  };

  const handleNew = () => setForm(emptyForm());

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await onAction(isFwd ? 'save_forwarder' : 'save_despachante', form);
    if (res?.ok && !form.id) {
      handleNew();
    }
  };

  const handleDelete = async () => {
    if (!form.id) return;
    if (!window.confirm(`¿Eliminar ${singular} "${form.nombre}" de forma permanente?`)) return;
    const res = await onAction(isFwd ? 'delete_forwarder' : 'delete_despachante', { id: form.id });
    if (res?.ok) handleNew();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">{titulo}</h2>
          <p className="text-sm text-[#6E6E73]">
            Catálogo sincronizado en tiempo real con la web oficial de IMPORTA+.
          </p>
        </div>
        {canNew && (
          <button
            type="button"
            onClick={handleNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#731028]"
          >
            <span>+ Nuevo {singular}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Listado */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm xl:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Buscar ${titulo.toLowerCase()}...`}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F5F7] px-3.5 py-2 text-sm text-[#1D1D1F] outline-none transition focus:border-[#530618] focus:bg-white"
            />
            <span className="shrink-0 rounded-full bg-[#FFF8F9] px-3 py-1 text-xs font-semibold text-[#530618]">
              {filtered.length} total
            </span>
          </div>

          <div className="divide-y divide-[#F0F2F5] overflow-hidden rounded-xl border border-[#F0F2F5]">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#6E6E73]">
                No hay {titulo.toLowerCase()} para mostrar.
              </div>
            ) : (
              filtered.map((item) => {
                const selected = form.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectItem(item)}
                    className={`flex w-full items-center gap-3.5 p-3 text-left transition ${
                      selected ? 'bg-[#FFF0F3]' : 'bg-white hover:bg-[#FAFAFB]'
                    }`}
                  >
                    <img
                      src={item.imagen_url || '/admin-icons/icon-192.png'}
                      alt={item.nombre}
                      className="h-12 w-12 shrink-0 rounded-xl border border-[#E5E7EB] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 min-w-[24px] items-center justify-center rounded-md bg-[#530618]/10 px-1.5 text-[11px] font-bold text-[#530618]">
                          #{item.orden}
                        </span>
                        <p className="truncate text-sm font-semibold text-[#1D1D1F]">{item.nombre}</p>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#6E6E73]">
                        {item.whatsapp} · {item.email}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.activo
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.activo ? 'Activo' : 'Oculto'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Editor */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[#F0F2F5] pb-3">
            <h3 className="text-base font-bold text-[#1D1D1F]">
              {form.id ? `Editar ${singular}` : `Nuevo ${singular}`}
            </h3>
            {form.id && (
              <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 font-mono text-[11px] text-[#6E6E73]">
                {form.id.slice(0, 8)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                Nombre comercial
              </label>
              <input
                type="text"
                maxLength={120}
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder={`Ej: Estudio ${singular} S.A.`}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618] focus:ring-2 focus:ring-[#530618]/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                Orden
              </label>
              <input
                type="number"
                min={1}
                max={999}
                required
                value={form.orden}
                onChange={(e) => setForm({ ...form, orden: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618] focus:ring-2 focus:ring-[#530618]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                WhatsApp
              </label>
              <input
                type="text"
                required
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="+5491143218800"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618] focus:ring-2 focus:ring-[#530618]/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                Email de contacto
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="contacto@empresa.com.ar"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618] focus:ring-2 focus:ring-[#530618]/15"
              />
            </div>
          </div>

          <ImagePickerCard
            value={form.imagen_url}
            onChange={(url) => setForm({ ...form, imagen_url: url })}
            canUpload={canUpload}
          />

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-sm font-medium text-[#1D1D1F]">
            <input
              type="checkbox"
              checked={form.activo}
              onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              className="h-4 w-4 accent-[#530618]"
            />
            <span>Visible públicamente en la web de IMPORTA+</span>
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {canSave && (
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-[#530618] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#731028] disabled:opacity-50"
              >
                {busy ? 'Guardando...' : `Guardar ${singular}`}
              </button>
            )}
            {canNew && (
              <button
                type="button"
                onClick={handleNew}
                className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
              >
                Limpiar
              </button>
            )}
            {canDelete && form.id && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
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
