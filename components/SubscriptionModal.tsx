import React from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubscribe: () => void;
  price?: number;
}

const SubscriptionModal: React.FC<Props> = ({ open, onClose, onSubscribe, price = 3.99 }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/60">
      <div className="max-w-md w-full glass p-6 rounded-3xl border border-white/10">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-black text-white">Passez au Premium</h3>
          <button onClick={onClose} className="text-slate-400">Fermer</button>
        </div>
        <p className="text-slate-300 mb-4">Débloque l'accès au recrutement d'artistes hors France. Paiement récurrent — {price}€ / semaine.</p>
        <ul className="text-slate-400 mb-6 list-disc list-inside">
          <li>Recrutement mondial illimité</li>
          <li>Priorité sur les collaborations</li>
          <li>Accès aux outils avancés</li>
        </ul>
        <div className="flex gap-3">
          <button onClick={onSubscribe} className="flex-1 py-3 bg-emerald-500 rounded-xl font-bold text-white">S'abonner — {price}€/semaine</button>
          <button onClick={onClose} className="py-3 px-4 bg-white/5 rounded-xl font-bold">Annuler</button>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionModal;
