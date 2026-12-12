# RK Consulting Portal PWA

React + Vite + Tailwind CSS v4 starter portal with a REST API CRUD page and centralized EagleEPM API services.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

The production build is generated in `dist/`.

## EagleEPM REST API configuration

Default API base URL: `https://api.rk-tecs.com`

The centralized service layer is `src/services/api.js` and exports these clients:

```js
import { tenantsApi, rolesApi, usersApi, permissionsApi } from './services/api'

const tenants = await tenantsApi.list()
const roles = await rolesApi.list()
const users = await usersApi.list()
const permissions = await permissionsApi.list()

// Each client also provides get(id), create(data), update(id, data),
// patch(id, data), and remove(id).
```

| Resource | Endpoint |
|---|---|
| Tenants | `GET/POST /api/v1/tenants` |
| Roles | `GET/POST /api/v1/roles` |
| Users | `GET/POST /api/v1/users` |
| Permissions | `GET/POST /api/v1/permissions` |

For update and delete, the service appends `/{id}` to the selected resource endpoint. The generic CRUD page uses the endpoint selected in **API Settings**; it defaults to Tenants.

### Bearer authentication

Open **API Settings**, keep the base URL as `https://api.rk-tecs.com`, select the desired resource endpoint, and paste the JWT into the access-token field. The service adds:

```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
Accept: application/json
Content-Type: application/json
```

The supplied token has deliberately not been embedded in source code or this ZIP. A privileged JWT in a browser bundle or committed file can be extracted by anyone who receives the application. The API Settings field stores the token in this browser's localStorage for development convenience only. Use short-lived user tokens from a real login flow for production. Since a live-looking privileged token was shared in chat, rotate/revoke it after testing if it is still valid.

## Backend requirements

- Configure API Gateway CORS for the portal's deployed origin and allow `Authorization`, `Content-Type`, and `Accept` headers.
- Confirm the API's actual update/delete route format and request/response schemas; the client currently assumes `/{id}` and JSON CRUD bodies.
- Enforce authorization and tenant isolation on the backend. Never rely on client-side controls for security.

## Demo mode

If the API base URL is cleared, the generic CRUD page uses localStorage sample records. This is only for UI testing, not shared persistence or production use.

## Tenant CRUD schema

The REST API page now consumes the tenants response envelope (`{ data: [...], pagination: {...} }`) and renders MongoDB `_id`, `tenantCode`, `tenantName`, `status`, `workspace.defaultCurrency`, `workspace.timezone`, `storage.provider`, `storage.bucketName`, and `storage.tenantIsolation`.

Create and update forms submit the matching nested JSON structure:

```json
{
  "tenantCode": "RKCONSULTING",
  "tenantName": "RK Consulting",
  "status": "active",
  "workspace": { "defaultCurrency": "INR", "timezone": "Asia/Kolkata" },
  "storage": { "provider": "AWS_S3", "bucketName": "eagleepc-rkconsulting-documents", "tenantIsolation": "dedicated_bucket" }
}
```

The backend generates `_id`; the UI uses that value for `PUT /api/v1/tenants/{_id}` and `DELETE /api/v1/tenants/{_id}`. Confirm those write routes and accepted fields against the backend contract.
