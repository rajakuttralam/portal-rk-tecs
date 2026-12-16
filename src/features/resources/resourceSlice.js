import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { resourceApi, unwrapList } from '../../services/resourceApi'

const initialResource = () => ({ rows: [], pagination: null, loading: false, saving: false, error: null, loaded: false })
const initialState = { tenants: initialResource(), users: initialResource(), roles: initialResource(), permissions: initialResource(), issues: initialResource(), documents: initialResource() }

export const fetchResource = createAsyncThunk('resources/fetch', async ({ resource, params }, { rejectWithValue }) => {
  try { return { resource, ...unwrapList(await resourceApi[resource].list(params)) } }
  catch (e) { return rejectWithValue({ resource, message: e.message }) }
})
export const createRecord = createAsyncThunk('resources/create', async ({ resource, payload }, { rejectWithValue }) => {
  try { return { resource, result: await resourceApi[resource].create(payload) } }
  catch (e) { return rejectWithValue({ resource, message: e.message }) }
})
export const updateRecord = createAsyncThunk('resources/update', async ({ resource, id, payload }, { rejectWithValue }) => {
  try { return { resource, id, result: await resourceApi[resource].update(id, payload) } }
  catch (e) { return rejectWithValue({ resource, message: e.message }) }
})
export const deleteRecord = createAsyncThunk('resources/delete', async ({ resource, id }, { rejectWithValue }) => {
  try { await resourceApi[resource].remove(id); return { resource, id } }
  catch (e) { return rejectWithValue({ resource, message: e.message }) }
})

const slice = createSlice({
  name: 'resources', initialState, reducers: { clearResourceError(state, action) { state[action.payload].error = null } },
  extraReducers: builder => {
    builder
      .addCase(fetchResource.pending, (s,a) => { const r=a.meta.arg.resource; s[r].loading=true; s[r].error=null })
      .addCase(fetchResource.fulfilled, (s,a) => { const {resource,rows,pagination}=a.payload; Object.assign(s[resource],{rows,pagination,loading:false,loaded:true}) })
      .addCase(fetchResource.rejected, (s,a) => { const {resource,message}=a.payload || {}; if(resource) Object.assign(s[resource],{loading:false,error:message || a.error.message,loaded:true}) })
      .addCase(createRecord.pending, (s,a) => { s[a.meta.arg.resource].saving=true; s[a.meta.arg.resource].error=null })
      .addCase(updateRecord.pending, (s,a) => { s[a.meta.arg.resource].saving=true; s[a.meta.arg.resource].error=null })
      .addCase(createRecord.fulfilled, (s,a) => { s[a.payload.resource].saving=false })
      .addCase(updateRecord.fulfilled, (s,a) => { s[a.payload.resource].saving=false })
      .addCase(createRecord.rejected, (s,a) => { const r=a.payload?.resource || a.meta.arg.resource; s[r].saving=false; s[r].error=a.payload?.message || a.error.message })
      .addCase(updateRecord.rejected, (s,a) => { const r=a.payload?.resource || a.meta.arg.resource; s[r].saving=false; s[r].error=a.payload?.message || a.error.message })
      .addCase(deleteRecord.fulfilled, (s,a) => { const {resource,id}=a.payload; s[resource].rows=s[resource].rows.filter(x=>String(x._id ?? x.id)!==String(id)) })
      .addCase(deleteRecord.rejected, (s,a) => { const r=a.payload?.resource || a.meta.arg.resource; s[r].error=a.payload?.message || a.error.message })
  }
})
export const { clearResourceError } = slice.actions
export default slice.reducer
