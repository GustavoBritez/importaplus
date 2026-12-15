'use client';

import { useState } from 'react';

export default function UsuariosSection({
  usuarios = [],
  perfiles = [],
  hasPerm,
  busy,
  onAction
}) {
  const canCreate = hasPerm('btnCrearUsuario');
  const canEdit = hasPerm('btnModificarUsuario');
  const canUnlock = hasPerm('btnDesbloquearUsuario');
  const canToggle = hasPerm('btnActDesactUsuario');
  const canResetPass = hasPerm('btnResetPassUsuario');

  const defaultPerfilId = perfiles[0]?.Id || '';
  const [selectedId, setSelectedId] = useState('');
  const [mode, setMode] = useState('create'); // 'create' | 'edit'
  const [form, setForm] = useState({
    dni: '',
    nombre: '',
    apellido: '',
    username: '',
    perfil_id: defaultPerfilId
  });
  const [generatedPass, setGeneratedPass] = useState('');
  const [resetModalUser, setResetModalUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const startCreate = () => {
    setMode('create');
    setSelectedId('');
    setForm({ dni: '', nombre: '', apellido: '', username: '', perfil_id: defaultPerfilId });
  };

  const selectUser = (u) => {
    setSelectedId(u.id);
    setMode('edit');
    setForm({
      dni: String(u.dni || ''),
      nombre: u.nombre || '',
      apellido: u.apellido || '',
      username: u.username || '',
      perfil_id: u.perfil_id || defaultPerfilId
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneratedPass('');
    if (mode === 'create') {
      const res = await onAction('create_user', form);
      if (res?.ok) {
        if (res.passwordGenerada) setGeneratedPass(res.passwordGenerada);
        startCreate();
      }
    } else if (selectedId) {
      await onAction('update_user', {
        id: selectedId,
        nombre: form.nombre,
        apellido: form.apellido,
        username: form.username,
        perfil_id: form.perfil_id
      });
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetModalUser) return;
    const res = await onAction('reset_user_password', {
      id: resetModalUser.id,
      nuevaPassword: newPassword
    });
    if (res?.ok) {
      setResetModalUser(null);
      setNewPassword('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Gestión de Usuarios</h2>
          <p className="text-sm text-[#6E6E73]">
            Altas, modificaciones, desbloqueo tras 3 intentos y asignación de perfiles.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={startCreate}
            className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#731028]"
          >
            + Nuevo Usuario
          </button>
        )}
      </div>

      {generatedPass && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Contraseña inicial generada</p>
            <p className="mt-0.5 text-sm text-emerald-900">
              Compartila con el usuario para su primer ingreso: <code className="rounded bg-white px-2 py-0.5 font-mono font-bold">{generatedPass}</code>
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(generatedPass)}
            className="rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Copiar clave
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Tabla usuarios */}
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm xl:col-span-7">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#F0F2F5] bg-[#F8F9FB] text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">DNI</th>
                  <th className="px-4 py-3">Perfil</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F2F5]">
                {usuarios.map((u) => {
                  const isSel = selectedId === u.id;
                  return (
                    <tr
                      key={u.id}
                      onClick={() => selectUser(u)}
                      className={`cursor-pointer transition ${isSel ? 'bg-[#FFF0F3]' : 'hover:bg-[#FAFAFB]'}`}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1D1D1F]">{u.username}</p>
                        <p className="text-xs text-[#6E6E73]">{u.nombre} {u.apellido}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#6E6E73]">{u.dni}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[#FFF8F9] px-2.5 py-0.5 text-xs font-semibold text-[#530618]">
                          {u.perfil_nombre}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.bloqueado ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">Bloqueado</span>
                        ) : u.activo ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Activo</span>
                        ) : (
                          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">Inactivo</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {canUnlock && u.bloqueado && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onAction('unlock_user', { id: u.id })}
                              className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
                            >
                              Desbloquear
                            </button>
                          )}
                          {canResetPass && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setResetModalUser(u);
                                setNewPassword('');
                              }}
                              className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
                            >
                              Clave
                            </button>
                          )}
                          {canToggle && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onAction('toggle_user_active', { id: u.id })}
                              className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-semibold text-[#530618] hover:bg-[#FFF8F9]"
                            >
                              {u.activo ? 'Desactivar' : 'Activar'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Formulario usuario */}
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:col-span-5"
        >
          <h3 className="border-b border-[#F0F2F5] pb-3 text-base font-bold text-[#1D1D1F]">
            {mode === 'create' ? 'Crear Nuevo Usuario' : `Modificar Usuario (${form.username})`}
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">DNI (8 dígitos)</label>
              <input
                type="number"
                required
                disabled={mode === 'edit'}
                value={form.dni}
                onChange={(e) => setForm({ ...form, dni: e.target.value })}
                placeholder="41236101"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618] disabled:bg-[#F5F5F7]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Usuario</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="ej: jperez"
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
            </div>
          </div>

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
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Apellido</label>
              <input
                type="text"
                required
                value={form.apellido}
                onChange={(e) => setForm({ ...form, apellido: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">Perfil / Rol</label>
            <select
              value={form.perfil_id}
              onChange={(e) => setForm({ ...form, perfil_id: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#530618]"
            >
              {perfiles.map((p) => (
                <option key={p.Id} value={p.Id}>{p.Nombre}</option>
              ))}
            </select>
          </div>

          {mode === 'create' && (
            <p className="rounded-xl bg-[#F5F5F7] px-3 py-2 text-xs text-[#6E6E73]">
              La contraseña inicial se genera automáticamente como <strong>Nombre + DNI</strong> y se encripta con BCrypt.
            </p>
          )}

          <div className="flex gap-2 pt-2">
            {((mode === 'create' && canCreate) || (mode === 'edit' && canEdit)) && (
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-[#530618] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#731028] disabled:opacity-50"
              >
                {busy ? 'Guardando...' : mode === 'create' ? 'Crear Usuario' : 'Guardar Cambios'}
              </button>
            )}
            {mode === 'edit' && canCreate && (
              <button
                type="button"
                onClick={startCreate}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Modal Cambiar Clave */}
      {resetModalUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setResetModalUser(null)}
        >
          <form
            onSubmit={handleResetPassword}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div>
              <h3 className="text-base font-bold text-[#1D1D1F]">Cambiar Clave</h3>
              <p className="text-xs text-[#6E6E73]">Usuario: <strong>{resetModalUser.username}</strong> (también desbloquea la cuenta)</p>
            </div>
            <input
              type="password"
              required
              minLength={4}
              maxLength={72}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nueva contraseña (mín. 4 caracteres)"
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetModalUser(null)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white hover:bg-[#731028]"
              >
                Guardar Clave
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
