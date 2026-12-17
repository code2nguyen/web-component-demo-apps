import {test,expect} from '@playwright/test'
import {snap,auditHints,renderedComponents,expectNoSeriousAxe,passwordFor} from './helpers.js'
import {auditOverflow} from './chaos.js'
import fs from 'node:fs'
export const pause=p=>p.waitForTimeout(500), at=(p,t)=>p.getByText(t,{exact:true}).first()
export async function login(p,id='noor'){
 p.setDefaultTimeout(12000)
 await p.goto('/login')
 await p.locator('input:visible').first().fill(id+'@cedar.test')
 await p.locator('input[type=password]').first().fill(passwordFor(id))
 await p.keyboard.press('Enter')
 await pause(p)
 await p.waitForURL(/home|requests/);await pause(p)
}
export async function visit(p,path){await p.goto('/'+path);await pause(p)}
export async function survey(p,i,path){
 let file=await snap(p,i,'routes',path)
 let item={file,url:p.url(),hints:await auditHints(p),overflow:await auditOverflow(p),tags:await renderedComponents(p),title:await p.title(),text:(await p.locator('body').innerText()).slice(0,600)}
 try{await expectNoSeriousAxe(p);item.axe='ok'}catch(e){item.axe=e.message.slice(0,600)}
 fs.appendFileSync('../review/views.jsonl',JSON.stringify(item)+'\n')
}
