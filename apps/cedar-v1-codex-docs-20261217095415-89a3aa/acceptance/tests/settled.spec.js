import {test,expect} from '@playwright/test'
import {login,visit,survey} from './desk.js'
test('settled workspaces',async({page:p},i)=>{
 test.setTimeout(80000)
 await login(p,'ana')
 for(let [path,tag] of [['home','c2-bar-chart'],['activity?id=-20','c2-timeline'],['schedule?id=-10','c2-scheduler'],['board','c2-kanban']]){
 await visit(p,path);await expect(p.locator(tag).first()).toBeVisible()
 await p.waitForTimeout(1400)
 await survey(p,i,path.split('?')[0])
 }
})
