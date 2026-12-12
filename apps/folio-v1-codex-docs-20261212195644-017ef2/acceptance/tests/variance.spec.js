import {test,expect} from '@playwright/test'
import {controls} from './journeys.js'
import {snap,expectNoSeriousAxe,expectNoHorizontalScroll} from './helpers.js'
import {auditOverflow} from './chaos.js'
test('variance and accessibility',async({page:p},info)=>{
 const {login,grid,click,txt,show,search}=controls(p);await login('director');await grid()
 const check=async label=>{await p.waitForTimeout(360);await snap(p,info,'variance',label);console.log(label,await auditOverflow(p));await expectNoHorizontalScroll(p);await expectNoSeriousAxe(p)}
 await check('unicode-long-text-rtl-markup-like-near-duplicates')
 await expect(p.locator('.record script')).toHaveCount(0)
 await click('F-000003');await txt(/Provenance/).waitFor();await check('many-related-missing-optional-date-edges');await p.keyboard.press('Escape')
 await click(/Value/);await txt(/4,000,000,000/).waitFor();await check('extreme-numbers')
 await click(/All lenders/);await p.locator('c2-select input').first().fill('600');await txt(/L-600/).waitFor();await check('large-option-lists');await p.keyboard.press('Escape')
 await click(/Clear filters/);await grid()
 for(let q of ['cafe','été','Ha Noi','<script>','海の波','שמש','F-000001']){await Promise.all([p.waitForResponse(r=>r.url().includes('/api/objects?')),search.fill(q)]);await p.locator('.grid[aria-busy=false]').waitFor();console.log(q,await p.locator('.record strong').allTextContents());expect.soft(await p.locator('.record strong').count()).toBeGreaterThan(0)}
 await click(/Overview/);await check('overview');await click(/Exhibitions/);await check('shows');await show('Panorama');await check('studio');await click('Create');await check('wizard');await click('Team');await check('team')
})
