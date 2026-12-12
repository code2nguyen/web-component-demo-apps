import {test, expect} from '@playwright/test'
import {randomUUID} from 'node:crypto'
import {passwordFor, apiBase} from './helpers.js'

test('Role boundaries, invalid ranges and duplicate placement',async({request,playwright},info)=>{
  const client=async role=>{
    const a=await playwright.request.newContext({baseURL:apiBase,extraHTTPHeaders:{Origin:apiBase}})
    expect((await a.post('/api/login',{data:{email:role+'@example.test',password:passwordFor(role)}})).ok()).toBeTruthy()
    return a
  }
  const curator=await client('curator'), viewer=await client('viewer')
  const draft={id:randomUUID(),title:'Independent '+info.project.name,rooms:['Gallery A','Gallery B'],starts:'2035-02-01',ends:'2035-03-01',notes:''}
  for(const [context,status] of [[request,401],[viewer,403]]){
    expect((await context.post('/api/create',{data:draft})).status()).toBe(status)
  }
  expect((await curator.post('/api/create',{data:{...draft,ends:'2035-01-01'}})).status()).toBe(400)
  const list=async()=> (await (await curator.get('/api/shows')).json()).filter(x=>x.id===draft.id)
  expect(await list()).toHaveLength(0)
  for(let i=0;i<2;i++)expect((await curator.post('/api/create',{data:draft})).ok()).toBeTruthy()
  expect(await list()).toHaveLength(1)
  const read=async()=> (await curator.get('/api/show?id='+draft.id)).json()
  const change=async(action,extra={})=>{
    const {id,version}=await read()
    return curator.post('/api/'+action,{data:{id,version,...extra}})
  }
  expect((await change('submit')).status()).toBe(400)
  for(const room of ['Gallery A','Gallery A','Gallery B']){
    expect((await change('add',{room,ids:[8,8,9,10]})).ok()).toBeTruthy()
  }
  const state=await read()
  expect(state.rooms['Gallery A'].map(x=>x.id)).toEqual([8,9,10])
  expect(state.rooms['Gallery B']).toEqual([])
  expect((await change('approve')).status()).toBe(403)
  expect(await read()).toEqual(state)
  await curator.dispose()
  await viewer.dispose()
})
