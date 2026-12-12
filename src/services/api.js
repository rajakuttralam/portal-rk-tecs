/**
 * RK Consulting Portal API service
 * All requests use the configured Bearer token and JSON headers.
 * Do not commit privileged tokens to source control or bundle them into Vite.
 */
const SETTINGS_KEY = 'rk-portal-api-settings'
const DATA_KEY = 'rk-portal-demo-records'

export const API_BASE_URL = 'https://api.rk-tecs.com'
export const API_RESOURCES = Object.freeze({
  tenants: '/api/v1/tenants',
  roles: '/api/v1/roles',
  users: '/api/v1/users',
  permissions: '/api/v1/permissions',
})

const defaultSettings = { baseUrl: API_BASE_URL, endpoint: API_RESOURCES.tenants, token: '' }
export const getSettings = () => {
  try { return { ...defaultSettings, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}) } }
  catch { return { ...defaultSettings } }
}
export const saveSettings = settings => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))

const demoSeed = [
  { _id: 'demo-tenant-001', tenantCode: 'RKCONSULTING', tenantName: 'RK Consulting', status: 'active', workspace: { defaultCurrency: 'INR', timezone: 'Asia/Kolkata' }, storage: { provider: 'AWS_S3', bucketName: 'eagleepc-rkconsulting-documents', tenantIsolation: 'dedicated_bucket' } },
  { _id: 'demo-tenant-002', tenantCode: 'EAGLEEPC', tenantName: 'Eagle EPC', status: 'active', workspace: { defaultCurrency: 'INR', timezone: 'Asia/Kolkata' }, storage: { provider: 'AWS_S3', bucketName: 'eagleepc-rkconsulting-documents', tenantIsolation: 'dedicated_bucket' } },
]
const localRead = () => { const rows = localStorage.getItem(DATA_KEY); if (!rows) { localStorage.setItem(DATA_KEY, JSON.stringify(demoSeed)); return demoSeed } return JSON.parse(rows) }
const localWrite = rows => localStorage.setItem(DATA_KEY, JSON.stringify(rows))

async function request(resource, method = 'GET', id = null, body = undefined) {
  const cfg = getSettings()
  const endpoint = resource || cfg.endpoint || API_RESOURCES.tenants
  if (!cfg.baseUrl.trim()) {
    const rows = localRead()
    if (method === 'GET') return rows
    if (method === 'POST') { const record = { ...body, _id: `demo-${Date.now()}` }; localWrite([record, ...rows]); return record }
    if (method === 'PUT' || method === 'PATCH') { const record = { ...body, _id: id }; localWrite(rows.map(row => String(row._id) === String(id) ? record : row)); return record }
    if (method === 'DELETE') { localWrite(rows.filter(row => String(row._id) !== String(id))); return { success: true } }
  }
  if (!cfg.token?.trim()) throw new Error('Missing Bearer token. Open API Settings and paste your JWT access token.')
  const root = `${cfg.baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`
  const url = `${root}${id !== null && id !== undefined ? `/${encodeURIComponent(id)}` : ''}`
  const response = await fetch(url, {
    method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.token.trim()}` },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
  if (!response.ok) {
    const message = await response.text()
    throw new Error(`API ${response.status} ${response.statusText}: ${message || 'Request failed'}`)
  }
  if (response.status === 204) return null
  const contentType = response.headers.get('content-type') || ''
  return contentType.includes('application/json') ? response.json() : response.text()
}

/** Create a CRUD client for any configured API resource. */
export const createResourceApi = resource => ({
  list: () => request(resource, 'GET'),
  get: id => request(resource, 'GET', id),
  create: data => request(resource, 'POST', null, data),
  update: (id, data) => request(resource, 'PUT', id, data),
  patch: (id, data) => request(resource, 'PATCH', id, data),
  remove: id => request(resource, 'DELETE', id),
})

// Named service clients for the EagleEPM platform resources.
export const tenantsApi = createResourceApi(API_RESOURCES.tenants)
export const rolesApi = createResourceApi(API_RESOURCES.roles)
export const usersApi = createResourceApi(API_RESOURCES.users)
export const permissionsApi = createResourceApi(API_RESOURCES.permissions)

// Backward-compatible client used by the generic CRUD page; follows API Settings endpoint.
export const api = {
  list: () => request(null, 'GET'),
  get: id => request(null, 'GET', id),
  create: data => request(null, 'POST', null, data),
  update: (id, data) => request(null, 'PUT', id, data),
  remove: id => request(null, 'DELETE', id),
}
