import {chromium} from '@playwright/test'
import {preview} from '../../web/node_modules/vite/dist/node/index.js'
import {preparePerf,measureInteraction,measureAnimation} from '../../perf/helpers.js'
let server=await preview({preview:{host:'127.0.0.1',port:4426,open:false}})
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
const page=await b.newPage({viewport:{width:1366,height:768}})
const info={project:{name:'isolated',use:{viewport:page.viewportSize()}}}
await preparePerf(page)
await page.goto('http://127.0.0.1:4426')
const action=()=>page.locator('c2-button').click()
const reset=async()=>{await page.keyboard.press('Escape');await page.waitForTimeout(380)}
await measureInteraction(page,info,'P3',{action,reset,until:{selector:'c2-text-field',visible:true},samples:15,settleMs:450})
await measureAnimation(page,info,'P7',{action,reset,durationMs:800,samples:5})
await b.close()
server.httpServer.close()
