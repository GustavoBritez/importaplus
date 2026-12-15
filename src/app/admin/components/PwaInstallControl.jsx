'use client';

import { useEffect, useState } from 'react';

function detectPlatform() {
  if (typeof navigator === 'undefined') return { os: 'desktop', isSafari: false, isIos: false, isMac: false };
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && navigator.maxTouchPoints > 1);
  const isMac = !isIos && /Mac/i.test(platform);
  const isWindows = /Win/i.test(platform) || /Windows/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Brave|Firefox/i.test(ua);
  return {
    os: isIos ? 'iOS' : isMac ? 'macOS' : isWindows ? 'Windows' : 'Desktop',
    isSafari,
    isIos,
    isMac
  };
}

export default function PwaInstallControl({ variant = 'header' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [highlightInstall, setHighlightInstall] = useState(false);
  const [platform, setPlatform] = useState({ os: 'Desktop', isSafari: false, isIos: false, isMac: false });

  useEffect(() => {
    const detected = detectPlatform();
    setPlatform(detected);

    const checkStandalone = () => {
      const standalone =
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator?.standalone === true;
      setIsInstalled(Boolean(standalone));
      return Boolean(standalone);
    };
    const alreadyInstalled = checkStandalone();

    const params = new URLSearchParams(window.location.search);
    if (params.get('install') === '1' && !alreadyInstalled) {
      setHighlightInstall(true);
      if (detected.isSafari || detected.isIos) {
        setShowGuide(true);
      }
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/admin-sw.js', { scope: '/admin' })
        .catch(() => {});
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      setInstalling(true);
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setIsInstalled(true);
          setDeferredPrompt(null);
        }
      } catch {
        setShowGuide(true);
      } finally {
        setInstalling(false);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'login' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installing}
          className={`w-full flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition active:scale-[0.99] ${
            highlightInstall
              ? 'border-[#530618] bg-[#530618] text-white shadow-md hover:bg-[#731028] ring-4 ring-[#530618]/20'
              : 'border-[#F0D4DA] bg-[#FFF8F9] text-[#530618] hover:bg-[#FFECEF]'
          }`}
        >
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
          </svg>
          <span>
            {installing
              ? 'Abriendo instalador...'
              : deferredPrompt
                ? 'Instalar app en esta computadora (1 clic)'
                : `Instalar como app en ${platform.os === 'macOS' ? 'Mac' : platform.os === 'Windows' ? 'Windows' : 'tu dispositivo'}`}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0D4DA] bg-[#FFF8F9] px-3 py-1.5 text-xs font-semibold text-[#530618] transition hover:bg-[#FFECEF]"
          title="Crear acceso directo como aplicación de escritorio en Windows o Mac"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
          </svg>
          <span>{deferredPrompt ? 'Instalar App' : 'Instalar en PC / Mac'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center gap-3">
              <img
                src="/admin-icons/icon-192.png"
                alt="IMPORTA+ Admin"
                className="h-12 w-12 rounded-xl border border-[#F0D4DA] shadow-sm"
              />
              <div>
                <h3 className="text-base font-bold text-[#1D1D1F]">Instalar IMPORTA+ Admin</h3>
                <p className="text-xs text-[#6E6E73]">Acceso directo sin bloqueos ni descargas</p>
              </div>
            </div>

            {platform.isIos ? (
              <ol className="space-y-2.5 rounded-xl bg-[#F5F5F7] p-4 text-sm text-[#1D1D1F]">
                <li>
                  <strong className="text-[#530618]">1.</strong> Tocá el botón <strong>Compartir</strong> (cuadro con flecha hacia arriba) en Safari.
                </li>
                <li>
                  <strong className="text-[#530618]">2.</strong> Elegí <strong>&ldquo;Agregar a inicio&rdquo;</strong> y tocá <strong>Agregar</strong>.
                </li>
              </ol>
            ) : platform.isMac && platform.isSafari ? (
              <ol className="space-y-2.5 rounded-xl bg-[#F5F5F7] p-4 text-sm text-[#1D1D1F]">
                <li>
                  <strong className="text-[#530618]">1.</strong> En la barra superior de Safari, hacé clic en <strong>Archivo</strong> (File).
                </li>
                <li>
                  <strong className="text-[#530618]">2.</strong> Elegí <strong>&ldquo;Agregar al Dock...&rdquo;</strong> (Add to Dock) y confirmá en <strong>Agregar</strong>.
                </li>
                <li className="text-xs text-[#6E6E73]">
                  Te quedará el ícono oficial de IMPORTA+ directo en el Dock de tu Mac como una app más.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 rounded-xl bg-[#F5F5F7] p-4 text-sm text-[#1D1D1F]">
                <li>
                  <strong className="text-[#530618]">1.</strong> En <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong>, mirá el extremo derecho de la barra de dirección web.
                </li>
                <li>
                  <strong className="text-[#530618]">2.</strong> Hacé clic en el ícono de <strong>Instalar IMPORTA+ Admin</strong> (o menú <strong>⋮ → Guardar y compartir → Instalar página como aplicación</strong>).
                </li>
                <li className="text-xs text-[#6E6E73]">
                  Se crea automáticamente el ícono en tu escritorio y menú inicio sin alertas de Windows ni de Mac.
                </li>
              </ol>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-xl bg-[#530618] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#731028]"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
