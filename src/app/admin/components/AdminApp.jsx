'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import PwaInstallControl from './PwaInstallControl';
import OperadoresSection from './OperadoresSection';
import PuertosSection from './PuertosSection';
import UsuariosSection from './UsuariosSection';
import PerfilesRbacSection from './PerfilesRbacSection';
import SeguridadYNubeSection from './SeguridadYNubeSection';

const NAV_ITEMS = [
  { id: 'forwarders', label: 'Forwarders', perm: 'btnNavForwarders' },
  { id: 'despachantes', label: 'Despachantes', perm: 'btnNavDespachantes' },
  { id: 'puertos', label: 'Puertos y Aduanas', perm: 'btnNavPuertos' },
  { id: 'usuarios', label: 'Usuarios', perm: 'btnNavUsuarios' },
  { id: 'perfiles', label: 'Perfiles (RBAC)', perm: 'btnNavRoles' },
  { id: 'dv', label: 'Dígito Verificador', perm: 'btnNavDigitoVerificador' },
  { id: 'backup', label: 'Backup y Nube', perm: 'btnNavRestoreSupabase' }
];

export default function AdminApp() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [appState, setAppState] = useState(null);
  const [activeSection, setActiveSection] = useState('forwarders');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Operational UI state
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [showDvModal, setShowDvModal] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [ownPassForm, setOwnPassForm] = useState({
    passwordActual: '',
    nuevaPassword: '',
    confirmarPassword: ''
  });

  const showToast = useCallback((type, text) => {
    setToast({ type, text, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(t);
  }, [toast]);

  const permSet = useMemo(() => {
    const list = appState?.session?.permisosBotones || [];
    return new Set(list.map((c) => String(c).toLowerCase()));
  }, [appState]);

  const hasPerm = useCallback(
    (codigo) => {
      if (appState?.session?.esAdmin) return true;
      return permSet.has(String(codigo || '').toLowerCase());
    },
    [appState, permSet]
  );

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => hasPerm(item.perm)),
    [hasPerm]
  );

  useEffect(() => {
    if (visibleNav.length > 0 && !visibleNav.some((n) => n.id === activeSection)) {
      setActiveSection(visibleNav[0].id);
    }
  }, [visibleNav, activeSection]);

  // Restaurar sesión si existe cookie HttpOnly válida
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/auth', { method: 'GET', cache: 'no-store' });
        const json = await res.json();
        if (mounted && json?.authenticated && json?.state) {
          setAppState(json.state);
          if (json.state?.dv?.saltoDetectado) {
            setShowDvModal(true);
          }
        }
      } catch {
      } finally {
        if (mounted) setCheckingSession(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        setLoginError(json?.error || 'No se pudo iniciar sesión.');
        return;
      }
      setPassword('');
      setAppState(json.state);
      if (json.state?.dv?.saltoDetectado) {
        setShowDvModal(true);
      }
      showToast('success', `Bienvenido, ${json.state?.session?.nombre || json.state?.session?.username}.`);
    } catch {
      setLoginError('Error de conexión con el servidor. Verificá tu acceso a Internet.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } catch {}
    setAppState(null);
    setShowDvModal(false);
    setShowPassModal(false);
    setMobileMenuOpen(false);
  };

  const runAction = useCallback(
    async (action, payload = {}) => {
      setBusy(true);
      try {
        const res = await fetch('/api/admin/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, payload })
        });
        const json = await res.json();

        if (json?.sessionInvalid) {
          setAppState(null);
          setLoginError(json.error || 'Tu sesión expiró. Iniciá sesión nuevamente.');
          return { ok: false };
        }

        if (!res.ok || !json?.ok) {
          showToast('error', json?.error || 'No se pudo completar la operación.');
          return json;
        }

        if (json.state) {
          setAppState(json.state);
        }
        if (json.mensaje) {
          showToast('success', json.mensaje);
        }
        return json;
      } catch {
        showToast('error', 'Error de red comunicándose con el servidor.');
        return { ok: false };
      } finally {
        setBusy(false);
      }
    },
    [showToast]
  );

  const handleChangeOwnPassword = async (e) => {
    e.preventDefault();
    const res = await runAction('change_own_password', ownPassForm);
    if (res?.ok) {
      setShowPassModal(false);
      setOwnPassForm({ passwordActual: '', nuevaPassword: '', confirmarPassword: '' });
    }
  };

  // --- PANTALLA CARGA INICIAL ---
  if (checkingSession) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] p-6">
        <img src="/admin-icons/icon-192.png" alt="IMPORTA+" className="h-16 w-16 rounded-2xl shadow-md" />
        <p className="mt-4 text-sm font-semibold text-[#530618]">Conectando con IMPORTA+ Cloud...</p>
      </div>
    );
  }

  // --- PANTALLA LOGIN ---
  if (!appState) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#2E0510] via-[#530618] to-[#2E0510] p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <img
              src="/admin-icons/icon-192.png"
              alt="IMPORTA+ Admin"
              className="h-16 w-16 rounded-2xl shadow-md"
            />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1D1D1F]">
              IMPORTA+ Admin
            </h1>
            <p className="mt-1 text-sm text-[#6E6E73]">
              Panel de Administración · Windows y macOS
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                Usuario
              </label>
              <input
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ingresá tu usuario"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] px-4 py-3 text-sm text-[#1D1D1F] outline-none transition focus:border-[#530618] focus:bg-white focus:ring-2 focus:ring-[#530618]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] px-4 py-3 pr-16 text-sm text-[#1D1D1F] outline-none transition focus:border-[#530618] focus:bg-white focus:ring-2 focus:ring-[#530618]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#530618] hover:underline"
                >
                  {showPass ? 'Ocultar' : 'Ver'}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full rounded-xl bg-[#530618] py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#731028] active:scale-[0.99] disabled:opacity-50"
            >
              {loginBusy ? 'Verificando credenciales...' : 'Ingresar al Panel'}
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-[#F0F2F5] pt-5">
            <PwaInstallControl variant="login" />
            <p className="text-center text-[11px] text-[#6E6E73]">
              Funciona directo en Windows y Mac sin alertas ni bloqueos del sistema.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- PANEL PRINCIPAL ---
  const { session, data, dv, supabase } = appState;

  return (
    <div className="flex min-h-screen bg-[#F5F5F7]">
      {/* Overlay móvil */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Burgundy estilo Apple/IMPORTA+ */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#2E0510] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <img src="/admin-icons/icon-192.png" alt="IMPORTA+" className="h-10 w-10 rounded-xl shadow" />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-white">IMPORTA+ Admin</p>
            <p className="truncate text-[11px] text-white/65">{session.perfilNombre}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map((item) => {
            const active = activeSection === item.id;
            const showDvDot = item.id === 'dv' && dv?.saltoDetectado;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#731028] text-white shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {showDvDot && <span className="h-2.5 w-2.5 rounded-full bg-red-400" />}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 px-3 py-2">
            <p className="truncate text-xs font-semibold text-white">{session.nombre} {session.apellido}</p>
            <p className="truncate text-[11px] text-white/60">@{session.username}</p>
          </div>

          {hasPerm('btnCambiarPassword') && (
            <button
              type="button"
              onClick={() => setShowPassModal(true)}
              className="w-full rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              Cambiar mi contraseña
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenido Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white/90 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#E5E7EB] p-2 text-[#1D1D1F] lg:hidden"
              aria-label="Abrir menú"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Supabase Cloud
            </span>
            {dv?.saltoDetectado && (
              <button
                type="button"
                onClick={() => setActiveSection('dv')}
                className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-200"
              >
                ⚠ Revisar DV
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <PwaInstallControl variant="header" />
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction('refresh_state', {})}
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7] disabled:opacity-50"
            >
              {busy ? 'Sincronizando...' : 'Actualizar'}
            </button>
          </div>
        </header>

        {/* Toast feedback */}
        {toast && (
          <div className="px-4 pt-4 lg:px-8">
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
                toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} className="text-xs font-bold opacity-70 hover:opacity-100">
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Vista Activa */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          {activeSection === 'forwarders' && (
            <OperadoresSection
              mode="forwarders"
              items={data.forwarders}
              hasPerm={hasPerm}
              busy={busy}
              onAction={runAction}
            />
          )}

          {activeSection === 'despachantes' && (
            <OperadoresSection
              mode="despachantes"
              items={data.despachantes}
              hasPerm={hasPerm}
              busy={busy}
              onAction={runAction}
            />
          )}

          {activeSection === 'puertos' && (
            <PuertosSection
              items={data.puertos_aduanas}
              hasPerm={hasPerm}
              busy={busy}
              onAction={runAction}
            />
          )}

          {activeSection === 'usuarios' && (
            <UsuariosSection
              usuarios={data.admin_usuarios}
              perfiles={data.rbac_store?.Perfiles || []}
              hasPerm={hasPerm}
              busy={busy}
              onAction={runAction}
            />
          )}

          {activeSection === 'perfiles' && (
            <PerfilesRbacSection
              rbacStore={data.rbac_store}
              busy={busy}
              onAction={runAction}
            />
          )}

          {activeSection === 'dv' && (
            <SeguridadYNubeSection
              view="dv"
              dv={dv}
              digitoVerificador={data.digito_verificador}
              whatsappActual={data.whatsapp_trabaja_con_nosotros}
              supabaseInfo={supabase}
              hasPerm={hasPerm}
              esAdmin={session.esAdmin}
              busy={busy}
              onAction={runAction}
            />
          )}

          {activeSection === 'backup' && (
            <SeguridadYNubeSection
              view="backup"
              dv={dv}
              digitoVerificador={data.digito_verificador}
              whatsappActual={data.whatsapp_trabaja_con_nosotros}
              supabaseInfo={supabase}
              hasPerm={hasPerm}
              esAdmin={session.esAdmin}
              busy={busy}
              onAction={runAction}
            />
          )}
        </main>
      </div>

      {/* Modal Alerta Dígito Verificador al iniciar sesión */}
      {showDvModal && dv?.saltoDetectado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-red-700">⚠ Alerta de Integridad (DVH / DVV)</h3>
            <p className="mt-1 text-sm text-[#6E6E73]">
              Se detectaron diferencias respecto a los Dígitos Verificadores guardados:
            </p>
            <div className="mt-3 max-h-56 overflow-y-auto rounded-xl bg-red-50 p-3.5 text-xs whitespace-pre-line text-red-900">
              {dv.resumenTexto}
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDvModal(false);
                  setActiveSection('backup');
                }}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                Ir a RestoreBackup
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const res = await runAction('dv_recalculate', {});
                  if (res?.ok) setShowDvModal(false);
                }}
                className="rounded-xl bg-[#530618] px-4 py-2 text-xs font-semibold text-white hover:bg-[#731028]"
              >
                Recalcular DV ahora
              </button>
              <button
                type="button"
                onClick={() => setShowDvModal(false)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#6E6E73]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cambiar mi Contraseña */}
      {showPassModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowPassModal(false)}
        >
          <form
            onSubmit={handleChangeOwnPassword}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-3.5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#1D1D1F]">Cambiar mi Contraseña</h3>
            <input
              type="password"
              required
              value={ownPassForm.passwordActual}
              onChange={(e) => setOwnPassForm({ ...ownPassForm, passwordActual: e.target.value })}
              placeholder="Contraseña actual"
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
            />
            <input
              type="password"
              required
              minLength={4}
              maxLength={72}
              value={ownPassForm.nuevaPassword}
              onChange={(e) => setOwnPassForm({ ...ownPassForm, nuevaPassword: e.target.value })}
              placeholder="Nueva contraseña"
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
            />
            <input
              type="password"
              required
              minLength={4}
              maxLength={72}
              value={ownPassForm.confirmarPassword}
              onChange={(e) => setOwnPassForm({ ...ownPassForm, confirmarPassword: e.target.value })}
              placeholder="Confirmar nueva contraseña"
              className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#530618]"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPassModal(false)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white hover:bg-[#731028]"
              >
                Actualizar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
