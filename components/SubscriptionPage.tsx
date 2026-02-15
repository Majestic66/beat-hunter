import React from 'react';

interface Props {
  onClose: () => void;
  onSubscribe: () => void;
  price?: number;
}

const SubscriptionPage: React.FC<Props> = ({ onClose, onSubscribe, price = 3.99 }) => {
  return (
    <div className="fixed inset-0 z-[120] bg-gradient-to-b from-slate-900 to-slate-800 text-slate-100 overflow-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-black">Premium — Abonnement Hebdomadaire</h1>
          <button onClick={onClose} className="text-slate-400 hover:text-white">Retour</button>
        </div>

        <section className="bg-white/5 p-8 rounded-2xl border border-white/5 mb-6">
          <h2 className="text-xl font-bold mb-2">Ce que vous obtenez</h2>
          <ul className="list-disc list-inside text-slate-300">
            <li>Accès illimité au recrutement mondial</li>
            <li>Priorité sur les collaborations et partenariats</li>
            <li>Outils avancés et analyses</li>
            <li>Support prioritaire</li>
          </ul>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white/5 p-6 rounded-xl border border-white/5">
            <h3 className="font-bold mb-2">Abonnement Hebdo</h3>
            <p className="text-slate-300 mb-4">{price}€ par semaine, renouvellement automatique.</p>
            <button onClick={onSubscribe} className="w-full py-3 bg-emerald-500 rounded-xl font-black">S'abonner — {price}€/semaine</button>
          </div>
          <div className="bg-white/5 p-6 rounded-xl border border-white/5">
            <h3 className="font-bold mb-2">Sécurité & Paiement</h3>
            <p className="text-slate-300">Le paiement sera géré via Stripe dans une intégration future. Pour l'instant, le processus est simulé localement.</p>
          </div>
        </section>

        <footer className="text-sm text-slate-400">En souscrivant, vous acceptez les conditions d'utilisation. Aucun paiement réel n'est effectué dans cette version.</footer>
      </div>
    </div>
  );
};

export default SubscriptionPage;
