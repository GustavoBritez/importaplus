'use client';

import { useMemo, useState } from 'react';

export default function PerfilesRbacSection({ rbacStore, busy, onAction }) {
  const permisos = rbacStore?.Permisos || [];
  const familias = rbacStore?.Familias || [];
  const perfiles = rbacStore?.Perfiles || [];

  const [tab, setTab] = useState('perfiles'); // 'perfiles' | 'familias' | 'botones'
  const [selectedPerfilId, setSelectedPerfilId] = useState(perfiles[0]?.Id || '');
  const [selectedFamiliaId, setSelectedFamiliaId] = useState(familias[0]?.Id || '');

  const [nuevoPerfilNombre, setNuevoPerfilNombre] = useState('');
  const [nuevoPerfilDesc, setNuevoPerfilDesc] = useState('');
  const [compToAddPerfil, setCompToAddPerfil] = useState('');

  const [nuevaFamNombre, setNuevaFamNombre] = useState('');
  const [hijoToAddFam, setHijoToAddFam] = useState('');

  const byId = useMemo(() => {
    const map = new Map();
    for (const p of permisos) map.set(String(p.Id).toLowerCase(), { ...p, tipo: 'Botón' });
    for (const f of familias) map.set(String(f.Id).toLowerCase(), { ...f, tipo: 'Familia' });
    return map;
  }, [permisos, familias]);

  const activePerfil = perfiles.find((p) => p.Id === selectedPerfilId) || perfiles[0] || null;
  const activeFamilia = familias.find((f) => f.Id === selectedFamiliaId) || familias[0] || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Gestión de Perfiles (RBAC Composite)</h2>
          <p className="text-sm text-[#6E6E73]">
            Cada permiso controla un botón real del sistema. Agrupá botones en Familias y asignalos a Perfiles sin duplicados.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1">
          {[
            { id: 'perfiles', label: `Perfiles (${perfiles.length})` },
            { id: 'familias', label: `Familias (${familias.length})` },
            { id: 'botones', label: `Botones (${permisos.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id ? 'bg-[#530618] text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'perfiles' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm xl:col-span-5">
            <h3 className="text-sm font-bold text-[#1D1D1F]">Perfiles existentes</h3>
            <div className="space-y-2">
              {perfiles.map((p) => (
                <div
                  key={p.Id}
                  onClick={() => setSelectedPerfilId(p.Id)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                    activePerfil?.Id === p.Id
                      ? 'border-[#530618] bg-[#FFF8F9]'
                      : 'border-[#F0F2F5] bg-white hover:bg-[#FAFAFB]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1D1D1F]">{p.Nombre}</p>
                    <p className="text-xs text-[#6E6E73]">{p.Descripcion || 'Sin descripción'}</p>
                  </div>
                  {p.Nombre.toLowerCase() !== 'administrador' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`¿Eliminar perfil "${p.Nombre}"?`)) {
                          onAction('rbac_delete_profile', { perfilId: p.Id });
                        }
                      }}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Borrar
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await onAction('rbac_create_profile', {
                  nombre: nuevoPerfilNombre,
                  descripcion: nuevoPerfilDesc
                });
                if (res?.ok) {
                  setNuevoPerfilNombre('');
                  setNuevoPerfilDesc('');
                }
              }}
              className="space-y-2 border-t border-[#F0F2F5] pt-4"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-[#6E6E73]">Crear nuevo perfil</p>
              <input
                type="text"
                required
                value={nuevoPerfilNombre}
                onChange={(e) => setNuevoPerfilNombre(e.target.value)}
                placeholder="Nombre del perfil (ej: Auditor)"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
              <input
                type="text"
                value={nuevoPerfilDesc}
                onChange={(e) => setNuevoPerfilDesc(e.target.value)}
                placeholder="Descripción opcional"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#530618] py-2 text-sm font-semibold text-white hover:bg-[#731028]"
              >
                + Crear Perfil
              </button>
            </form>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:col-span-7">
            {activePerfil ? (
              <>
                <div className="border-b border-[#F0F2F5] pb-3">
                  <h3 className="text-base font-bold text-[#1D1D1F]">
                    Permisos asignados a &ldquo;{activePerfil.Nombre}&rdquo;
                  </h3>
                  <p className="text-xs text-[#6E6E73]">{activePerfil.Descripcion || 'Agregá Familias o Botones individuales'}</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={compToAddPerfil}
                    onChange={(e) => setCompToAddPerfil(e.target.value)}
                    className="flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#530618]"
                  >
                    <option value="">Seleccionar Familia o Botón para asignar...</option>
                    <optgroup label="Familias (Composite)">
                      {familias.map((f) => (
                        <option key={f.Id} value={f.Id}>[Familia] {f.Nombre}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Botones individuales">
                      {permisos.map((p) => (
                        <option key={p.Id} value={p.Id}>{p.Nombre} ({p.Codigo})</option>
                      ))}
                    </optgroup>
                  </select>
                  <button
                    type="button"
                    disabled={busy || !compToAddPerfil}
                    onClick={async () => {
                      const res = await onAction('rbac_add_profile_component', {
                        perfilId: activePerfil.Id,
                        componenteId: compToAddPerfil
                      });
                      if (res?.ok) setCompToAddPerfil('');
                    }}
                    className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white hover:bg-[#731028] disabled:opacity-50"
                  >
                    Asignar
                  </button>
                </div>

                <div className="divide-y divide-[#F0F2F5] rounded-xl border border-[#F0F2F5]">
                  {(activePerfil.ComponentesAsignadosIds || []).length === 0 ? (
                    <p className="p-6 text-center text-sm text-[#6E6E73]">Este perfil no tiene permisos asignados todavía.</p>
                  ) : (
                    activePerfil.ComponentesAsignadosIds.map((cid) => {
                      const item = byId.get(String(cid).toLowerCase());
                      return (
                        <div key={cid} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                item?.tipo === 'Familia'
                                  ? 'bg-[#530618]/10 text-[#530618]'
                                  : 'bg-[#F5F5F7] text-[#1D1D1F]'
                              }`}
                            >
                              {item?.tipo || 'Item'}
                            </span>
                            <span className="font-medium text-[#1D1D1F]">{item?.Nombre || cid}</span>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onAction('rbac_remove_profile_component', {
                                perfilId: activePerfil.Id,
                                componenteId: cid
                              })
                            }
                            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Quitar
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {tab === 'familias' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm xl:col-span-5">
            <h3 className="text-sm font-bold text-[#1D1D1F]">Familias de Permisos</h3>
            <div className="space-y-2">
              {familias.map((f) => (
                <div
                  key={f.Id}
                  onClick={() => setSelectedFamiliaId(f.Id)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                    activeFamilia?.Id === f.Id
                      ? 'border-[#530618] bg-[#FFF8F9]'
                      : 'border-[#F0F2F5] hover:bg-[#FAFAFB]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1D1D1F]">{f.Nombre}</p>
                    <p className="font-mono text-[11px] text-[#6E6E73]">
                      {f.Codigo} · {(f.HijosIds || []).length} hijos
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`¿Eliminar familia "${f.Nombre}"?`)) {
                        onAction('rbac_delete_family', { familiaId: f.Id });
                      }
                    }}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Borrar
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await onAction('rbac_create_family', { nombre: nuevaFamNombre });
                if (res?.ok) setNuevaFamNombre('');
              }}
              className="space-y-2 border-t border-[#F0F2F5] pt-4"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-[#6E6E73]">Crear nueva familia</p>
              <input
                type="text"
                required
                value={nuevaFamNombre}
                onChange={(e) => setNuevaFamNombre(e.target.value)}
                placeholder="Nombre de la familia"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#530618] py-2 text-sm font-semibold text-white hover:bg-[#731028]"
              >
                + Crear Familia
              </button>
            </form>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:col-span-7">
            {activeFamilia ? (
              <>
                <div className="border-b border-[#F0F2F5] pb-3">
                  <h3 className="text-base font-bold text-[#1D1D1F]">
                    Componentes dentro de &ldquo;{activeFamilia.Nombre}&rdquo;
                  </h3>
                  <p className="text-xs text-[#6E6E73]">Previene recursividad, bucles y botones duplicados automáticamente.</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={hijoToAddFam}
                    onChange={(e) => setHijoToAddFam(e.target.value)}
                    className="flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#530618]"
                  >
                    <option value="">Seleccionar Botón o Sub-Familia...</option>
                    <optgroup label="Botones">
                      {permisos.map((p) => (
                        <option key={p.Id} value={p.Id}>{p.Nombre}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Sub-Familias">
                      {familias
                        .filter((f) => f.Id !== activeFamilia.Id)
                        .map((f) => (
                          <option key={f.Id} value={f.Id}>[Familia] {f.Nombre}</option>
                        ))}
                    </optgroup>
                  </select>
                  <button
                    type="button"
                    disabled={busy || !hijoToAddFam}
                    onClick={async () => {
                      const res = await onAction('rbac_add_family_child', {
                        familiaId: activeFamilia.Id,
                        hijoId: hijoToAddFam
                      });
                      if (res?.ok) setHijoToAddFam('');
                    }}
                    className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white hover:bg-[#731028] disabled:opacity-50"
                  >
                    Agregar
                  </button>
                </div>

                <div className="divide-y divide-[#F0F2F5] rounded-xl border border-[#F0F2F5]">
                  {(activeFamilia.HijosIds || []).map((hid) => {
                    const item = byId.get(String(hid).toLowerCase());
                    return (
                      <div key={hid} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-bold text-[#530618]">
                            {item?.tipo || 'Item'}
                          </span>
                          <span>{item?.Nombre || hid}</span>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onAction('rbac_remove_family_child', {
                              familiaId: activeFamilia.Id,
                              hijoId: hid
                            })
                          }
                          className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Quitar
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {tab === 'botones' && (
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#F0F2F5] bg-[#F8F9FB] text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
              <tr>
                <th className="px-4 py-3">Etiqueta del Botón</th>
                <th className="px-4 py-3">Código de Control</th>
                <th className="px-4 py-3">Formulario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F2F5]">
              {permisos.map((p) => (
                <tr key={p.Id} className="hover:bg-[#FAFAFB]">
                  <td className="px-4 py-2.5 font-medium text-[#1D1D1F]">{p.Nombre}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[#530618]">{p.Codigo}</td>
                  <td className="px-4 py-2.5 text-xs text-[#6E6E73]">{p.NombreFormulario || 'FrmPanelAdmin'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
