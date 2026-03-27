# Movie Search App

React + Vite movie search app using OMDb for movie data and Appwrite for trending search metrics.

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` from `.env.example`

3. Start development:

```bash
npm run dev
```

For local development, the frontend uses `VITE_OMDB_API_KEY`.

## Vercel deployment

Set these environment variables in Vercel:

- `OMDB_API_KEY`
- `VITE_APPWRITE_PROJECT_ID`
- `VITE_APPWRITE_DATABASE_ID`
- `VITE_APPWRITE_COLLECTION_ID`

In production, the app uses the serverless route `/api/omdb`, so your OMDb key is kept on the server and is not exposed in the browser bundle.

## Appwrite setup

Add these URLs as Web platforms in Appwrite:

- `http://localhost:5173`
- your Vercel deployment URL

If you do not add both, Appwrite requests for trending/search metrics can fail because of CORS.
