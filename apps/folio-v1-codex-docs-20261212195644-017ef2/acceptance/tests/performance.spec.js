import {test,expect} from '@playwright/test'
import {preparePerf,measureInteraction,measureDuringLoad,measureAnimation,measureScroll,measureLoad} from './perf-helpers.js'
import {controls} from './journeys.js'
import {apiBase} from './helpers.js'
for(let n=1;n<=12;n++)test('P'+n,async({page:p},info)=>{
 test.setTimeout(120000)
 p.setDefaultTimeout(7500)
 const id='P'+n
 const {login,grid,click,search,btn,show,txt,notes}=controls(p)
 await preparePerf(p);await login();await grid()
 const run=(action,until,reset)=>measureInteraction(p,info,id,{action,until,reset,samples:15,warmup:1,settleMs:220})
 const close=async()=>{await p.keyboard.press('Escape');await p.locator('c2-modal').waitFor({state:'hidden'})}
 const drawer=()=>click('F-000003')
 const palette=()=>p.keyboard.press('Control+k')
 const reset=async()=>{await click(/Clear filters/);await txt(/100,000 objects/).waitFor();await grid()}
 switch(n){
 case 1:return measureLoad(p,info,id,apiBase,{until:{selector:'.record strong',minCount:20}})
 case 2:return run(()=>search.fill('cafe'),{selector:'.record strong',count:2,text:'Café Bleu'},reset)
 case 3:return run(()=>click(/Value/),{selector:'.record',text:'4,000,000,000'},reset)
 case 4:return run(drawer,{selector:'.drawer h2',visible:true},async i=>{if(i)await close()})
 case 5:await click(/^Create$/);return run(()=>p.keyboard.press('A'),{selector:'#title[data-filled=true]',visible:true},async()=>{await p.locator('#title input').fill('');await p.locator('#title input').focus()})
 case 6:return measureDuringLoad(p,info,id,{samples:8,settleMs:220,reset:async()=>{await click(/Overview/);await btn(/Submitted/).waitFor()},action:()=>click(/Submitted/),until:{selector:'.cards h2',minCount:1}})
 case 7:await show();return measureDuringLoad(p,info,id,{samples:8,settleMs:220,reset:async i=>{let a=p.context().request;let x=(await (await a.get('/api/shows')).json()).find(x=>x.title==='Tide');expect((await a.post('/api/notes',{data:{id:x.id,version:x.version,notes:'Rehang '+i}})).ok()).toBeTruthy()},action:()=>click(/Refresh/),until:{selector:'c2-textarea',changed:true,attribute:'data-revision'}})
 case 8:{
  // Role resolution and pointer placement are test setup. Keep the actual click,
  // content fetch and full slide inside the timed region.
  let target
  return measureAnimation(p,info,id,{
   samples:8,
   reset:async i=>{
    if(i)await close()
    const button=btn('F-000003')
    await button.hover()
    target=await button.boundingBox()
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   },
   action:async()=>{
    await p.mouse.click(target.x+target.width/2,target.y+target.height/2)
   }
  })
 }
 case 9:await show('Panorama');return measureScroll(p,info,id,'.viewport',{})
 case 10:return run(()=>click(/Add to room/),{selector:'.toast',text:'7 objects'},async i=>{if(i){await click(/Undo/);await txt(/4 objects/).waitFor()}for(let j=7;j<10;j++)await p.locator('c2-checkbox').nth(j).click();await btn(/Add to room/).waitFor()})
 case 11:return run(palette,{selector:'c2-command',visible:true},async i=>{if(i)await close()})
 case 12:return run(()=>p.keyboard.press('1'),{selector:'c2-command-item',text:'F-000001'},async i=>{if(i)await close();await palette();await p.locator('c2-command input').fill('F-00000')})
 }
})
