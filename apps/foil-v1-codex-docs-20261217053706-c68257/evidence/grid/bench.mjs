import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {preparePerf,measureInteraction,measureDuringLoad} from '../../perf/helpers.js'
let server=await preview({preview:{host:'127.0.0.1',port:4426,open:false}})
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
const page=await b.newPage({viewport:{width:1366,height:768}})
page.setDefaultTimeout(6000)
const info={project:{name:'isolated',use:{viewport:page.viewportSize()}}}
await preparePerf(page)
await page.goto('http://127.0.0.1:4426')
const stamp={selector:'#count',changed:true,attribute:'data-stamp'}
await measureInteraction(page,info,'P2',{
 reset:async i=>{await page.locator('c2-tree-select').click();await page.locator('c2-tree-select input').first().fill('Press 0-'+(2+i%2));await page.locator('mark').first().waitFor()},
 action:()=>page.locator('mark').first().click(),until:stamp,samples:15,settleMs:450})
await measureDuringLoad(page,info,'P5',{reset:async()=>{await page.locator('#account').click();await page.waitForTimeout(300)},action:()=>page.locator('#open').click(),until:{selector:'c2-table',visible:true},samples:8,settleMs:450})
await measureDuringLoad(page,info,'P6',{action:()=>page.locator('#refresh').click(),until:stamp,samples:8,settleMs:450})
await b.close()
server.httpServer.close()
