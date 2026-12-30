# MindTrace

MindTrace is an academic intelligence platform for students to capture learning mistakes, plan revisions, and track exam readiness. This repository contains a React frontend and an Express/MongoDB backend.

## Project structure

- `frontend/` — React 18 application built with Vite.
- `backend/` — Express API, MongoDB models, authentication, and learning services.

## Requirements

- Node.js 20.19 or newer
- MongoDB instance for backend features

## Run locally

1. Configure the backend environment:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   Edit `backend/.env` and set your MongoDB connection string, separate random JWT secrets, and email provider credentials. Keep this file private; it is ignored by Git.

2. Install and start the backend in one terminal:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

3. Install and start the frontend in another terminal:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

The Vite development server runs at `http://localhost:5173` and proxies API requests to the backend at `http://localhost:5000`.

## Production build

```sh
cd frontend
npm run build
```

See [frontend/README.md](frontend/README.md) for frontend details and [backend/README.md](backend/README.md) for API configuration, routes, and security notes.

## Environment files

Use the example files as templates. Never commit real credentials, tokens, or private keys:

- `backend/.env.example`
- `frontend/.env.example`
