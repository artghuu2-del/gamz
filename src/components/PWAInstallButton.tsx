import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white ring-1 ring-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
        Installer l&apos;Appli
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
        {isIOS ? 'Installer sur iPhone' : 'Installer sur Mobile'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-install-guide-title" className="font-display text-lg font-bold text-white">
                Installer TwisTD sur ton téléphone
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fermer les instructions"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-slate-300">
                <li>1. Appuie sur le bouton <strong>Partager</strong> en bas de Safari.</li>
                <li>2. Fais défiler et choisis <strong>Sur l&apos;écran d&apos;accueil</strong>.</li>
                <li>3. Confirme avec <strong>Ajouter</strong> pour jouer comme une appli, même hors ligne.</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-slate-300">
                <li>1. Ouvre le menu de ton navigateur (⋮ en haut à droite).</li>
                <li>2. Choisis <strong>Installer l&apos;application</strong> ou <strong>Ajouter à l&apos;écran d&apos;accueil</strong>.</li>
                <li>3. L&apos;icône TwisTD s&apos;ajoute directement sur ton téléphone.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-amber-400 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
