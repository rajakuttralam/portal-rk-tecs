import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Plus, RefreshCw, Search, Pencil, Trash2, X, Save, Database } from 'lucide-react'
import { createRecord, deleteRecord, fetchResource, updateRecord } from './resourceSlice'
import { RESOURCE_META, TENANT_DEFAULT, tenantColumns, inferColumns, getPath } from './resourceConfig'

export default function ResourcePage({ resource }) {
  const dispatch = useDispatch()
  const state = useSelector(s => s.resources[resource])
  const [query,setQuery]=useState(''), [modal,setModal]=useState(false), [editing,setEditing]=useState(null)
  const [tenantForm,setTenantForm]=useState(TENANT_DEFAULT), [jsonForm,setJsonForm]=useState('{}'), [formError,setFormError]=useState('')
  const meta=RESOURCE_META[resource]
  useEffect(()=>{ dispatch(fetchResource({resource})) },[dispatch,resource])
  const columns = resource==='tenants' ? tenantColumns : inferColumns(state.rows)
  const filtered = useMemo(()=>state.rows.filter(row=>JSON.stringify(row).toLowerCase().includes(query.toLowerCase())),[state.rows,query])
  const openCreate=()=>{setEditing(null);setFormError('');setTenantForm(TENANT_DEFAULT);setJsonForm('{}');setModal(true)}
  const openEdit=row=>{
    setEditing(row);setFormError('')
    if(resource==='tenants') setTenantForm({tenantCode:row.tenantCode||'',tenantName:row.tenantName||'',status:row.status||'active',workspace:{defaultCurrency:row.workspace?.defaultCurrency||'INR',timezone:row.workspace?.timezone||'Asia/Kolkata'},storage:{provider:row.storage?.provider||'AWS_S3',bucketName:row.storage?.bucketName||'',tenantIsolation:row.storage?.tenantIsolation||'dedicated_bucket'}})
    else { const copy={...row}; delete copy._id; delete copy.id; delete copy.__v; setJsonForm(JSON.stringify(copy,null,2)) }
    setModal(true)
  }
  const submit=async e=>{
    e.preventDefault();setFormError('')
    let payload
    try { payload=resource==='tenants'?tenantForm:JSON.parse(jsonForm) }
    catch {setFormError('Invalid JSON. Please correct the request body.');return}
    const action=editing?updateRecord({resource,id:editing._id??editing.id,payload}):createRecord({resource,payload})
    const result=await dispatch(action)
    if((editing?updateRecord:createRecord).fulfilled.match(result)){setModal(false);dispatch(fetchResource({resource}))}
    else setFormError(result.payload?.message||'Unable to save record')
  }
  const remove=async row=>{const id=row._id??row.id;if(!window.confirm(`Delete ${row.tenantName||row.name||row.email||id}? This cannot be undone.`))return;await dispatch(deleteRecord({resource,id}))}
  const setTenant=(key,value)=>setTenantForm(f=>({...f,[key]:value}))
  const setNested=(group,key,value)=>setTenantForm(f=>({...f,[group]:{...f[group],[key]:value}}))
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><div className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-600">EagleEPM · Administration</div><h1 className="mt-1 text-2xl font-bold text-slate-900">{meta.title}</h1><p className="mt-1 text-sm text-slate-500">{meta.description}</p></div><button className="btn btn-primary" onClick={openCreate}><Plus size={16}/> Add {meta.singular}</button></div>
    <div className="mb-4 grid gap-3 sm:grid-cols-3"><div className="card p-4"><div className="text-xs text-slate-400">Total {meta.title}</div><div className="mt-1 text-2xl font-bold text-slate-800">{state.rows.length}</div></div><div className="card p-4"><div className="text-xs text-slate-400">API resource</div><div className="mt-2 truncate font-mono text-xs text-slate-700">/api/v1/{resource}</div></div><div className="card p-4"><div className="text-xs text-slate-400">Connection</div><div className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500"/>Live API mode</div></div></div>
    <section className="card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-bold text-slate-800">{meta.title} records</h2><p className="mt-1 text-xs text-slate-400">List, create, update and delete through the EagleEPM REST API.</p></div><div className="flex gap-2"><div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input className="field pl-9 text-xs" placeholder={`Search ${meta.title.toLowerCase()}...`} value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="btn btn-muted" onClick={()=>dispatch(fetchResource({resource}))}><RefreshCw size={14}/></button></div></div>
    {state.error&&<div className="m-4 rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-700">{state.error}</div>}
    <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left"><thead><tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">{columns.map(c=><th key={c.key} className="px-4 py-3 font-bold">{c.label}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{state.loading?<tr><td colSpan={columns.length+1} className="p-10 text-center text-sm text-slate-400">Loading from API...</td></tr>:filtered.length===0?<tr><td colSpan={columns.length+1} className="p-10 text-center text-sm text-slate-400"><Database className="mx-auto mb-2" size={20}/>{state.loaded?'No records found.':'No data available.'}</td></tr>:filtered.map((row,i)=><tr key={row._id??row.id??i} className="hover:bg-slate-50/70">{columns.map(c=><td key={c.key} className="max-w-[240px] truncate px-4 py-3 text-xs text-slate-700" title={String(getPath(row,c.key)??'')}>{String(getPath(row,c.key)??'—')}</td>)}<td className="px-4 py-3"><div className="flex justify-end gap-1"><button className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" title="Edit" onClick={()=>openEdit(row)}><Pencil size={14}/></button><button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete" onClick={()=>remove(row)}><Trash2 size={14}/></button></div></td></tr>)}</tbody></table></div>
    <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">Showing {filtered.length} of {state.rows.length} records{state.pagination?` · API limit ${state.pagination.limit??'—'}, offset ${state.pagination.skip??'—'}`:''}</div></section>
    {modal&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><div><h3 className="font-bold text-slate-900">{editing?'Update':'Create'} {meta.singular}</h3><p className="mt-1 text-xs text-slate-400">{resource==='tenants'?'Tenant schema form':'JSON request body based on your backend resource schema'}</p></div><button onClick={()=>setModal(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>
    <form onSubmit={submit} className="max-h-[75vh] space-y-4 overflow-y-auto p-6">{resource==='tenants'?<>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Tenant name" required><input className="field" required value={tenantForm.tenantName} onChange={e=>setTenant('tenantName',e.target.value)}/></Field><Field label="Tenant code" required><input className="field" required value={tenantForm.tenantCode} onChange={e=>setTenant('tenantCode',e.target.value.toUpperCase().replace(/\s/g,'_'))}/></Field><Field label="Status"><select className="field" value={tenantForm.status} onChange={e=>setTenant('status',e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field><Field label="Default currency"><input className="field" value={tenantForm.workspace.defaultCurrency} onChange={e=>setNested('workspace','defaultCurrency',e.target.value.toUpperCase())}/></Field><Field label="Timezone"><input className="field" value={tenantForm.workspace.timezone} onChange={e=>setNested('workspace','timezone',e.target.value)}/></Field><Field label="Storage provider"><select className="field" value={tenantForm.storage.provider} onChange={e=>setNested('storage','provider',e.target.value)}><option value="AWS_S3">AWS S3</option></select></Field><Field label="S3 bucket name"><input className="field" value={tenantForm.storage.bucketName} onChange={e=>setNested('storage','bucketName',e.target.value)}/></Field><Field label="Tenant isolation"><select className="field" value={tenantForm.storage.tenantIsolation} onChange={e=>setNested('storage','tenantIsolation',e.target.value)}><option value="dedicated_bucket">Dedicated bucket</option><option value="shared_bucket">Shared bucket</option></select></Field></div>
    </>:<Field label="JSON payload" required><textarea className="field min-h-[300px] font-mono text-xs" spellCheck="false" value={jsonForm} onChange={e=>setJsonForm(e.target.value)}/><span className="mt-1 block text-[10px] text-slate-400">Use the field names and structure expected by your Users / Roles / Permissions API. When editing, the selected record is prefilled without its database ID.</span></Field>}
    {formError&&<div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{formError}</div>}{state.error&&<div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{state.error}</div>}
    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" className="btn btn-muted" onClick={()=>setModal(false)}>Cancel</button><button className="btn btn-primary" disabled={state.saving}><Save size={14}/>{state.saving?'Saving...':editing?'Save changes':'Create record'}</button></div></form></div></div>}
  </>
}
function Field({label,required,children}){return <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">{label}{required?' *':''}</span>{children}</label>}
