import {test,expect} from '@playwright/test'
import {snap,passwordFor,expectNoHorizontalScroll} from './helpers.js'
import {login,pause,visit,at} from './desk.js'
import {outOfOrder,delayResponses,holdResponses,failResponses,countRequests,watchErrors,auditOverflow,expireSession} from './chaos.js'
import fs from 'node:fs'
const cases=JSON.parse(fs.readFileSync('../case.json','utf8')), queue='**/api/requests**'
export function blind(id){
 const scenario=[...cases.testScenarios,...cases.edgeCases].find(s=>s.id===id)
 test(id+' '+scenario.steps[0],async({page:p,request,context},i)=>{
 test.setTimeout(125000);p.setDefaultTimeout(7500)
 const uid=Date.now().toString()+i.workerIndex,title='Calculus '+uid, btn=name=>p.getByRole('button',{name}).first(),field=name=>p.getByRole('textbox',{name,exact:true}).first(),shot=step=>snap(p,i,id,step),search=p.getByRole('searchbox').first(),row=p.getByRole('gridcell').nth(1),pick=p.getByRole('checkbox',{name:'Select row'}).first(),err=watchErrors(p)
 const start=async(t=title)=>{
 await visit(p,'new')
 await btn(/^Review$/).click()
 await expect(field('Title')).toBeVisible()
 await field('Title').fill(t)
 const course=p.getByRole('combobox',{name:'Course'})
 await course.fill('Algebra');await pause(p);await course.press('ArrowDown');await course.press('Enter')
 await field('Minutes').fill('15m');await field('Minutes').press('Tab')
 await p.getByRole('option',{name:'11:00 AM'}).click()
 await btn(/^Review$/).click();await pause(p);await shot('review')
 }
 const submit=btn(/submit|send|create|confirm/i)
 const result=async()=>{await pause(p);await shot('created');await expect(p.getByText(title,{exact:false}).first()).toBeVisible()}
 if(id==='S1'){
 expect((await request.get('/api/requests')).status()).toBe(401)
 await visit(p,'login');await btn('Show password').click();await expect(btn('Show password')).toHaveAttribute('aria-pressed','true');await btn('Show password').click()
 const email=uid+'@cedar.test'
 await field('Email').fill(email);await field('Password').fill(passwordFor('learner'))
 await btn('Register').click();await pause(p);await shot('registration')
 if(await field('Name').count()){await field('Name').fill('Review Tutor');await btn('Register').click()}
 await p.waitForURL(/home|requests/,{timeout:5000})
 await visit(p,'admin');await shot('forbidden')
 expect((await p.request.get('/api/admin')).status()).toBe(403)
 if(!await btn('Sign out').isVisible())await btn('Navigation').click()
 await btn('Sign out').click();await p.waitForURL(/login/) ;await field('Email').fill(email);await btn('Email reset link').click();await btn('Email reset link').click();await pause(p)
 const messages=await (await request.get('http://127.0.0.1:11080/email')).json()
 const msg=messages.find(x=>JSON.stringify(x.to).includes(email));expect(msg).toBeTruthy()
 const url=(msg.text||msg.html).match(/http[^\s"<>]+/)[0];await p.goto(url);await field('Password').fill('NewSecret!567');await btn(/save|reset password/i).click();await p.waitForURL('**/login');await p.goto(url);await pause(p);await shot('reset');await expect(p).toHaveURL(/error/)
 expect((await p.request.get('/api/requests')).status()).toBe(401);await field('Email').fill(email);await field('Password').fill('NewSecret!567');await btn('Sign in').click();await p.waitForURL(/home/)
 return
 }
 const actor=({S3:'luca',S4:'iris',S5:'ana',E5:'iris',E7:'iris',E9:'iris',E12:'iris'})[id]||'noor'
 await login(p,actor)
 if(id.startsWith('S'))await shot(actor)
 if(id==='S2'){
 await btn('Goal help').click();await p.keyboard.press('Escape');await btn('Commands').hover();await btn('Commands').focus()
 await p.keyboard.press('Control+k');await pause(p);await shot('commands');await p.locator('c2-command input').first().fill('Requests');await pause(p);await p.keyboard.press('Enter');await p.waitForURL(/requests/,{timeout:4000})
 await search.fill('cafe');await expect(row).toContainText(/caf[eé]/i);await btn(/clear/i).click()
 await btn(/Title/).click();await p.mouse.wheel(0,800);await btn(/next/i).click()
 await pick.check();await p.getByRole('checkbox',{name:'Select row'}).nth(1).check()
 await btn('Pin selected').click();await btn(/undo/i).click();await p.reload();await row.press('Enter');await pause(p);await shot('detail');if(!await p.locator('c2-sheet').count()){i.annotations.push({type:'c2n-defect',description:'Table Enter did not open drawer'});await row.click()}await btn(/copy/i).press('Enter');await p.keyboard.press('Escape')
 await delayResponses(p,queue,2000);await btn('Refresh').click();await shot('delay');await p.waitForTimeout(2300)
 await failResponses(p,queue);await btn('Refresh').click();await pause(p);await shot('error');await btn(/retry/i).click()
 }
 if(id==='S3'){
 await visit(p,'requests');await shot('empty');await visit(p,'inbox');await shot('inbox');await visit(p,'home')
 if(await btn(/dismiss/i).isVisible())await btn(/dismiss/i).click()
 await start();await submit.click();await result();await p.reload();await expect(p.getByText(title).first()).toBeVisible()
 }
 if(id==='S4'||id==='E11'){
 await start();await submit.click();await result()
 const q=await (await p.context().browser().newContext({baseURL:i.project.use.baseURL,viewport:i.project.use.viewport})).newPage()
 try{
 await login(q);await visit(q,'inbox');await q.getByRole('listitem').filter({hasText:title}).first().getByRole('button').first().click();await q.getByText(title,{exact:false}).first().click()
 await q.waitForURL(/requests.*id=/);const record=new URL(q.url()).searchParams.get('id');expect(record).toBeTruthy()
 const notes='notes?id='+record
 if(id==='S4'){
 await visit(q,'schedule?id='+record+'&date=2035-09-'+(i.project.name==='desktop'?'12':'14'));await snap(q,i,id,'scheduler');await q.getByRole('button',{name:/book/i}).first().click()
 const item=q.locator('c2-scheduler [part~=event]').filter({hasText:title}).first()
 await item.waitFor();await item.scrollIntoViewIfNeeded()
 const box=await item.boundingBox();await q.mouse.move(box.x+box.width/2,box.y+box.height/2);await q.mouse.down();await q.mouse.move(box.x+box.width/2+64,box.y+box.height/2,{steps:10});await q.mouse.up();await pause(q)
 await item.press('Alt+ArrowDown');await pause(q)
 await q.reload();await expect(item).toBeVisible();await snap(q,i,id,'moved')
 const headers={origin:new URL(q.url()).origin}
 const booked=(await (await q.request.get('/api/schedule?id='+record)).json()).find(r=>String(r.request)===record)
 expect(booked.room).toBe('Birch')
 const collision=await q.request.post('/api/new',{headers,data:{title:'Overlap '+uid,course:'Algebra 101',minutes:15,preferred:booked.starts.slice(0,16),detail:'Shared room',key:crypto.randomUUID()}})
 expect(collision.ok()).toBeTruthy()
 const conflict=await q.request.post('/api/booking',{headers,data:{id:(await collision.json()).id,room:booked.room,start:booked.starts,end:booked.ends}})
 expect(conflict.status()).toBe(409)
 await visit(q,'board');await q.locator('c2-kanban').getByText(title).first().dragTo(q.getByRole('list',{name:'Booked'}));await q.getByText('Undo').click();await pause(q);await expect(q.getByRole('list',{name:'Requested'})).toContainText(title)
 for(let n=0;n<2;n++){await q.getByRole('listitem').filter({hasText:title}).first().press('Space');await q.keyboard.press('ArrowRight');await q.keyboard.press('Space');await pause(q)}
 await q.reload();await expect(q.getByRole('list',{name:'Teaching'})).toContainText(title)
 }
 await visit(q,notes)
 const another=await q.context().newPage();await visit(another,notes)
 for(const page of [q,another]){await page.locator('[contenteditable=true]').first().click();await page.keyboard.press('Control+b');await page.keyboard.type(page===q?'Derivative':'Chain rule');await page.getByRole('button',{name:/save/i}).first().click();await pause(page)}
 await snap(another,i,id,'conflict');await expect(another.getByText(/conflict|changed|newer/i).first()).toBeVisible()
 await q.reload();await expect(q.locator('[contenteditable=true]').first()).toContainText('Derivative')
 if(id==='S4'){await visit(q,'board');await q.getByRole('listitem').filter({hasText:title}).first().press('Space');await q.keyboard.press('ArrowRight');await q.keyboard.press('Space');await pause(q);await visit(p,'inbox');await p.getByText(title,{exact:false}).first().click();await expect(p.locator('c2-sheet c2-badge')).toContainText('Complete');await visit(q,'activity?id='+record);await expect(q.getByText('Complete',{exact:true}).first()).toBeVisible();await snap(q,i,id,'history');expect((await p.request.post('/api/notes',{headers:{origin:new URL(p.url()).origin},data:{id:record,notes:'X'}})).status()).toBe(403)}
 }finally{await q.context().close()}
 }
 if(id==='S5'){
 await visit(p,'settings');await p.getByRole('switch').click();await shot('dirty')
 await btn('Commands').click();await pause(p);await p.locator('c2-command input').first().fill('Home');await pause(p);await p.keyboard.press('Enter');await shot('confirm')
 await btn('Cancel').click();await btn(/discard/i).click();await p.locator('c2-confirm-dialog').getByRole('button',{name:'Discard'}).click()
 await visit(p,'settings');await p.getByRole('switch').click();await btn(/save/i).click();await p.reload()
 await visit(p,'admin');await btn('Show secret').click();await btn('Copy secret').click();await shot('export');await expect(p.getByText('No data')).toHaveCount(0)
 await p.getByRole('spinbutton').fill('89');await field('Rate, tier 1').fill('Review');await btn('Save program').click();await pause(p);await p.reload();await expect(p.getByRole('spinbutton')).toHaveValue('89')
 }
 if(id==='S6'){
 if(!await p.getByRole('link',{name:/Help/}).first().isVisible())await btn('Navigation').click()
 await p.getByRole('link',{name:/Help/}).first().click();await expect(p.getByRole('math')).toBeVisible();await expect(p.getByText('Keyboard shortcuts')).toBeVisible()
 await p.locator('input[type=file]').first().setInputFiles({name:'worksheet.txt',mimeType:'text/plain',buffer:Buffer.from('Quadratic formula')});await pause(p);await shot('preview');await expect(p.getByText('Quadratic formula').first()).toBeVisible()
 await btn(/remove/i).click();await p.reload();await visit(p,'settings');await p.goBack();await expect(p).toHaveURL(/help/);await p.goForward();await expect(p).toHaveURL(/settings/)
 }
 if(['E1','E2','E3','E4','E6','E8','E10'].includes(id)){await visit(p,'requests');await expect(row).toBeVisible()}
 switch(id){
 case 'E1': case 'E2': {
 const stats=await outOfOrder(p,queue);await search.fill('sum');await pause(p);await search.fill('cafe')
 if(id==='E2'){await btn(/Title/).click();await pause(p);await btn(/next/i).click()}
 await p.waitForTimeout(1900);expect(stats.requests).toBeGreaterThan(1);await expect(row).toContainText(/caf[eé]/i);await expect(p).toHaveURL(/cafe/);break}
 case 'E3':{const gate=await holdResponses(p,queue);await btn('Refresh').click();await pause(p);await visit(p,'home');gate.release();expect(gate.held).toBeGreaterThan(0);await expect(btn('Goal help')).toBeVisible();await p.goBack();await expect(row).toBeVisible();break}
 case 'E4':await pick.check();await btn('Refresh').click();await search.focus();await pause(p);await expect(search).toBeFocused();await expect(pick).toBeChecked();break
 case 'E5':{await start();const count=countRequests(p,'**/api/**','POST');await submit.press('Enter');await p.keyboard.press('Enter');await result();expect(count.count).toBe(1);break}
 case 'E6':await delayResponses(p,queue,2300);await btn('Refresh').click();await pause(p);await shot('slow');await expect(p.locator('c2-skeleton').first()).toBeVisible();await p.waitForTimeout(2400);await expect(row).toBeVisible();break
 case 'E7':await start();await failResponses(p,'**/api/**',{method:'POST'});await submit.click();await pause(p);await shot('failed');await expect(p.getByText(title).first()).toBeVisible();await submit.click();await result();break
 case 'E8':await search.fill('cafe');await pause(p);await btn(/Title/).click();await pause(p);await row.click();await pause(p);await p.goBack();await p.goForward();await p.reload();await expect(p.locator('c2-sheet').first()).toBeVisible();await expect(search).toHaveValue('cafe');break
 case 'E9':await start(title.padEnd(150,'x'));await submit.click();await visit(p,'requests');await search.fill('never'+uid);await expect(p.locator('c2-status-panel').first()).toBeVisible();await search.fill(title);await expect(row).toContainText(title);break
 case 'E10':await row.click();await p.setViewportSize({width:375,height:720});await shot('narrow');await expectNoHorizontalScroll(p);await expect(p.locator('c2-sheet').first()).toBeVisible();await p.setViewportSize({width:800,height:400});await p.keyboard.press('Escape');break
 case 'E12':await start();await expireSession(context);await submit.click();await pause(p);await shot('expired');await expect(p.getByText(/sign in/i).first()).toBeVisible();break
 }
 await shot('end');await expectNoHorizontalScroll(p)
 if(id==='E12'){
 await field('Email').fill('iris@cedar.test');await field('Password').fill(passwordFor('learner'));await btn('Sign in').click();await p.waitForURL(/new/);await expect(field('Title')).toHaveValue(title)
 for(const e of err.errors) expect(e).toContain('401')
 }else if(id.startsWith('E'))err.expectNone()
 })
}
