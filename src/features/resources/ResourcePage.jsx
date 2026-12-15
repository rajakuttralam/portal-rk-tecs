import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Plus, RefreshCw, Search, Pencil, Trash2, X, Save, Database } from 'lucide-react'
import { createRecord, deleteRecord, fetchResource, updateRecord } from './resourceSlice'
import { RESOURCE_META, TENANT_DEFAULT, tenantColumns, inferColumns, getPath } from './resourceConfig'

const SYSTEM_FIELDS = new Set(['_id', 'id', '__v', 'createdAt', 'updatedAt'])
const PERMISSION_ACTIONS = ['create', 'read', 'update', 'delete']
const isPermissionAction = key => PERMISSION_ACTIONS.includes(String(key).toLowerCase())
const cleanRecord = value => Object.fromEntries(Object.entries(value || {}).filter(([key]) => !SYSTEM_FIELDS.has(key)))
const blankLike = value => {
  if (Array.isArray(value)) return []
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => !SYSTEM_FIELDS.has(key)).map(([key, child]) => [key, blankLike(child)]))
  if (typeof value === 'boolean') return false
  if (typeof value === 'number') return 0
  return ''
}
const setAtPath = (object, path, value) => {
  const keys = path.split('.')
  const next = structuredClone(object || {})
  let cursor = next
  keys.forEach((key, index) => {
    if (index === keys.length - 1) cursor[key] = value
    else { cursor[key] = cursor[key] && typeof cursor[key] === 'object' ? cursor[key] : {}; cursor = cursor[key] }
  })
  return next
}
const getAtPath = (object, path) => path.split('.').reduce((value, key) => value?.[key], object)

export default function ResourcePage({ resource }) {
  const dispatch = useDispatch()
  const state = useSelector(s => s.resources[resource])
  const tenantState = useSelector(s => s.resources.tenants)
  const roleState = useSelector(s => s.resources.roles)
  const tenantRows = tenantState.rows || []
  const roleRows = roleState.rows || []
  const [query, setQuery] = useState(''), [modal, setModal] = useState(false), [editing, setEditing] = useState(null)
  const [tenantForm, setTenantForm] = useState(TENANT_DEFAULT)
  const [userForm, setUserForm] = useState({})
  const [jsonForm, setJsonForm] = useState('{}')
  const [memberships, setMemberships] = useState([])
  const [activeUserTab, setActiveUserTab] = useState('details')
  const [formError, setFormError] = useState('')
  const meta = RESOURCE_META[resource]

  useEffect(() => { dispatch(fetchResource({ resource })) }, [dispatch, resource])
  useEffect(() => {
    if (resource === 'users' && !tenantState.loaded && !tenantState.loading) {
      dispatch(fetchResource({ resource: 'tenants' }))
    }
    if (resource === 'users' && !roleState.loaded && !roleState.loading) {
      dispatch(fetchResource({ resource: 'roles' }))
    }
  }, [dispatch, resource, tenantState.loaded, tenantState.loading, roleState.loaded, roleState.loading])

  // Filter again at the rendering boundary so an API-provided _id can never become a visible column.
  const columns = (resource === 'tenants' ? tenantColumns : inferColumns(state.rows)).filter(column => !SYSTEM_FIELDS.has(column.key))
  const permissionInfoColumns = columns.filter(column => resource !== 'permissions' || (column.key !== 'actions' && !isPermissionAction(column.key)))
  const filtered = useMemo(() => state.rows.filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase())), [state.rows, query])
  const userTemplate = useMemo(() => cleanRecord(state.rows.find(row => row && Object.keys(cleanRecord(row)).length) || {}), [state.rows])
  const membershipTemplate = useMemo(() => {
    const sample = state.rows.find(row => Array.isArray(row.memberships) && row.memberships.length)?.memberships?.[0]
    return sample && typeof sample === 'object' ? cleanRecord(sample) : {}
  }, [state.rows])

  const openCreate = () => {
    setEditing(null); setFormError(''); setTenantForm(TENANT_DEFAULT); setJsonForm('{}')
    setUserForm(resource === 'permissions' ? permissionFormFromRows(state.rows) : blankLike(userTemplate)); setMemberships([]); setActiveUserTab('details'); setModal(true)
  }
  const openEdit = row => {
    setEditing(row); setFormError('')
    if (resource === 'tenants') {
      setTenantForm({ tenantCode: row.tenantCode || '', tenantName: row.tenantName || '', status: row.status || 'active', workspace: { defaultCurrency: row.workspace?.defaultCurrency || 'INR', timezone: row.workspace?.timezone || 'Asia/Kolkata' }, storage: { provider: row.storage?.provider || 'AWS_S3', bucketName: row.storage?.bucketName || '', tenantIsolation: row.storage?.tenantIsolation || 'dedicated_bucket' } })
    } else if (resource === 'users') {
      const copy = cleanRecord(row)
      setMemberships(Array.isArray(copy.memberships) ? copy.memberships.map(item => { const membership = typeof item === 'object' && item ? cleanRecord(item) : {}; const roleKey = ['roleIds', 'roles', 'roleId', 'role'].find(key => Object.prototype.hasOwnProperty.call(membership, key)) || 'roleIds'; return { ...membership, tenantId: item?.tenantId?._id ?? item?.tenantId ?? '', [roleKey]: normalizeRoleIds(item?.[roleKey] ?? item?.roleIds ?? item?.roles ?? item?.roleId) } }) : [])
      delete copy.memberships
      setUserForm(copy); setActiveUserTab('details')
    } else if (resource === 'permissions') { setUserForm(normalizePermissionRecord(cleanRecord(row))) } else { setUserForm(cleanRecord(row)); setJsonForm(JSON.stringify(cleanRecord(row), null, 2)) }
    setModal(true)
  }
  const submit = async event => {
    event.preventDefault(); setFormError('')
    let payload
    try { payload = resource === 'tenants' ? tenantForm : resource === 'users' ? { ...userForm, memberships: memberships.map(cleanRecord) } : ['roles', 'permissions'].includes(resource) ? userForm : JSON.parse(jsonForm) }
    catch { setFormError('Please enter a valid JSON object.'); return }
    const action = editing ? updateRecord({ resource, id: editing._id ?? editing.id, payload }) : createRecord({ resource, payload })
    const result = await dispatch(action)
    if ((editing ? updateRecord : createRecord).fulfilled.match(result)) { setModal(false); dispatch(fetchResource({ resource })) }
    else setFormError(result.payload?.message || 'Unable to save record')
  }
  const remove = async row => {
    const id = row._id ?? row.id
    if (!window.confirm(`Delete ${row.tenantName || row.name || row.email || id}? This cannot be undone.`)) return
    await dispatch(deleteRecord({ resource, id }))
  }
  const setTenant = (key, value) => setTenantForm(form => ({ ...form, [key]: value }))
  const setNested = (group, key, value) => setTenantForm(form => ({ ...form, [group]: { ...form[group], [key]: value } }))
  const updateUserField = (path, value) => setUserForm(form => setAtPath(form, path, value))
  const addMembership = () => setMemberships(items => [...items, { ...blankLike(membershipTemplate), tenantId: '', roleIds: [] }])

  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><div className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-600">EagleEPM · Administration</div><h1 className="mt-1 text-2xl font-bold text-slate-900">{meta.title}</h1><p className="mt-1 text-sm text-slate-500">{meta.description}</p></div><button className="btn btn-primary" onClick={openCreate}><Plus size={16}/> Add {meta.singular}</button></div>
    <div className="mb-4 grid gap-3 sm:grid-cols-3"><div className="card p-4"><div className="text-xs text-slate-400">Total {meta.title}</div><div className="mt-1 text-2xl font-bold text-slate-800">{state.rows.length}</div></div><div className="card p-4"><div className="text-xs text-slate-400">API resource</div><div className="mt-2 truncate font-mono text-xs text-slate-700">/api/v1/{resource}</div></div><div className="card p-4"><div className="text-xs text-slate-400">Connection</div><div className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500"/>Live API mode</div></div></div>
    <section className="card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-bold text-slate-800">{meta.title} records</h2><p className="mt-1 text-xs text-slate-400">List, create, update and delete through the EagleEPM REST API.</p></div><div className="flex gap-2"><div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="field pl-9 text-xs" placeholder={`Search ${meta.title.toLowerCase()}...`} value={query} onChange={event => setQuery(event.target.value)}/></div><button className="btn btn-muted" onClick={() => dispatch(fetchResource({ resource }))}><RefreshCw size={14}/></button></div></div>
      {state.error && <div className="m-4 rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-700">{state.error}</div>}
      <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left"><thead><tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">{permissionInfoColumns.map(column => <th key={column.key} className="px-4 py-3 font-bold">{column.label}</th>)}{resource === 'permissions' && PERMISSION_ACTIONS.map(action => <th key={action} className="px-4 py-3 text-center font-bold">{labelize(action)}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{state.loading ? <tr><td colSpan={permissionInfoColumns.length + (resource === 'permissions' ? PERMISSION_ACTIONS.length : 0) + 1} className="p-10 text-center text-sm text-slate-400">Loading from API...</td></tr> : filtered.length === 0 ? <tr><td colSpan={permissionInfoColumns.length + (resource === 'permissions' ? PERMISSION_ACTIONS.length : 0) + 1} className="p-10 text-center text-sm text-slate-400"><Database className="mx-auto mb-2" size={20}/>{state.loaded ? 'No records found.' : 'No data available.'}</td></tr> : filtered.map((row, index) => <tr key={row._id ?? row.id ?? index} className="hover:bg-slate-50/70">{permissionInfoColumns.map(column => <td key={column.key} className="max-w-[240px] truncate px-4 py-3 text-xs text-slate-700" title={String(getPath(row, column.key) ?? '')}>{formatCell(getPath(row, column.key))}</td>)}{resource === 'permissions' && PERMISSION_ACTIONS.map(action => { const enabled = Boolean(row.actions?.[action] ?? row[action]); return <td key={action} className="px-4 py-3 text-center"><span title={enabled ? `${labelize(action)} enabled` : `${labelize(action)} disabled`} className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold ${enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{enabled ? '✓' : '×'}</span></td> })}<td className="px-4 py-3"><div className="flex justify-end gap-1"><button className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" title="Edit" onClick={() => openEdit(row)}><Pencil size={14}/></button><button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete" onClick={() => remove(row)}><Trash2 size={14}/></button></div></td></tr>)}</tbody></table></div>
      <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">Showing {filtered.length} of {state.rows.length} records{state.pagination ? ` · API limit ${state.pagination.limit ?? '—'}, offset ${state.pagination.skip ?? '—'}` : ''}</div>
    </section>

    {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><div><h3 className="font-bold text-slate-900">{editing ? 'Update' : 'Create'} {meta.singular}</h3><p className="mt-1 text-xs text-slate-400">{resource === 'tenants' ? 'Tenant schema form' : resource === 'users' ? 'Complete the user and membership fields below.' : 'Structured fields based on the selected record.'}</p></div><button onClick={() => setModal(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>
      <form onSubmit={submit} className="max-h-[75vh] space-y-4 overflow-y-auto p-6">
        {resource === 'tenants' ? <div className="grid gap-4 sm:grid-cols-2"><Field label="Tenant name" required><input className="field" required value={tenantForm.tenantName} onChange={event => setTenant('tenantName', event.target.value)}/></Field><Field label="Tenant code" required><input className="field" required value={tenantForm.tenantCode} onChange={event => setTenant('tenantCode', event.target.value.toUpperCase().replace(/\s/g, '_'))}/></Field><Field label="Status"><select className="field" value={tenantForm.status} onChange={event => setTenant('status', event.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field><Field label="Default currency"><input className="field" value={tenantForm.workspace.defaultCurrency} onChange={event => setNested('workspace', 'defaultCurrency', event.target.value.toUpperCase())}/></Field><Field label="Timezone"><input className="field" value={tenantForm.workspace.timezone} onChange={event => setNested('workspace', 'timezone', event.target.value)}/></Field><Field label="Storage provider"><select className="field" value={tenantForm.storage.provider} onChange={event => setNested('storage', 'provider', event.target.value)}><option value="AWS_S3">AWS S3</option></select></Field><Field label="S3 bucket name"><input className="field" value={tenantForm.storage.bucketName} onChange={event => setNested('storage', 'bucketName', event.target.value)}/></Field><Field label="Tenant isolation"><select className="field" value={tenantForm.storage.tenantIsolation} onChange={event => setNested('storage', 'tenantIsolation', event.target.value)}><option value="dedicated_bucket">Dedicated bucket</option><option value="shared_bucket">Shared bucket</option></select></Field></div>
        : resource === 'users' ? <>
          <div className="flex gap-2 border-b border-slate-100 pb-3"><button type="button" onClick={() => setActiveUserTab('details')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${activeUserTab === 'details' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}>User Details</button><button type="button" onClick={() => setActiveUserTab('memberships')} className={`rounded-lg px-4 py-2 text-xs font-semibold ${activeUserTab === 'memberships' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}>Memberships <span className="ml-1 rounded-full bg-white/70 px-1.5 py-0.5">{memberships.length}</span></button></div>
          {activeUserTab === 'details' ? <ObjectFields value={userForm} onChange={setUserForm} emptyMessage="No user fields are available from the API yet. Use Add field to define the exact property names expected by your backend."/> : <div className="space-y-3"><div className="flex items-center justify-between"><div><h4 className="text-sm font-semibold text-slate-800">User memberships</h4><p className="mt-1 text-[10px] text-slate-400">Each membership is a separate set of form fields.</p></div><button type="button" className="btn btn-muted" onClick={addMembership}><Plus size={14}/> Add membership</button></div>{memberships.length === 0 ? <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">No memberships added yet.</div> : memberships.map((membership, index) => <div key={index} className="rounded-xl border border-slate-200 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-slate-700">Membership {index + 1}</span><button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Remove membership" onClick={() => setMemberships(items => items.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={14}/></button></div><ObjectFields value={membership} onChange={next => setMemberships(items => items.map((item, itemIndex) => itemIndex === index ? next : item))} tenantOptions={tenantRows} roleOptions={roleRows} emptyMessage="No membership fields found. Use Add field to add the exact membership properties required by your API."/></div>)}</div>}
        </> : ['roles', 'permissions'].includes(resource) ? <ObjectFields value={userForm} onChange={setUserForm} permissionMode={resource === 'permissions'} emptyMessage={`No ${meta.singular.toLowerCase()} fields are available from the API yet. Use Add field to define the exact property names expected by your backend.`}/> : <Field label="JSON payload" required><textarea className="field min-h-[300px] font-mono text-xs" spellCheck="false" value={jsonForm} onChange={event => setJsonForm(event.target.value)}/></Field>}
        {formError && <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{formError}</div>}{state.error && <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{state.error}</div>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" className="btn btn-muted" onClick={() => setModal(false)}>Cancel</button><button className="btn btn-primary" disabled={state.saving}><Save size={14}/>{state.saving ? 'Saving...' : editing ? 'Save changes' : 'Create record'}</button></div>
      </form></div></div>}
  </>
}

function ObjectFields({ value, onChange, emptyMessage, tenantOptions, roleOptions, permissionMode = false }) {
  const [newKey, setNewKey] = useState('')
  const entries = Object.entries(value || {}).filter(([key]) => !SYSTEM_FIELDS.has(key))
  const addField = () => {
    const key = newKey.trim()
    if (!key || SYSTEM_FIELDS.has(key) || Object.prototype.hasOwnProperty.call(value || {}, key)) return
    onChange({ ...(value || {}), [key]: isRoleField(key) ? [] : permissionMode && key === 'actions' ? { create: false, read: false, update: false, delete: false } : isPermissionAction(key) ? false : '' }); setNewKey('')
  }
  const update = (key, nextValue) => onChange({ ...(value || {}), [key]: nextValue })
  return <div className="space-y-3">
    {entries.length === 0 && <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">{emptyMessage}</p>}
    <div className="grid gap-3 sm:grid-cols-2">{entries.map(([key, fieldValue]) => {
      const isObject = fieldValue !== null && typeof fieldValue === 'object' && !Array.isArray(fieldValue)
      if (isObject) return <div key={key} className="sm:col-span-2 rounded-lg border border-slate-200 p-3"><div className="mb-2 text-xs font-semibold text-slate-700">{labelize(key)}</div><ObjectFields value={fieldValue} onChange={next => update(key, next)} tenantOptions={tenantOptions} roleOptions={roleOptions} permissionMode={permissionMode || key === 'actions'} emptyMessage={`No ${labelize(key).toLowerCase()} fields.`}/></div>
      const isBoolean = typeof fieldValue === 'boolean'
      const isAction = permissionMode && isPermissionAction(key) && isBoolean
      const isNumber = typeof fieldValue === 'number'
      const isArray = Array.isArray(fieldValue)
      const isTenantId = key === 'tenantId' && Array.isArray(tenantOptions)
      const isRoles = isRoleField(key)
      const selectedRoleIds = normalizeRoleIds(fieldValue)
      return <Field key={key} label={isTenantId ? 'Tenant' : isRoles ? 'Roles' : labelize(key)}><div className="flex items-center gap-2">{isAction ? <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={fieldValue} onChange={event => update(key, event.target.checked)}/><span>{fieldValue ? 'Enabled' : 'Disabled'}</span></label> : isTenantId ? <select className="field" value={fieldValue ?? ''} onChange={event => update(key, event.target.value)}><option value="">Select tenant</option>{tenantOptions.map(tenant => { const tenantId = tenant._id ?? tenant.id; return <option key={tenantId} value={tenantId}>{tenant.tenantName || tenant.tenantCode || tenantId}</option> })}</select> : isRoles ? <select multiple className="field min-h-[104px]" value={selectedRoleIds} onChange={event => update(key, Array.from(event.target.selectedOptions, option => option.value))}>{roleOptions.map(role => { const roleId = role._id ?? role.id; return <option key={roleId} value={roleId}>{role.roleName || role.name || role.title || role.code || roleId}</option> })}</select> : isBoolean ? <select className="field" value={String(fieldValue)} onChange={event => update(key, event.target.value === 'true')}><option value="true">True</option><option value="false">False</option></select> : <input className="field" type={isNumber ? 'number' : 'text'} value={isArray ? fieldValue.join(', ') : fieldValue ?? ''} placeholder={key} onChange={event => update(key, isNumber ? (event.target.value === '' ? '' : Number(event.target.value)) : isArray ? event.target.value.split(',').map(item => item.trim()).filter(Boolean) : event.target.value)}/>}</div>{isArray && <span className="mt-1 block text-[10px] text-slate-400">Enter multiple values separated by commas.</span>}{isTenantId && tenantOptions.length === 0 && <span className="mt-1 block text-[10px] text-amber-600">No tenants found. Create a tenant first or refresh the tenant list.</span>}{isRoles && <span className="mt-1 block text-[10px] text-slate-400">Select multiple roles using Ctrl (Windows) or Command (Mac).{roleOptions.length === 0 ? ' No roles found. Create roles first or refresh the role list.' : ''}</span>}</Field>
    })}</div>
    <div className="flex gap-2"><input className="field text-xs" placeholder="Add property name (e.g. email)" value={newKey} onChange={event => setNewKey(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addField() } }}/><button type="button" className="btn btn-muted shrink-0" onClick={addField}><Plus size={14}/> Add field</button></div>
  </div>
}
function normalizePermissionRecord(record) {
  const next = { ...(record || {}) }
  if (next.actions && typeof next.actions === 'object' && !Array.isArray(next.actions)) {
    next.actions = { ...Object.fromEntries(PERMISSION_ACTIONS.map(action => [action, Boolean(next.actions[action])])), ...next.actions }
  } else if (PERMISSION_ACTIONS.some(action => Object.prototype.hasOwnProperty.call(next, action))) {
    PERMISSION_ACTIONS.forEach(action => { next[action] = Boolean(next[action]) })
  } else {
    next.actions = Object.fromEntries(PERMISSION_ACTIONS.map(action => [action, false]))
  }
  return next
}
function permissionFormFromRows(rows) {
  const sample = rows?.find(row => row && Object.keys(cleanRecord(row)).length)
  const template = normalizePermissionRecord(sample ? cleanRecord(sample) : {})
  return blankLike(template)
}
function formatCell(value) {
  if (value == null || value === '') return '—'
  if (typeof value === 'object') return Array.isArray(value) ? value.join(', ') : JSON.stringify(value)
  return String(value)
}

function labelize(key) { return key.replace(/([A-Z])/g, ' $1').replace(/[._-]/g, ' ').replace(/^./, character => character.toUpperCase()) }
function Field({ label, required, children }) { return <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">{label}{required ? ' *' : ''}</span>{children}</label> }

function isRoleField(key) { return /^(roles?|roleIds?|role_id|role_ids)$/i.test(key) }
function normalizeRoleIds(value) {
  const values = Array.isArray(value) ? value : value == null || value === '' ? [] : [value]
  return values.map(item => item && typeof item === 'object' ? (item._id ?? item.id ?? item.roleId) : item).filter(Boolean).map(String)
}
