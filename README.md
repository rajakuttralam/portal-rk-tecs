# RK Consulting Portal PWA

React + Vite + Tailwind CSS + Redux Toolkit + Axios.

## Install and run

```bash
npm install
npm run dev
```

## Architecture

- `src/services/httpClient.js` — shared Axios instance and request/response interceptors. The request interceptor reads the current API settings and attaches `Authorization: Bearer <token>` to every request.
- `src/services/resourceApi.js` — resource-specific CRUD clients for tenants, users, roles, permissions, issues and documents.
- `src/features/resources/resourceSlice.js` — Redux Toolkit async thunks and normalized per-resource loading/error/data state.
- `src/features/resources/resourceConfig.js` — resource metadata and tenant, issue and document schemas.
- `src/features/resources/ResourcePage.jsx` — reusable list/search/create/update/delete UI. Tenants use the supplied schema; users, roles and permissions use a JSON editor until their exact schemas are provided.
- `src/app/store.js` — Redux store.

## API endpoints

Base URL: `https://api.rk-tecs.com`

- `GET/POST /api/v1/tenants`
- `GET/PUT/DELETE /api/v1/tenants/:id`
- Equivalent CRUD routes for `/api/v1/users`, `/api/v1/roles`, `/api/v1/permissions`, `/api/v1/issues` and `/api/v1/documents`.

The UI expects list responses as an array or `{ data: [], pagination: {} }`. If the backend uses a different response envelope, update `unwrapList()` in `src/services/resourceApi.js`.

## Authentication

Open **API Settings** and enter the base URL and JWT access token. The token is stored in browser localStorage for this development portal. Do not hardcode privileged tokens in source control or a production frontend. Use short-lived user tokens and a secure authentication/session design for production.

## Build

```bash
npm run build
```

Ensure API Gateway CORS allows the portal origin and required methods/headers (`Authorization`, `Content-Type`, `Accept`). Confirm the backend supports PUT and DELETE at `/:id`; adjust `resourceApi.js` if the backend uses PATCH or another route convention.

## Documents

The Documents module manages metadata using `documentId`, `tenantId`, `fileName`, `fileType`, `fileSize`, `bucketName`, `s3Key`, `module`, `referenceId`, `uploadedBy`, `uploadedAt` and `status`. Selecting a local file only populates file metadata; S3 upload is not implemented in this version. Document IDs are suggested by the frontend from the loaded document list; enforce unique sequence generation in the backend for concurrent creates.
