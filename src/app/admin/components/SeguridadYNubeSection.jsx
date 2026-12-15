'use client';

import { useEffect, useState } from 'react';

export default function SeguridadYNubeSection({
  view = 'dv',
  dv,
  digitoVerificador = [],
  whatsappActual = '',
  supabaseInfo,
  hasPerm,
  esAdmin,
  busy,
  onAction
}) {
  const [whatsapp, setWhatsapp] = useState(whatsappActual);
  const [backupRawText, setBackupRawText] = useState('');
  const [backupFilename, setBackupFilename] = useState('');
  const [inspeccion, setInspeccion] = useState(null);

  useEffect(() => {
    setWhatsapp(whatsappActual || '');
  }, [whatsappActual]);

  const handleGenerateBackup = async () => {
    const res = await onAction('backup_generate', {});
    if (res?.ok && res.backupFile) {
      const blob = new Blob([res.backupFile.content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.backupFile.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
  };

  const handleSelectBackupFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBackupFilename(file.name);
    setBackupRawText(text);
    const res = await onAction('backup_inspect', { rawText: text });
    if (res?.inspeccion) {
      setInspeccion(res.inspeccion);
    }
    e.target.value = '';
  };

  const handleRestore = async () => {
    if (!backupRawText || !inspeccion?.firmaIntegra) return;
    if (!window.confirm('¿Restaurar la base de datos actual en Supabase usando este archivo verificado?')) return;
    const res = await onAction('backup_restore', { rawText: backupRawText });
    if (res?.ok) {
      setBackupRawText('');
      setBackupFilename('');
      setInspeccion(null);
    }
  };

  if (view === 'dv') {
    const salto = Boolean(dv?.saltoDetectado);
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Dígito Verificador (DVH / DVV)</h2>
            <p className="text-sm text-[#6E6E73]">
              Auditoría criptográfica SHA-256 sobre registros horizontales y verticales en Supabase PostgreSQL.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(hasPerm('btnVerificarDv') || esAdmin) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onAction('dv_verify', {})}
                className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                Verificar Integridad
              </button>
            )}
            {(hasPerm('btnRecalcularDv') || esAdmin) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onAction('dv_recalculate', {})}
                className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white hover:bg-[#731028]"
              >
                Recalcular DVH / DVV
              </button>
            )}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            salto ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-3 w-3 rounded-full ${salto ? 'bg-red-600' : 'bg-emerald-600'}`}
            />
            <h3 className={`text-base font-bold ${salto ? 'text-red-900' : 'text-emerald-900'}`}>
              {salto ? `Alerta de Integridad (${dv.alteraciones.length} novedad/es)` : 'Integridad Verificada Correctamente'}
            </h3>
          </div>
          <p className={`mt-2 whitespace-pre-line text-sm ${salto ? 'text-red-800' : 'text-emerald-800'}`}>
            {dv?.resumenTexto}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#F0F2F5] bg-[#F8F9FB] text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                <tr>
                  <th className="px-4 py-3">Tabla</th>
                  <th className="px-4 py-3">Registros</th>
                  <th className="px-4 py-3">DVV (SHA-256)</th>
                  <th className="px-4 py-3">Actualizado por</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F2F5]">
                {digitoVerificador.map((row) => (
                  <tr key={row.tabla_nombre} className="hover:bg-[#FAFAFB]">
                    <td className="px-4 py-3 font-semibold text-[#1D1D1F]">{row.tabla_nombre}</td>
                    <td className="px-4 py-3 font-mono text-xs">{row.cantidad_registros}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#6E6E73]">
                      {row.dvv ? `${row.dvv.slice(0, 20)}...` : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6E6E73]">
                      {row.updated_by || '—'}{' '}
                      {row.updated_at ? `· ${new Date(row.updated_at).toLocaleString('es-AR')}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // view === 'backup'
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F]">RestoreBackup, WhatsApp y Supabase Cloud</h2>
        <p className="text-sm text-[#6E6E73]">
          Copias de seguridad firmadas con SHA-256 compatibles con AdminImportaPlus, número de WhatsApp oficial y estado de la nube.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* WhatsApp Trabaja con Nosotros */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAction('save_whatsapp', { whatsapp });
          }}
          className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
        >
          <h3 className="text-base font-bold text-[#1D1D1F]">WhatsApp &ldquo;Trabaja con Nosotros&rdquo;</h3>
          <p className="text-xs text-[#6E6E73]">
            Número oficial usado en el botón de contacto comercial de la web principal.
          </p>
          <input
            type="text"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="+5491143218800"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm outline-none focus:border-[#530618]"
          />
          {hasPerm('btnGuardarWhatsappTrabajo') && (
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Guardar WhatsApp
            </button>
          )}
        </form>

        {/* Estado Supabase Cloud */}
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1D1D1F]">Conexión Supabase Cloud</h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Conectado
            </span>
          </div>
          <div className="space-y-1 rounded-xl bg-[#F5F5F7] p-3 text-xs text-[#6E6E73]">
            <p><strong>URL:</strong> {supabaseInfo?.supabaseUrl}</p>
            <p><strong>Modo:</strong> {supabaseInfo?.modoConexion}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(hasPerm('btnGuardarSupa') || esAdmin) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onAction('test_connection', {})}
                className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                Probar Conexión
              </button>
            )}
            {(hasPerm('btnEmpujarNube') || esAdmin) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onAction('force_sync', {})}
                className="rounded-xl bg-[#530618] px-4 py-2 text-sm font-semibold text-white hover:bg-[#731028]"
              >
                Sincronizar Datos
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-[#1D1D1F]">Generar Backup Firmado (.ipbak.json)</h3>
          <p className="text-xs text-[#6E6E73]">
            Descarga una copia completa de Forwarders, Despachantes, Puertos, Países, NCM y Usuarios con firma criptográfica SHA-256.
          </p>
          {(hasPerm('btnCrearBackup') || esAdmin) && (
            <button
              type="button"
              disabled={busy}
              onClick={handleGenerateBackup}
              className="rounded-xl bg-[#530618] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#731028] disabled:opacity-50"
            >
              {busy ? 'Generando...' : 'Generar y Descargar Backup'}
            </button>
          )}
        </div>

        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-[#1D1D1F]">RestoreBackup (Restaurar Base)</h3>
          <p className="text-xs text-[#6E6E73]">
            Seleccioná un archivo <code className="font-mono">.ipbak.json</code> para validar su firma SHA-256 antes de restaurarlo en Supabase.
          </p>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#F0D4DA] bg-[#FFF8F9] px-4 py-2 text-sm font-semibold text-[#530618] hover:bg-[#FFECEF]">
            <span>{backupFilename ? `Archivo: ${backupFilename}` : 'Seleccionar archivo .ipbak.json'}</span>
            <input type="file" accept=".json,.ipbak.json" className="hidden" onChange={handleSelectBackupFile} />
          </label>

          {inspeccion && (
            <div
              className={`rounded-xl border p-3.5 text-xs whitespace-pre-line ${
                inspeccion.firmaIntegra
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {inspeccion.resumen}
            </div>
          )}

          {(hasPerm('btnEjecutarRestore') || esAdmin) && inspeccion?.firmaIntegra && (
            <button
              type="button"
              disabled={busy}
              onClick={handleRestore}
              className="rounded-xl bg-[#530618] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#731028]"
            >
              Ejecutar RestoreBackup en Supabase
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
