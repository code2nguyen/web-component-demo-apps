import {test,expect} from '@playwright/test'
import {login,visit,pause} from './desk.js'
import {snap} from './helpers.js'
import {failResponses,auditOverflow} from './chaos.js'
import fs from 'node:fs'
test('outage, recovery, typed titles and service authorization',async({page:p,request},i)=>{
 test.setTimeout(80000)
 expect((await request.get('/api/requests')).status()).toBe(401)
 await login(p,'iris')
 expect((await p.request.get('/api/admin')).status()).toBe(403)
 expect((await p.request.post('/api/notes',{headers:{origin:i.project.use.baseURL||'http://127.0.0.1:4173'},data:{id:-1,revision:0,notes:'Blocked'}})).status()).toBe(403)
 let resp=await p.goto('/admin');expect(resp.status()).toBe(403);await pause(p);await snap(p,i,'audit','forbidden')
 await p.context().clearCookies()
 await login(p,'noor')
 for (const r of ['/unknown','/requests?id=99999999']){
 resp=await p.goto(r);expect(resp.status()).toBe(404);await pause(p);await expect(p.locator('c2-status-panel').first()).toBeVisible()
 }
 await failResponses(p,'**/api/requests**',{status:503})
 await visit(p,'requests');await snap(p,i,'audit','outage')
 await p.getByRole('button',{name:'Retry'}).click();await expect(p.getByRole('gridcell').nth(1)).toBeVisible()
 const graph=await (await p.request.get('/api/home')).json()
 const slots=await (await p.request.get('/api/schedule')).json()
 console.log('Totals',graph,'Near-term bookings',slots.length)
 for (const [label,text] of [['accent','cafe'],['rtl','المعادلات'],['long','polynomialfactorisation'],['literal','<em>'],['japanese','東京']]){
 await visit(p,'requests');const search=p.getByRole('searchbox').first()
 await search.fill(text);await p.locator('.queue[data-ready][data-query="'+text+'"]').waitFor()
 const cell=p.getByRole('gridcell').nth(1)
 await cell.click();await expect(p.locator('c2-sheet')).toBeVisible();await pause(p)
 await snap(p,i,'audit',label)
 fs.appendFileSync('../review/traits.jsonl',JSON.stringify({width:i.project.name,label,subject:await p.locator('#subject').innerText(),overflow:await auditOverflow(p)})+'\n')
 await p.keyboard.press('Escape');await p.locator('c2-sheet').waitFor({state:'detached'})
 }
})
