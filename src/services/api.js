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

const defaultSettings = { baseUrl: API_BASE_URL, endpoint: API_RESOURCES.tenants, token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZXYtYWRtaW4tMDAxIiwidGVuYW50Q29kZSI6IlJLQ09OU1VMVElORyIsInRlbmFudElkIjoiNmIwOTMwY2I4ZmZiYTllMTEwNjc3MWE5IiwicGxhdGZvcm1Sb2xlIjoiUExBVEZPUk1fU1VQRVJfQURNSU4iLCJwZXJtaXNzaW9ucyI6WyIqIl19.huErnMu73bFc0qfr9fsX3ohAogqc3TbSamLE2qkKuuI' }
export const getSettings = () => {
	try { return { ...defaultSettings, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}) } }
	catch { return { ...defaultSettings } }
}
export const saveSettings = settings => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))

const demoSeed = [
	{ id: 'TEN-1001', name: 'RK Consulting', code: 'RKCONSULTING', description: 'Primary organization tenant', status: 'Active', updatedAt: '09 Dec 2026' },
	{ id: 'TEN-1002', name: 'EagleEPM Demo', code: 'EAGLEEPM', description: 'Product demonstration tenant', status: 'Active', updatedAt: '08 Dec 2026' },
	{ id: 'TEN-1003', name: 'Test Workspace', code: 'TESTSPACE', description: 'Internal testing workspace', status: 'Inactive', updatedAt: '06 Dec 2026' },
]
const localRead = () => { const rows = localStorage.getItem(DATA_KEY); if (!rows) { localStorage.setItem(DATA_KEY, JSON.stringify(demoSeed)); return demoSeed } return JSON.parse(rows) }
const localWrite = rows => localStorage.setItem(DATA_KEY, JSON.stringify(rows))

async function request(resource, method = 'GET', id = null, body = undefined) {
	const cfg = getSettings()
	const endpoint = resource || cfg.endpoint || API_RESOURCES.tenants
	if (!cfg.baseUrl.trim()) {
		const rows = localRead()
		if (method === 'GET') return rows
		if (method === 'POST') { const record = { ...body, id: `TEN-${Date.now().toString().slice(-6)}`, updatedAt: new Date().toLocaleDateString('en-GB') }; localWrite([record, ...rows]); return record }
		if (method === 'PUT' || method === 'PATCH') { const record = { ...body, id, updatedAt: new Date().toLocaleDateString('en-GB') }; localWrite(rows.map(row => String(row.id) === String(id) ? record : row)); return record }
		if (method === 'DELETE') { localWrite(rows.filter(row => String(row.id) !== String(id))); return { success: true } }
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
