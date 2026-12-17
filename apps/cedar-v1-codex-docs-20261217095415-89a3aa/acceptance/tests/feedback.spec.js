import {test,expect} from '@playwright/test'
import {login,visit,pause} from './desk.js'
import {snap,renderedComponents} from './helpers.js'
import {delayResponses,failResponses} from './chaos.js'
import fs from 'node:fs'
test('feedback and dynamic components',async({page:p},i)=>{
 test.setTimeout(80000)
 const capture=async (name,tag)=>{
 const ctl=p.locator(tag).first()
 await expect(ctl).toBeVisible()
 await snap(p,i,'feedback',name)
 fs.appendFileSync('../review/moments.jsonl',JSON.stringify({name,width:i.project.name,tags:await renderedComponents(p)})+'\n')
 }
 await login(p,'noor')
 await p.getByRole('button',{name:'Goal help'}).click()
 await capture('formula','c2-toggletip')
 await p.keyboard.press('Escape')
 await p.getByRole('button',{name:'Commands'}).focus()
 await p.waitForTimeout(1000)
 await capture('hint','c2-icon-button')
 await p.keyboard.press('Control+k');await pause(p);await capture('palette','c2-command')
 await visit(p,'requests')
 const filter=p.getByRole('searchbox').first()
 await filter.fill('No matches expected '+Date.now())
 await capture('empty','c2-status-panel')
 await p.getByRole('button',{name:'Clear search'}).first().click()
 const box=p.getByRole('checkbox',{name:'Select row'}).first()
 await box.check()
 await p.getByRole('button',{name:'Pin selected'}).first().click()
 await capture('pin','c2-toast')
 await p.getByRole('button',{name:'Undo'}).first().click()
 await pause(p)
 await p.getByRole('gridcell').nth(1).click();await pause(p);await capture('drawer','c2-sheet')
 await p.keyboard.press('Escape');await pause(p)
 await delayResponses(p,'**/api/requests**',2500);await p.getByRole('button',{name:'Refresh'}).click()
 await capture('loading','c2-skeleton')
 await p.waitForTimeout(2900)
 await failResponses(p,'**/api/requests**',{status:503})
 await p.getByRole('button',{name:'Refresh'}).click();await capture('failed','c2-banner')
 await visit(p,'help')
 await p.locator('input[type=file]').first().setInputFiles({name:'worksheet.txt',mimeType:'text/plain',buffer:Buffer.from('Applied algebra')})
 await pause(p);await capture('upload','c2-attachment')
})
