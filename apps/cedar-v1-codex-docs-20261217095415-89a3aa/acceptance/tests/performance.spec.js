import {test,expect} from '@playwright/test'
import {login,visit,pause} from './desk.js'
import {preparePerf,measureInteraction,measureAnimation,measureScroll,measureLoad,measureDuringLoad} from './perf-helpers.js'
test('performance',async({page:p},i)=>{
 test.skip(!process.env.C2N_PERF_JSON)
 test.setTimeout(440000)
 await login(p);await preparePerf(p)
 const ready='.queue[data-ready]',row=p.getByRole('gridcell').nth(1),query=p.getByRole('searchbox').first(),button=name=>p.getByRole('button',{name}).first(),open=()=>row.click()
 const work=async(id,f)=>{try{await f()}catch(e){console.log(id,e.message);i.annotations.push({type:'blocked',description:id})}}
 const grid=async()=>{await p.goto('/requests');await p.locator(ready).waitFor()}
 const signal=(selector,more={})=>({selector,visible:true,shadowPath:[],...more})
 const run=(id,action,until,reset,measure=measureInteraction)=>work(id,()=>measure(p,i,id,{action,until,reset,samples:measure===measureDuringLoad?8:15,warmup:1,settleMs:300}))
 await work('P1',()=>measureLoad(p,i,'P1','/requests',{until:signal(ready)}))
 await grid()
 await run('P2',()=>query.fill('cafe'),signal(ready+'[data-query=cafe]'),async n=>{if(n){await query.fill('');await p.locator(ready+'[data-query=""]').waitFor()}})
 await grid()
 await run('P3',()=>button(/Title/).click(),signal(ready,{changed:true,attribute:'data-first'}))
 const close=async()=>{if(await p.locator('c2-sheet').count()){await p.keyboard.press('Escape');await p.locator('c2-sheet').waitFor({state:'detached'});await p.locator(ready).waitFor();await p.waitForURL(u=>!u.searchParams.get('id'));await pause(p)}}
 await run('P4',open,signal('#subject'),close)
 await work('P8',()=>measureAnimation(p,i,'P8',{action:open,reset:async()=>{await grid();await pause(p)}}))
 await grid()
 await run('P7',()=>p.locator('c2-pagination').getByRole('button',{name:/next/i}).first().click(),signal(ready,{changed:true,attribute:'data-page'}),undefined,measureDuringLoad)
 await work('P9',async()=>{
 const sel=await p.locator('c2-table').evaluate(t=>{let s=[...t.shadowRoot.querySelectorAll('*')].find(e=>e.scrollHeight>e.clientHeight+150&&['auto','scroll'].includes(getComputedStyle(e).overflowY));s.setAttribute('data-perf-scroll','');return '[data-perf-scroll]'})
 await measureScroll(p,i,'P9',sel)
 })
 await grid()
 await run('P10',()=>button('Pin selected').click(),signal(ready,{changed:true,attribute:'data-pinned'}),async n=>{await p.locator("c2-pagination").getByRole("button",{name:/next/i}).first().press('Enter');await p.locator(ready+"[data-page=\""+(n+2)+"\"]").waitFor();for(let k of [0,1])await p.getByRole('checkbox',{name:'Select row'}).nth(k).check()})
 await run('P6',()=>p.getByRole('link',{name:/Home/}).first().click(),signal('.big c2-format-number'),grid,measureDuringLoad)
 for(let [id,path,input] of [['P5','requests',query],['P11','new',p.getByRole('textbox',{name:'Title'})]]){
 await visit(p,path);await input.focus()
 await p.evaluate(()=>document.addEventListener('input',e=>{let el=e.composedPath()[0];if(el.value==='c')el.setAttribute('data-typed','');else el.removeAttribute('data-typed')},true))
 await run(id,()=>input.press('c'),{selector:'[data-typed]',visible:true},async()=>{await input.fill('');await pause(p)})
 }
 await run('P12',()=>p.keyboard.press('Control+k'),signal('c2-command-item'),async()=>{await p.keyboard.press('Escape');await pause(p)})
 expect(i.annotations.filter(a=>a.type==='blocked')).toEqual([])
})
