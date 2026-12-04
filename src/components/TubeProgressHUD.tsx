import React from 'react';

interface TubeProgressHUDProps {
  tierFromage: boolean;
  tierPaprika: boolean;
  tierBarbecue: boolean;
  tubesCompleted: number;
}

export const TubeProgressHUD: React.FC<TubeProgressHUDProps> = ({
  tierFromage,
  tierPaprika,
  tierBarbecue,
  tubesCompleted,
}) => {
  return (
    <div
      className="flex items-center gap-2.5"
      aria-label={`Tube actuel : Fromage ${tierFromage ? 'capturé' : 'manquant'}, Paprika ${
        tierPaprika ? 'capturé' : 'manquant'
      }, Barbecue ${tierBarbecue ? 'capturé' : 'manquant'}`}
    >
      {/* 3-tier vertical miniature tube */}
      <div className="flex w-7 flex-col overflow-hidden rounded border border-slate-600 bg-slate-950 p-[2px] gap-[2px]">
        <span
          className={`block h-2.5 w-full rounded-t-[2px] transition-colors ${
            tierFromage ? 'bg-amber-400' : 'bg-slate-800'
          }`}
          title="Étage 1 : Fromage (Jaune)"
        />
        <span
          className={`block h-2.5 w-full transition-colors ${
            tierPaprika ? 'bg-red-500' : 'bg-slate-800'
          }`}
          title="Étage 2 : Paprika Épicé (Rouge)"
        />
        <span
          className={`block h-2.5 w-full rounded-b-[2px] transition-colors ${
            tierBarbecue ? 'bg-emerald-500' : 'bg-slate-800'
          }`}
          title="Étage 3 : Barbecue (Vert)"
        />
      </div>

      <div>
        <p className="text-xs text-slate-400">Tubes 3 Étages</p>
        <p className="font-mono text-base font-bold text-white tabular-nums">
          {tubesCompleted}
        </p>
      </div>
    </div>
  );
};
