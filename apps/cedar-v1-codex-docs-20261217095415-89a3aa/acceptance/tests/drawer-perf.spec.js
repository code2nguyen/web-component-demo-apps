import {test,expect} from '@playwright/test'
import {login,pause} from './desk.js'
import {preparePerf,measureAnimation} from './perf-helpers.js'
test.describe.configure({mode:'default'})
test('P8 fresh drawer between animation samples',async({page:p},i)=>{
 test.skip(!process.env.C2N_DRAWER_RECHECK)
 test.setTimeout(80000)
 await login(p);await preparePerf(p)
 await measureAnimation(p,i,'P8',{reset:async()=>{await p.goto('/requests');await p.locator('.queue[data-ready]').waitFor();await expect(p.locator('c2-sheet')).toHaveCount(0);await pause(p)},action:()=>p.getByRole('gridcell').nth(1).click()})
})
test('P10 pin fresh pairs without a pointer on covered pagination',async({page:p},i)=>{
 test.skip(!process.env.C2N_DRAWER_RECHECK)
 test.setTimeout(110000)
 const {measureInteraction}=await import('./perf-helpers.js')
 await login(p);await preparePerf(p)
 await p.goto('/requests?page=35')
 await measureInteraction(p,i,'P10',{
   samples:15,warmup:1,settleMs:400,
   reset:async n=>{
    if(n)await p.locator('c2-pagination').getByRole('button',{name:'Next'}).first().press('Enter')
    await p.locator('.queue[data-ready][data-page="'+(35+n)+'"]').waitFor()
    await expect(p.locator('.queue')).toHaveAttribute('data-pinned','0')
    for(let k of [0,1])await p.getByRole('checkbox',{name:'Select row'}).nth(k).check()
   },
   action:()=>p.getByRole('button',{name:'Pin selected'}).first().click(),
   until:{shadowPath:[],visible:true,selector:'.queue[data-pinned="2"]'}
 })
})
