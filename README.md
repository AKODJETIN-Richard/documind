# DocuMind

Démo en ligne : https://documind-two-sigma.vercel.app

Application IA qui résume un PDF et répond aux questions uniquement à partir de son contenu, sans hallucination.

## Fonctionnalités

- Upload PDF avec validation du type et de la taille, 50 Mo max
- Extraction du texte côté serveur
- Résumé Map-Reduce : découpage du document, résumé de morceaux répartis dans tout le texte, puis résumé final structuré
- Chat RAG : recherche des morceaux pertinents dans tout le document, réponse uniquement à partir de ces morceaux
- Réponse "Ce n'est pas dans le document" si l'information est absente
- Gestion du rate limit de l'API LLM avec pauses entre les appels

## Stack

- React, Next.js, TypeScript
- Tailwind CSS
- react-markdown pour l'affichage des réponses
- unpdf pour l'extraction PDF
- API Groq, modèle openai/gpt-oss-120b

## Sécurité

- La clé API reste côté serveur dans .env.local
- Elle n'est jamais exposée dans le navigateur
- Les fichiers .env sont ignorés par Git

## Lancer en local

    npm install

Créer un fichier .env.local avec GROQ_API_KEY=ta_cle_groq, puis :

    npm run dev

Ouvrir http://localhost:3000

## Limites connues

- La recherche RAG utilise les mots-clés, pas encore les embeddings
- Le texte du document voyage avec chaque question, pas encore de base de données
- Testé sur un PDF de 1376 pages et 1,9 million de caractères
