const SETTINGS_KEY = 'rk-portal-api-settings'
const DATA_KEY = 'rk-portal-demo-records'
export const getSettings = () => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || { baseUrl: '', endpoint: '/api/portal-items', token: '' } } catch { return { baseUrl: '', endpoint: '/api/portal-items', token: '' } } }
export const saveSettings = (settings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
const demoSeed = [
  { id: 'TEN-1001', name: 'RK Consulting', code: 'RKCONSULTING', description: 'Primary organization tenant', status: 'Active', updatedAt: '09 Dec 2026' },
  { id: 'TEN-1002', name: 'EagleEPM Demo', code: 'EAGLEEPM', description: 'Product demonstration tenant', status: 'Active', updatedAt: '08 Dec 2026' },
  { id: 'TEN-1003', name: 'Test Workspace', code: 'TESTSPACE', description: 'Internal testing workspace', status: 'Inactive', updatedAt: '06 Dec 2026' }
]
const localRead = () => { let rows = localStorage.getItem(DATA_KEY); if (!rows) { localStorage.setItem(DATA_KEY, JSON.stringify(demoSeed)); return demoSeed } return JSON.parse(rows) }
const localWrite = (rows) => localStorage.setItem(DATA_KEY, JSON.stringify(rows))
async function request(method, id, body) {
  const cfg = getSettings()
  if (!cfg.baseUrl.trim()) {
    let rows = localRead()
    if (method === 'GET') return rows
    if (method === 'POST') { const record = { ...body, id: `TEN-${Date.now().toString().slice(-6)}`, updatedAt: new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) }; localWrite([record, ...rows]); return record }
    if (method === 'PUT') { const record = { ...body, id, updatedAt: new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) }; localWrite(rows.map(r => String(r.id) === String(id) ? record : r)); return record }
    if (method === 'DELETE') { localWrite(rows.filter(r => String(r.id) !== String(id))); return { success: true } }
  }
  const url = `${cfg.baseUrl.replace(/\/$/, '')}/${cfg.endpoint.replace(/^\//, '')}${id ? `/${encodeURIComponent(id)}` : ''}`
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...(cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
  if (!response.ok) { const message = await response.text(); throw new Error(`API ${response.status}: ${message || response.statusText}`) }
  if (response.status === 204) return null
  return response.json()
}
export const api = { list: () => request('GET'), create: (data) => request('POST', null, data), update: (id, data) => request('PUT', id, data), remove: (id) => request('DELETE', id) }
