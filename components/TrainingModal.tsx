import React, { useState } from 'react';
import { Talent, SkillType } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  roster: Talent[];
  onTrain: (artistId: string, skill: SkillType, cost: number) => void;
}

const TrainingModal: React.FC<Props> = ({ open, onClose, roster, onTrain }) => {
  const [selectedId, setSelectedId] = useState<string | null>(roster[0]?.id || null);
  const [selectedSkill, setSelectedSkill] = useState<SkillType>(SkillType.Production);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-6">
      <div className="max-w-2xl w-full bg-slate-900 rounded-2xl p-6 border border-white/10">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">Sessions Studio (Boost)</h3>
          <button onClick={onClose} className="text-slate-400">Fermer</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-slate-300">Artiste</label>
            <select value={selectedId || ''} onChange={(e) => setSelectedId(e.target.value)} className="w-full mt-2 p-3 rounded-lg bg-white/5">
              {roster.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-sm text-slate-300">Compétence</label>
            <select value={selectedSkill} onChange={(e) => setSelectedSkill(e.target.value as SkillType)} className="w-full mt-2 p-3 rounded-lg bg-white/5">
              {Object.values(SkillType).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <p className="text-slate-400 mt-4">Sessions payantes : augmente l'XP de la compétence choisie. Le coût est calculé selon le niveau actuel.</p>

        <div className="flex gap-3 mt-6">
          <button
            onClick={() => {
              if (!selectedId) return;
              // caller will compute actual cost (we pass placeholder)
              onTrain(selectedId, selectedSkill, 0);
            }}
            className="bg-emerald-500 py-3 px-4 rounded-lg font-bold"
          >
            Lancer la session
          </button>
          <button onClick={onClose} className="py-3 px-4 bg-white/5 rounded-lg">Annuler</button>
        </div>
      </div>
    </div>
  );
};

export default TrainingModal;
