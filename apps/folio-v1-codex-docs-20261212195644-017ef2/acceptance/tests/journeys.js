import { test,expect } from '@playwright/test'
import { snap,expectNoSeriousAxe,expectNoHorizontalScroll,focused,mailbox,passwordFor,apiBase,mailpit } from './helpers.js'
import { outOfOrder,delayResponses,failResponses,holdResponses,watchErrors,auditOverflow,expireSession,countRequests } from './chaos.js'
export function controls(p){
 const txt=re=>p.getByText(re).first(),btn=name=>p.getByRole('button',{name}).first(),click=name=>btn(name).click()
 const search=p.locator('c2-search-field input').first(),pw=p.locator('c2-password-field input').first(),email=p.locator('input[type=email]').first()
 const login=async(role='curator')=>{await p.goto('/');await email.fill(role+'@example.test');await pw.fill(passwordFor(role));await click(/sign in/i);await search.waitFor()}
 const grid=()=>txt(/F-\d{6}/).waitFor(),show=async (name='Tide')=>{await click(/exhibitions|shows|studio/i);await click('Open '+name);await txt(/Exhibition notes/).waitFor()}
 const newShow=async(title)=>{await click(/^Create$/);await p.locator('#title input').fill(title)}
 const next=()=>click(/next|continue/i),finish=()=>click(/finish|create draft/i)
 const notes=p.locator('textarea').first(),save=()=>click(/save/i)
 return {txt,btn,click,search,pw,email,login,grid,show,newShow,next,finish,notes,save}
}
const objects='**/api/objects**'
export function journey(id){
return async({page:p,request,browser},info)=>{
 p.setDefaultTimeout(3500)
 const {txt,btn,click,search,pw,email,login,grid,show,newShow,next,finish,notes,save}=controls(p)
 const shot=async label=>{await snap(p,info,id,label);await expectNoHorizontalScroll(p);console.log('overflow',JSON.stringify(await auditOverflow(p)).slice(0,600))}
 let watch
 const api=p.context().request,post=(url,data)=>api.post('/api/'+url,{data,headers:{Origin:apiBase}})
 const who=id==='S2'||id==='S3'?'director':['S4','S5','S9','S10','S11'].includes(id)?'viewer':'curator'
 const name='Folio '+Date.now()
 const other=async()=>{const q=await browser.newPage({baseURL:apiBase});q.setDefaultTimeout(4000);const second=controls(q);await second.login();await second.show();return second}
 const wizard=async(start=true)=>{if(start)await newShow(name);else await p.locator('#title input').fill(name);let dates=p.locator('input[type=date]');await dates.nth(0).fill('2031-02-01');await dates.nth(1).fill('2031-03-01');await next();await p.locator('c2-checkbox').nth(0).click();await p.locator('c2-checkbox').nth(1).click();await click(/^Review$/)}
 try{
 if(id==='S1'){
 for(let path of ['me','objects','object?id=1','shows'])expect((await request.get('/api/'+path)).status()).toBe(401)
 await p.goto('/?object=1');await email.fill('viewer@example.test');await pw.fill('wrong');await click(/sign in/i)
 await txt(/incorrect|invalid|failed/i).waitFor();await pw.fill(passwordFor('viewer'));await click(/show password|reveal/i);await expect(pw).toHaveAttribute('type','text');await click(/show password/i);await expect(pw).toHaveAttribute('type','password');await shot('account')
 await click(/sign in/i);await txt(/Provenance/).waitFor();await p.keyboard.press('Escape');await grid();const cookie=(await p.context().cookies()).map(x=>x.name+'='+x.value).join('; ')
 await click(/sign out|log out/i);await email.waitFor();expect((await request.get('/api/me',{headers:{cookie}})).status()).toBe(401);await expect(txt(/F-000001/)).toBeHidden();return
 }
 if(id==='S2'){
 for(const [role,action] of [['viewer','create'],['curator','approve']]){await login(role);expect((await post(action,{})).status()).toBe(403);await p.context().clearCookies()}
 expect([401,403]).toContain((await request.get('http://127.0.0.1:3417/objects')).status())
 }
 await login(who);await grid();watch=watchErrors(p)
 switch(id){
 case 'S2':await click(/overview/i);await click(/submitted/i);await click(/Open Study/);await click(/approve/i);await txt(/Approved · Version/).waitFor();await p.reload();await txt(/Approved · Version/).waitFor();break
 case 'S3':{
 await click(/team/i);const address='guest'+Date.now()+'@example.test';await email.fill(address);await click(/Send invitation/i)
 const link=async()=>{await expect.poll(async()=>(await mailbox()).filter(m=>m.To.some(x=>x.Address===address)).length).toBeGreaterThan(0);const msg=(await mailbox()).find(m=>m.To.some(x=>x.Address===address));const body=await (await fetch(mailpit+'/api/v1/message/'+msg.ID)).json();return body.Text.match(/https?:\/\/[^\s]+/)[0]}
 const url=await link();await p.context().clearCookies();await p.goto(url);await pw.fill('Museum!234567');await click(/Save password/i);await txt(/Password saved/i).waitFor();await p.goto('/');await email.fill(address);await pw.fill('Museum!234567');await click(/sign in/i);await grid();const old=(await p.context().cookies()).map(x=>x.name+'='+x.value).join('; ');await p.context().clearCookies();await p.goto('/');await click(/forgot/i);await email.fill(address);await click(/reset|send/i);await expect.poll(async()=>(await mailbox()).filter(m=>m.To.some(x=>x.Address===address)).length).toBe(2);let reset=await link();await p.goto(reset);await pw.fill('Museum!234568');await click(/Save password/i);await txt(/Password saved/i).waitFor();expect((await request.get('/api/me',{headers:{cookie:old}})).status()).toBe(401);for(let u of [url,reset]){await p.goto(u);await pw.fill('Museum!234569');await click(/Save password/i);await txt(/invalid|expired/i).waitFor()}await p.goto('/');await email.fill(address);await pw.fill('Museum!234568');await click(/Sign in/i);await grid();expect((await (await api.get('/api/me')).json()).role).toBe('viewer');break}
 case 'S4':await search.fill('cafe');await txt(/Café Bleu/).waitFor();await txt(/Café Noir/).waitFor();await shot('data-grid');await p.locator('c2-select').first().click();await p.locator('c2-select input').first().fill('001');await p.locator('c2-list-item').filter({hasText:'L-001'}).first().waitFor();await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await click(/value/i);await p.waitForURL(/sort=desc/);await shot('combobox-typeahead');const url=p.url();await p.reload();await expect(search).toHaveValue('cafe');expect(p.url()).toBe(url);await p.locator('c2-search-field').first().getByRole('button',{name:/clear/i}).click();await expect(search).toHaveValue('');break
 case 'S5': case 'E10':await click('F-000003');await txt(/provenance/i).waitFor();await shot('dialog-drawer');if(id==='E10'){for(let width of [375,740]){await p.setViewportSize({width,height:700});await shot('drawer-'+width)}}else{await click('More events');await shot('master-detail')}await p.keyboard.press('Escape');await p.waitForTimeout(100);expect(JSON.stringify(await focused(p))).toMatch(/F-|button|link/);break
 case 'S6':await newShow('');await next();await shot('complex-form');const dates=p.locator('input[type=date]');await p.locator('#title input').fill(name);await dates.nth(0).fill('2031-03-01');await dates.nth(1).fill('2031-02-01');await next();await txt(/End must be after start/).waitFor();await wizard(false);await shot('multi-step-wizard');await click(/back/i);await click(/back/i);await notes.fill('Changed');await next();await click(/^Review$/);await finish();await txt(/Exhibition notes/).waitFor();await p.reload();await txt(name).waitFor();break
 case 'S7':for(let i=4;i<=6;i++)await p.locator('c2-checkbox').nth(i).click();await shot('bulk-actions');await click(/add/i);await shot('optimistic-undo');await shot('toasts-notifications');await txt(/Tide · 7 objects/).waitFor();await btn(/Undo/i).press('Enter');await txt(/Tide · 4 objects/).waitFor();await p.reload();await show();await txt(/Gallery A · 4/).waitFor();break
 case 'S8':await show();let rows=p.locator('[draggable=true]');await rows.last().dragTo(rows.first());await btn(/down/i).press('Enter');await shot('drag-and-drop');await p.reload();await show('Panorama');await shot('virtualized-list');expect(await rows.count()).toBeLessThan(100);break
 case 'S9':await click(/overview/i);await shot('dashboard-charts');const submittedCount=(await (await api.get('/api/shows')).json()).filter(x=>x.status==='Submitted').length;await btn(/submitted/i).press('Enter');await txt(/submitted exhibitions/i).waitFor();await expect(p.locator('.cards h2')).toHaveCount(submittedCount);await p.goBack();await txt(/overview/i).waitFor();break
 case 'S10':await p.keyboard.press('Control+k');await shot('keyboard-shortcuts');await p.keyboard.type('Create');await expect(btn(/create/i)).toBeHidden();await p.keyboard.press('Escape');await click(/Search ⌘K/);await p.keyboard.type('F-000001');await shot('command-palette');await p.keyboard.press('Enter');await txt(/provenance/i).waitFor();break
 case 'S11':await shot('responsive-navigation');await expectNoSeriousAxe(p);await search.fill('ZXTRnone');await txt(/no objects|no results|nothing/i).waitFor();await shot('loading-empty-error-states');await search.fill('');await grid();await failResponses(p,objects);await next();await click(/retry/i);await grid();break
 case 'S12':case 'E4':case 'E11':{
 await show();const q=await other();await notes.fill(name);await q.notes.fill(name+' other');await q.save();await expect.poll(async()=>{let x=(await (await api.get('/api/shows')).json()).find(x=>x.title==='Tide');return (await (await api.get('/api/show?id='+x.id)).json()).notes}).toBe(name+' other');if(id==='E4'||id==='S12')await txt(/updated|conflict|changed|newer|New version available/i).waitFor({timeout:15500});await expect(notes).toHaveValue(name);await shot('real-time-updates');const response=p.waitForResponse(r=>r.request().method()==='POST',{timeout:5000});await save();expect((await response).status()).toBe(409);await click(/server|accept|reload/i);await expect(notes).toHaveValue(name+' other');break}
 case 'S13':await show();await click(/^Edit$/);await shot('inline-editing');await p.locator('.piece input').fill(name);await click(/save label/i);await txt(name).waitFor();await click(/submit/i);await txt(/Submitted · Version/).waitFor();await click(/sign out/i);await login('director');await show();await click(/return/i);await p.locator('c2-text-field input').fill('Lighting review');await click(/return/i);await txt(/Lighting review/).waitFor();await p.reload();await txt(/Lighting review/).waitFor();break
 case 'E1':await outOfOrder(p,objects,{stepMs:1400});await Promise.all([p.waitForRequest(objects),search.fill('cafe')]);await search.fill('cafe bleu');await txt(/Café Bleu/).waitFor();await p.waitForTimeout(1600);await expect(txt(/Café Noir/)).toBeHidden();await expect(search).toHaveValue('cafe bleu');break
 case 'E2':await outOfOrder(p,objects);await click(/value/i);await next();await search.fill('F-000001');await txt('F-000001').waitFor();await p.reload();await expect(search).toHaveValue('F-000001');break
 case 'E3':{const gate=await holdResponses(p,objects);await search.fill('cafe');await expect.poll(()=>gate.held).toBeGreaterThan(0);await click(/overview/i);gate.release();await click(/catalog/i);await grid();break}
 case 'E5':case 'E7':case 'E12':{
 await wizard();const writes=countRequests(p,'**/api/*','POST');if(id==='E7')await failResponses(p,'**/api/*',{method:'POST'});if(id==='E12')await expireSession(p.context())
 if(id==='E5'){await btn(/finish|create draft/i).dblclick();await p.keyboard.press('Enter');expect(writes.count).toBe(1)}else{await finish();if(id==='E7'){await txt(/error|failed|injected|retry/i).waitFor();await finish()}else{await email.fill('curator@example.test');await pw.fill(passwordFor('curator'));await click(/sign in/i)}}await txt(name).waitFor();break}
 case 'E6':await delayResponses(p,objects,3000);await Promise.all([p.waitForRequest(objects),search.fill('cafe')]);await shot('loading');await txt(/Café Bleu/).waitFor({timeout:6000});await expect(p.locator('.record strong')).toHaveCount(2);break
 case 'E8':await search.fill('F-000001');await p.waitForURL(/q=F-000001/);await click('F-000001');await txt(/provenance/i).waitFor();await p.goBack();await p.goForward();await p.reload();await txt(/provenance/i).waitFor();break
 case 'E9':await search.fill('XYZdoesnotexist');await txt(/no results|no objects|nothing/i).waitFor();await search.fill('F-000001');await txt('F-000001').waitFor();await search.fill('');await grid();await txt(/100,000 objects/).waitFor();await btn(/last/i).press('Enter');await txt('F-100000').waitFor();await expect(btn(/^Next/i)).toBeDisabled();await expect(p).toHaveURL(/page=5000/);break
 }
 if(id.startsWith('E')){
 // A deliberate 409 or 401 is reported as a network diagnostic by Chromium. Verify its exact status before excluding that expected line.
 const code=({E11:'409 (Conflict)',E4:'409 (Conflict)',E12:'401 (Unauthorized)'})[id]
 if(code){const diagnostic='Failed to load resource: the server responded with a status of '+code;const index=watch.errors.indexOf(diagnostic);if(index>=0){console.log('Expected negative test response',diagnostic);watch.errors.splice(index,1)}}
 watch.expectNone();expect((await api.get('/api/objects')).ok()).toBeTruthy()}
 await shot('final')
 }finally{if(!p.isClosed()){await snap(p,info,id,'end');console.log('Scenario',id,info.project.name)}}
}
}
