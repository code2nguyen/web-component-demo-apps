import {test,expect} from '@playwright/test'
import {login,visit,pause} from './desk.js'
import {snap,renderedComponents} from './helpers.js'
import {delayResponses,failResponses} from './chaos.js'
import fs from 'node:fs'
test('onboarding tip and permanent dismissal',async({page:p},i)=>{
 test.setTimeout(80000)
 const capture=async (name,tag)=>{
 const ctl=p.locator(tag).first()
 await expect(ctl).toBeVisible()
 await snap(p,i,'feedback',name)
 fs.appendFileSync('../review/moments.jsonl',JSON.stringify({name,width:i.project.name,tags:await renderedComponents(p)})+'\n')
 }
 await visit(p,'login')
 await p.getByRole('button',{name:'Register'}).first().click()
 await p.getByRole('textbox',{name:'Name',exact:true}).fill('Mira Rain')
 await p.getByRole('textbox',{name:'Email',exact:true}).fill('mira'+Date.now()+i.project.name+'@cedar.test')
 await p.getByRole('textbox',{name:'Password',exact:true}).fill('Temp!1234-'+Date.now())
 await p.getByRole('button',{name:'Register'}).first().click()
 await p.waitForURL(/home/)
 const dot='c2-beacon [part~=beacon]'
 await capture('intro',dot)
 await p.locator(dot).first().click()
 await expect(p.getByText('Plan your first lesson',{exact:true}).first()).toBeVisible()
 await snap(p,i,'feedback','open-tip')
 await p.locator('c2-beacon [part~=dismiss]').first().click()
 await p.reload();await pause(p);await expect(p.locator('c2-beacon')).toHaveCount(0)
})
