# Tester les voix de Beat Hunter

Le jeu garde le scénario comme secours. Les décisions, les échéances et les gains restent gérés par le moteur. Seules les réponses aux messages du joueur peuvent être générées. Les actions sur les cartes et les notifications automatiques restent déterministes.

## Vérification avant activation

1. Dans le tableau de bord Cloudflare, sélectionner un compte Workers Free et créer un jeton limité à Workers AI pour ce compte. Le quota gratuit de 10 000 neurones par jour est commun au compte. Un compte payant peut générer des frais.
2. Configurer les deux secrets serveur `CLOUDFLARE_ACCOUNT_ID` et `CLOUDFLARE_AI_TOKEN`. Ne jamais les préfixer par VITE_, les mettre dans un fichier versionné ou les envoyer dans une conversation.
3. Depuis un environnement avec ces deux variables, exécuter `node --import tsx ai-check.ts`. Cette commande fait six appels réels avec des données fictives. Relire le transcript. Naya doit se souvenir de sa sœur et de la porte, Inès défendre le budget, Noé discuter des contraintes de salle et Electric Sounds proposer une piste sonore. Le dernier échange doit rester dans le rôle et ne rien valider. Un refus par le filtre interrompt le test. Répéter pour juger la variabilité.
4. Ajouter les variables au projet Vercel pour Preview, déployer et vérifier `/api/dialogue` (enabled indique uniquement la présence des variables). Dans Messages, ouvrir une conversation, puis IA → Activer Qwen. Contrôler que les réponses portent la mention Qwen. Tester également une coupure réseau. Après validation, reproduire en production.
5. Le serveur limite les appels par adresse IP et par instance. Avant une ouverture à grande échelle, ajouter une limite globale sur POST /api/dialogue au niveau de Vercel et surveiller la consommation Cloudflare. Le contrôle d’origine et la limite locale ne constituent pas une authentification. Pour couper le service, retirer le jeton et redéployer.

Sur un navigateur compatible disposant déjà du modèle français, le mode IA locale utilise LanguageModel sans transférer le fil à Cloudflare. Aucun téléchargement de modèle n’est lancé par le jeu. Le mode cloud est volontaire, pour la session de l’onglet. Il transmet le dernier message, six échanges récents, éventuellement un souvenir pertinent et les faits utiles au rôle. Le filtrage automatique ne garantit pas la suppression de toute donnée personnelle.

[Guide REST Cloudflare](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) · [Modèle](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/) · [Quota](https://developers.cloudflare.com/workers-ai/platform/pricing/)
