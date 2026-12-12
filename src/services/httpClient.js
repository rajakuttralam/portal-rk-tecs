import axios from 'axios'

const SETTINGS_KEY = 'rk-portal-api-settings'
export const API_BASE_URL = 'https://api.rk-tecs.com'
export const API_RESOURCES = {
	tenants: '/api/v1/tenants',
	users: '/api/v1/users',
	roles: '/api/v1/roles',
	permissions: '/api/v1/permissions',
}

export function readApiSettings() {
	try {
		return { baseUrl: API_BASE_URL, token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZXYtYWRtaW4tMDAxIiwidGVuYW50Q29kZSI6IlJLQ09OU1VMVElORyIsInRlbmFudElkIjoiNmIwOTMwY2I4ZmZiYTllMTEwNjc3MWE5IiwicGxhdGZvcm1Sb2xlIjoiUExBVEZPUk1fU1VQRVJfQURNSU4iLCJwZXJtaXNzaW9ucyI6WyIqIl19.huErnMu73bFc0qfr9fsX3ohAogqc3TbSamLE2qkKuuI', ...(JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}) }
	} catch {
		return { baseUrl: API_BASE_URL, token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZXYtYWRtaW4tMDAxIiwidGVuYW50Q29kZSI6IlJLQ09OU1VMVElORyIsInRlbmFudElkIjoiNmIwOTMwY2I4ZmZiYTllMTEwNjc3MWE5IiwicGxhdGZvcm1Sb2xlIjoiUExBVEZPUk1fU1VQRVJfQURNSU4iLCJwZXJtaXNzaW9ucyI6WyIqIl19.huErnMu73bFc0qfr9fsX3ohAogqc3TbSamLE2qkKuuI' }
	}
}
export function writeApiSettings(settings) {
	localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

// One Axios instance for all resources. The request interceptor attaches the latest JWT.
export const http = axios.create({ baseURL: API_BASE_URL, timeout: 30000, headers: { Accept: 'application/json', 'Content-Type': 'application/json' } })
http.interceptors.request.use(config => {
	const settings = readApiSettings()
	config.baseURL = (settings.baseUrl || API_BASE_URL).replace(/\/$/, '')
	const token = settings.token?.trim()
	if (token) config.headers.Authorization = `Bearer ${token}`
	else delete config.headers.Authorization
	return config
})
http.interceptors.response.use(
	response => response,
	error => {
		const status = error.response?.status
		const serverMessage = error.response?.data?.message || error.response?.data?.error
		if (status === 401) error.message = 'Authentication failed (401). Check or refresh the Bearer token in API Settings.'
		else if (status === 403) error.message = `Access forbidden (403). Check JWT permissions and API Gateway route configuration. ${serverMessage || ''}`.trim()
		else if (status) error.message = `API ${status}: ${serverMessage || error.response?.statusText || error.message}`
		else if (error.code === 'ERR_NETWORK') error.message = 'Network/CORS error. Verify API Gateway availability and allowed portal origin.'
		return Promise.reject(error)
	}
)
