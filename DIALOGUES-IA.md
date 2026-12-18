# Dialogues de Beat Hunter

## Jouer gratuitement

Les conversations, projets et décisions fonctionnent sans compte ni clé. Les répliques du jeu dépendent du rôle, du calendrier, des contrats et des échanges passés. Les demandes de conseil et les propositions chiffrées utilisent directement les données de la partie. Le moteur du jeu garde la main sur les dépenses et les récompenses.

- Dans Messages, demande « On fait quoi ? » à Inès, « Notre projet ? » à un artiste engagé ou « Un concert à Toulouse ? » à Noé. Le bouton proposé prépare un brouillon. Une réservation nécessite toujours une validation dans Tournées.
- Un modèle français déjà disponible via `LanguageModel` peut enrichir les réponses sur l’appareil. Aucun téléchargement de modèle n’est demandé. Dans une discussion, ouvre le réglage de dialogue et choisis « Dialogues du jeu » pour rester en mode intégré. Le choix reste dans l’onglet.
- Le texte de secours est écrit dans la sauvegarde avant toute génération. Une réponse arrivée après un changement de conversation ou de journée est écartée. En cas d’échec, la réponse intégrée reste visible. Une panne du service distant fait repasser les messages suivants en local.
- Le mode Qwen demande un choix explicite. S’il est activé, Vercel et Cloudflare reçoivent le message, le rôle, des faits de jeu, les six derniers échanges et éventuellement un souvenir pertinent. Le filtre ne garantit pas de retirer toutes les données personnelles.

## Garde-fous du service distant

**Configuration livrée avec accès distant désactivé.** Les deux valeurs de `cloudflare/wrangler.toml` sont à zéro. Aucun secret ni déploiement du compteur ne fait partie du jeu. Sans vérification de la gratuité du compte et de la consommation maximale par message, conserver ces valeurs et laisser `DIALOGUE_CLOUD_ENABLED` absent ou à `false`.

Le serveur attend les secrets `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `DIALOGUE_QUOTA_SECRET`, une URL HTTPS `DIALOGUE_QUOTA_URL` terminée par `/reserve` et l’activation explicite `DIALOGUE_CLOUD_ENABLED=true`. Le Worker attend le même secret sous `QUOTA_SECRET`. Aucun secret dans le code ou les variables `VITE_`. Le GET indique la présence de la configuration côté serveur. Seul un POST validé, autorisé et préalablement réservé peut atteindre le modèle.

Toutes les instances et tous les environnements utilisant le même compte doivent partager le même Worker et le même espace de stockage. Le Durable Object nommé `beat-hunter-account-global` réserve sous transaction une requête et `RESERVED_NEURONS_PER_CALL` unités théoriques. Les plafonds du code sont le plus petit de `DAILY_CALL_LIMIT` et 100 appels, et 8 000 unités réservées par jour UTC. Le débit par IP reste un filtre d’appoint. Une réservation reste consommée en cas d’erreur. Le serveur bloque les appels si le compteur est indisponible ou si le plafond est atteint.

Ces limites n’établissent aucun plafond de facturation. La consommation réelle dépend du modèle et du fournisseur. Les autres applications du compte, les appels en vol au changement de jour ou une réservation sous-estimée peuvent fausser le budget. Les chiffres des tests sont fictifs. Laisser le service distant éteint pour garantir l’absence de frais d’inférence externe.

## Vérification hors ligne

Une fois les dépendances installées, exécuter `npm test -- --run`, `node --test quota.offline.mjs`, `npx --no-install tsc --noEmit` et `npm run build`. Les tests du modèle et du serveur emploient des doubles locaux. Les tests Node simulent le stockage transactionnel. Le script historique `ai-check.ts` est bloqué par défaut. Avec `ALLOW_LIVE_CHECK=true` et la configuration serveur complète, il tenterait jusqu’à six véritables générations soumises au même compteur.

Pour tester dans un navigateur, charger la version compilée une première fois en ligne puis vérifier le rechargement hors connexion, la reprise des messages, la lecture des conseils et l’absence de requête distante de génération. Tester séparément les réponses HTTP 429 et les délais dépassés avec des services simulés.
