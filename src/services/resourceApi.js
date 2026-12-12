import { http, API_RESOURCES } from './httpClient'

export const resourceApi = Object.fromEntries(Object.entries(API_RESOURCES).map(([key, path]) => [key, {
  list: params => http.get(path, { params }).then(r => r.data),
  get: id => http.get(`${path}/${encodeURIComponent(id)}`).then(r => r.data),
  create: payload => http.post(path, payload).then(r => r.data),
  update: (id, payload) => http.put(`${path}/${encodeURIComponent(id)}`, payload).then(r => r.data),
  patch: (id, payload) => http.patch(`${path}/${encodeURIComponent(id)}`, payload).then(r => r.data),
  remove: id => http.delete(`${path}/${encodeURIComponent(id)}`).then(r => r.data),
}]))

export function unwrapList(response) {
  if (Array.isArray(response)) return { rows: response, pagination: null }
  if (Array.isArray(response?.data)) return { rows: response.data, pagination: response.pagination || null }
  if (Array.isArray(response?.items)) return { rows: response.items, pagination: response.pagination || null }
  if (Array.isArray(response?.results)) return { rows: response.results, pagination: response.pagination || null }
  return { rows: [], pagination: response?.pagination || null }
}
