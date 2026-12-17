import {test,expect} from '@playwright/test'
import {login,survey,visit,pause} from './desk.js'
import {failResponses} from './chaos.js'
test('direct access',async({page:p},i)=>{
 test.setTimeout(225000)
 await visit(p,'login');await survey(p,i,'login')
 await login(p,'ana')
 for(let route of 'home requests new board notes schedule activity inbox settings admin help unknown requests?id=999999999'.split(' ')){
 await visit(p,route);await p.reload();await pause(p);await p.locator('c2-skeleton').first().waitFor({state:'hidden'});await survey(p,i,route.split('?').length>1?'missing':route)
 await p.goBack();await pause(p);await p.goForward();await pause(p);await expect(p).toHaveURL(new RegExp(route.split('?')[0]))
 }
})
