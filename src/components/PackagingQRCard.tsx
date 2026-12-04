import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download } from 'lucide-react';

export const PackagingQRCard: React.FC = () => {
  const defaultUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://ais-pre-23mzj7kvmbjnti62n44x2i-634814630102.europe-west2.run.app';

  const [targetUrl, setTargetUrl] = useState<string>(defaultUrl);
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [qrSvgText, setQrSvgText] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const cleanUrl = targetUrl.trim() || defaultUrl;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(cleanUrl, {
      errorCorrectionLevel: 'H',
      margin: 3,
      width: 512,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrPngUrl(url);
      })
      .catch(() => {
        if (active) setQrPngUrl('');
      });

    QRCode.toString(cleanUrl, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      margin: 3,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((svg) => {
        if (active) setQrSvgText(svg);
      })
      .catch(() => {
        if (active) setQrSvgText('');
      });

    return () => {
      active = false;
    };
  }, [cleanUrl]);

  const handleDownloadPng = () => {
    if (!qrPngUrl) return;
    const link = document.createElement('a');
    link.href = qrPngUrl;
    link.download = 'twistd-packaging-qr.png';
    link.click();
  };

  const handleDownloadSvg = () => {
    if (!qrSvgText) return;
    const blob = new Blob([qrSvgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'twistd-packaging-qr.svg';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="grid grid-cols-1 items-center gap-8 rounded-xl border border-slate-800 bg-slate-900/70 p-6 md:grid-cols-12 md:p-8">
      <div className="flex flex-col items-center md:col-span-4">
        <div className="w-full max-w-[220px] rounded-xl bg-white p-3.5 shadow-lg">
          {qrPngUrl ? (
            <img
              src={qrPngUrl}
              alt="QR code imprimable vers le jeu TwisTD"
              className="aspect-square w-full rounded object-contain"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center rounded bg-slate-100 text-xs text-slate-500">
              Génération...
            </div>
          )}
        </div>
      </div>

      <div className="md:col-span-8">
        <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
          QR Code Gratuit pour ton Tube TwisTD
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Télécharge ce QR code haute résolution (PNG ou SVG) pour l&apos;imprimer sur ton emballage ou sous le couvercle. Quand un client le scanne avec son téléphone, il ouvre directement le jeu TwisTD et peut l&apos;installer sur son mobile.
        </p>

        <div className="mt-4">
          <label
            htmlFor="packaging-qr-url"
            className="block text-xs font-medium text-slate-300"
          >
            Lien du jeu encodé dans le QR code
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="packaging-qr-url"
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://jouer.twistd.fr"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copié' : 'Copier'}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!qrPngUrl}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Télécharger PNG (Impression)
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            disabled={!qrSvgText}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Télécharger SVG (Vectoriel)
          </button>
        </div>
      </div>
    </div>
  );
};
