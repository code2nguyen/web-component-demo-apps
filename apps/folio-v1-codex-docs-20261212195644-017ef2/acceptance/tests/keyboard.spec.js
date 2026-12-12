import {test,expect} from '@playwright/test'
import {controls} from './journeys.js'
import {focused,snap,passwordFor} from './helpers.js'
test('Keyboard and visible focus',async({page},info)=>{
 const {email,pw,grid,search,txt}=controls(page)
 await page.goto('/');await email.waitFor()
 const key=k=>page.keyboard.press(k)
 const to=async locator=>{for(let n=0;n<45;n++){if(await locator.evaluate(el=>el.matches(':focus')))return;await key('Tab')}throw Error('Keyboard could not reach '+locator)}
 await to(email);await page.keyboard.type('viewer@example.test');await to(pw);await page.keyboard.type(passwordFor('viewer'));await key('Enter');await grid()
 await to(search);await page.keyboard.type('F-000003');await page.locator('.record strong').first().waitFor();await expect(page.locator('.record strong')).toHaveCount(1)
 await to(page.getByRole('button',{name:'F-000003'}));await snap(page,info,'keyboard','row');await key('Enter');await txt(/Provenance/).waitFor();await key('Escape');await page.waitForTimeout(300)
 console.log('After drawer close',await focused(page));await expect(page.getByRole('button',{name:'F-000003'})).toBeFocused()
 await key('Control+k');await page.locator('c2-command input').waitFor();await page.waitForTimeout(250);console.log('Command palette',await focused(page));await key('Escape');await page.waitForTimeout(300);console.log('After command close',await focused(page));await snap(page,info,'keyboard','return')
})
