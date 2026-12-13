export const RESOURCE_META = {
  tenants: { title: 'Tenants', singular: 'Tenant', description: 'Manage tenant identity, workspace defaults and storage configuration.' },
  users: { title: 'Users', singular: 'User', description: 'Manage platform and tenant user accounts.' },
  roles: { title: 'Roles', singular: 'Role', description: 'Manage role definitions and access assignments.' },
  permissions: { title: 'Permissions', singular: 'Permission', description: 'Manage platform permissions and resource actions.' },
}
export const TENANT_DEFAULT = {
  tenantCode: '', tenantName: '', status: 'active',
  workspace: { defaultCurrency: 'INR', timezone: 'Asia/Kolkata' },
  storage: { provider: 'AWS_S3', bucketName: '', tenantIsolation: 'dedicated_bucket' },
}
export const tenantColumns = [
  { key: 'tenantName', label: 'Tenant name' }, { key: 'tenantCode', label: 'Tenant code' },
  { key: 'status', label: 'Status' }, { key: 'workspace.defaultCurrency', label: 'Currency' },
  { key: 'workspace.timezone', label: 'Timezone' }, { key: 'storage.provider', label: 'Storage' },
  { key: 'storage.bucketName', label: 'S3 bucket' }, { key: 'storage.tenantIsolation', label: 'Isolation' },
]
export const getPath = (obj, path) => path.split('.').reduce((v,k)=>v?.[k],obj)
export function inferColumns(rows) {
  const first = rows?.[0]
  if (!first) return []
  return Object.keys(first).filter(k => !['_id', 'id', '__v', 'createdAt', 'updatedAt'].includes(k)).map(key => ({ key, label: key.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase()) }))
}
