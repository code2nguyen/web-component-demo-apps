# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: S2.spec.js >> S2 Open home as Noor and inspect colored totals and target explanation
- Location: tests/blind.js:9:2

# Error details

```
TimeoutError: locator.click: Timeout 8000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /undo/i }).first()

```

# Page snapshot

```yaml
- generic [ref=f1e2]:
  - generic [ref=f1e4]:
    - generic [ref=f1e5]:
      - link "Skip to main content":
        - /url: "#"
    - banner [ref=f1e8]:
      - generic [ref=f1e9]:
        - generic [ref=f1e11]:
          - button "Navigation" [expanded] [ref=f1e13] [cursor=pointer]
          - strong [ref=f1e17]: ✳︎ Cedar
        - navigation "Primary"
        - generic [ref=f1e19]:
          - generic "Commands" [ref=f1e20]:
            - button "Commands" [ref=f1e21] [cursor=pointer]:
              - generic: ⌕
          - link "Inbox" [ref=f1e23] [cursor=pointer]:
            - /url: /inbox
          - img "Noor Ali" [ref=f1e25]:
            - generic [ref=f1e26]: "N"
    - navigation "Main" [ref=f1e29]:
      - generic [ref=f1e30]:
        - paragraph [ref=f1e31]: Study desk
        - link "⌂ Home" [ref=f1e32] [cursor=pointer]:
          - /url: /home
          - generic [ref=f1e33]: ⌂
          - text: Home
        - link "☷ Requests" [ref=f1e34] [cursor=pointer]:
          - /url: /requests
          - generic [ref=f1e35]: ☷
          - text: Requests
        - link "＋ New request" [ref=f1e36] [cursor=pointer]:
          - /url: /new
          - generic [ref=f1e37]: ＋
          - text: New request
        - link "▥ Board" [ref=f1e38] [cursor=pointer]:
          - /url: /board
          - generic [ref=f1e39]: ▥
          - text: Board
        - link "✎ Lesson notes" [ref=f1e40] [cursor=pointer]:
          - /url: /notes
          - generic [ref=f1e41]: ✎
          - text: Lesson notes
        - link "◷ Schedule" [ref=f1e42] [cursor=pointer]:
          - /url: /schedule
          - generic [ref=f1e43]: ◷
          - text: Schedule
        - link "↗ Activity" [ref=f1e44] [cursor=pointer]:
          - /url: /activity
          - generic [ref=f1e45]: ↗
          - text: Activity
        - link "✉ Inbox" [ref=f1e49] [cursor=pointer]:
          - /url: /inbox
          - generic [ref=f1e50]: ✉
          - text: Inbox
        - link "⚙ Settings" [ref=f1e51] [cursor=pointer]:
          - /url: /settings
          - generic [ref=f1e52]: ⚙
          - text: Settings
        - link "? Help" [ref=f1e53] [cursor=pointer]:
          - /url: /help
          - generic [ref=f1e54]: "?"
          - text: Help
        - generic [ref=f1e55]:
          - text: Noor Ali
          - generic [ref=f1e56]: tutor
          - button "Sign out" [ref=f1e58] [cursor=pointer]
    - main [ref=f1e60]:
      - generic [ref=f1e61]:
        - banner [ref=f1e63]:
          - generic [ref=f1e64]:
            - heading "Requests" [level=1] [ref=f1e68]
            - button "New request" [ref=f1e71] [cursor=pointer]
        - generic [ref=f1e73]:
          - generic "Search titles" [ref=f1e74]:
            - searchbox "Search titles" [ref=f1e81]
          - button "Title ↑" [ref=f1e83] [cursor=pointer]
          - button "Refresh" [ref=f1e86] [cursor=pointer]
          - generic [ref=f1e88]: 1,000 requests
        - grid [ref=f1e92]:
          - row [ref=f1e93]:
            - columnheader [ref=f1e94]:
              - generic "Select all rows" [ref=f1e95]:
                - checkbox "Select all rows" [checked=mixed] [ref=f1e98] [cursor=pointer]
            - columnheader "Topic" [ref=f1e99]
            - columnheader "Stage" [ref=f1e102]
            - columnheader "Pin" [ref=f1e105]
            - columnheader "Course" [ref=f1e108]
          - row [ref=f1e111] [cursor=pointer]:
            - gridcell [ref=f1e112]:
              - generic "Select row" [ref=f1e113]:
                - checkbox "Select row" [ref=f1e116]
            - gridcell "Cafe survey confidence intervals" [ref=f1e117]
            - gridcell "Complete" [ref=f1e119]
            - gridcell [ref=f1e121]
            - gridcell "Physics 116" [ref=f1e122]
          - row [ref=f1e124] [cursor=pointer]:
            - gridcell [ref=f1e125]:
              - generic "Select row" [ref=f1e126]:
                - checkbox "Select row" [ref=f1e129]
            - gridcell "Café survey confidence intervals" [ref=f1e130]
            - gridcell "Complete" [ref=f1e132]
            - gridcell [ref=f1e134]
            - gridcell "Algebra 101" [ref=f1e135]
          - row [ref=f1e137] [cursor=pointer]:
            - gridcell [ref=f1e138]:
              - generic "Select row" [ref=f1e139]:
                - checkbox "Select row" [ref=f1e142]
            - gridcell "Cafe survey confidence intervals" [ref=f1e143]
            - gridcell "Complete" [ref=f1e145]
            - gridcell [ref=f1e147]
            - gridcell "Algebra 101" [ref=f1e148]
          - row [ref=f1e150] [cursor=pointer]:
            - gridcell [ref=f1e151]:
              - generic "Select row" [ref=f1e152]:
                - checkbox "Select row" [ref=f1e155]
            - gridcell "Café survey confidence intervals" [ref=f1e156]
            - gridcell "Complete" [ref=f1e158]
            - gridcell [ref=f1e160]
            - gridcell "Algebra 101" [ref=f1e161]
          - row [ref=f1e163] [cursor=pointer]:
            - gridcell [ref=f1e164]:
              - generic "Select row" [ref=f1e165]:
                - checkbox "Select row" [ref=f1e168]
            - gridcell "Cafe survey confidence intervals" [ref=f1e169]
            - gridcell "Complete" [ref=f1e171]
            - gridcell [ref=f1e173]
            - gridcell "Algebra 101" [ref=f1e174]
          - row [ref=f1e176] [cursor=pointer]:
            - gridcell [ref=f1e177]:
              - generic "Select row" [ref=f1e178]:
                - checkbox "Select row" [ref=f1e181]
            - gridcell "Café survey confidence intervals" [ref=f1e182]
            - gridcell "Complete" [ref=f1e184]
            - gridcell [ref=f1e186]
            - gridcell "Geometry 122" [ref=f1e187]
          - row [ref=f1e189] [cursor=pointer]:
            - gridcell [ref=f1e190]:
              - generic "Select row" [ref=f1e191]:
                - checkbox "Select row" [ref=f1e194]
            - gridcell "Cafe survey confidence intervals" [ref=f1e195]
            - gridcell "Complete" [ref=f1e197]
            - gridcell [ref=f1e199]
            - gridcell "Geometry 116" [ref=f1e200]
          - row [ref=f1e202] [cursor=pointer]:
            - gridcell [ref=f1e203]:
              - generic "Select row" [ref=f1e204]:
                - checkbox "Select row" [ref=f1e207]
            - gridcell "Café survey confidence intervals" [ref=f1e208]
            - gridcell "Complete" [ref=f1e210]
            - gridcell [ref=f1e212]
            - gridcell "Algebra 101" [ref=f1e213]
          - row [ref=f1e215] [cursor=pointer]:
            - gridcell [ref=f1e216]:
              - generic "Select row" [ref=f1e217]:
                - checkbox "Select row" [ref=f1e220]
            - gridcell "Cafe survey confidence intervals" [ref=f1e221]
            - gridcell "Complete" [ref=f1e223]
            - gridcell [ref=f1e225]
            - gridcell "Algebra 101" [ref=f1e226]
          - row [ref=f1e228] [cursor=pointer]:
            - gridcell [ref=f1e229]:
              - generic "Select row" [ref=f1e230]:
                - checkbox "Select row" [ref=f1e233]
            - gridcell "Café survey confidence intervals" [ref=f1e234]
            - gridcell "Complete" [ref=f1e236]
            - gridcell [ref=f1e238]
            - gridcell "Algebra 101" [ref=f1e239]
          - row [ref=f1e241] [cursor=pointer]:
            - gridcell [ref=f1e242]:
              - generic "Select row" [ref=f1e243]:
                - checkbox "Select row" [ref=f1e246]
            - gridcell "Cafe survey confidence intervals" [ref=f1e247]
            - gridcell "Complete" [ref=f1e249]
            - gridcell [ref=f1e251]
            - gridcell "Algebra 101" [ref=f1e252]
          - row [ref=f1e254] [cursor=pointer]:
            - gridcell [ref=f1e255]:
              - generic "Select row" [ref=f1e256]:
                - checkbox "Select row" [ref=f1e259]
            - gridcell "Café survey confidence intervals" [ref=f1e260]
            - gridcell "Complete" [ref=f1e262]
            - gridcell [ref=f1e264]
            - gridcell "Biology 122" [ref=f1e265]
          - row [ref=f1e267] [cursor=pointer]:
            - gridcell [ref=f1e268]:
              - generic "Select row" [ref=f1e269]:
                - checkbox "Select row" [ref=f1e272]
            - gridcell "Cafe survey confidence intervals" [ref=f1e273]
            - gridcell "Complete" [ref=f1e275]
            - gridcell [ref=f1e277]
            - gridcell "Biology 116" [ref=f1e278]
          - row [ref=f1e280] [cursor=pointer]:
            - gridcell [ref=f1e281]:
              - generic "Select row" [ref=f1e282]:
                - checkbox "Select row" [ref=f1e285]
            - gridcell "Café survey confidence intervals" [ref=f1e286]
            - gridcell "Complete" [ref=f1e288]
            - gridcell [ref=f1e290]
            - gridcell "Algebra 101" [ref=f1e291]
          - row [ref=f1e293] [cursor=pointer]:
            - gridcell [ref=f1e294]:
              - generic "Select row" [ref=f1e295]:
                - checkbox "Select row" [ref=f1e298]
            - gridcell "Cafe survey confidence intervals" [ref=f1e299]
            - gridcell "Complete" [ref=f1e301]
            - gridcell [ref=f1e303]
            - gridcell "Algebra 101" [ref=f1e304]
          - row [ref=f1e306] [cursor=pointer]:
            - gridcell [ref=f1e307]:
              - generic "Select row" [ref=f1e308]:
                - checkbox "Select row" [ref=f1e311]
            - gridcell "Café survey confidence intervals" [ref=f1e312]
            - gridcell "Complete" [ref=f1e314]
            - gridcell [ref=f1e316]
            - gridcell "Algebra 101" [ref=f1e317]
          - row [ref=f1e319] [cursor=pointer]:
            - gridcell [ref=f1e320]:
              - generic "Select row" [ref=f1e321]:
                - checkbox "Select row" [ref=f1e324]
            - gridcell "Cafe survey confidence intervals" [ref=f1e325]
            - gridcell "Booked" [ref=f1e327]
            - gridcell [ref=f1e329]
            - gridcell "Algebra 101" [ref=f1e330]
          - row [ref=f1e332] [cursor=pointer]:
            - gridcell [ref=f1e333]:
              - generic "Select row" [ref=f1e334]:
                - checkbox "Select row" [ref=f1e337]
            - gridcell "Café survey confidence intervals" [ref=f1e338]
            - gridcell "Booked" [ref=f1e340]
            - gridcell [ref=f1e342]
            - gridcell "Calculus 122" [ref=f1e343]
          - row [ref=f1e345] [cursor=pointer]:
            - gridcell [ref=f1e346]:
              - generic "Select row" [ref=f1e347]:
                - checkbox "Select row" [ref=f1e350]
            - gridcell "Cafe survey confidence intervals" [ref=f1e351]
            - gridcell "Requested" [ref=f1e353]
            - gridcell [ref=f1e355]
            - gridcell "Calculus 116" [ref=f1e356]
          - row [ref=f1e358] [cursor=pointer]:
            - gridcell [ref=f1e359]:
              - generic "Select row" [ref=f1e360]:
                - checkbox "Select row" [ref=f1e363]
            - gridcell "Café survey confidence intervals" [ref=f1e364]
            - gridcell "Requested" [ref=f1e366]
            - gridcell [ref=f1e368]
            - gridcell "Algebra 101" [ref=f1e369]
          - row [ref=f1e371] [cursor=pointer]:
            - gridcell [ref=f1e372]:
              - generic "Select row" [ref=f1e373]:
                - checkbox "Select row" [ref=f1e376]
            - gridcell "Cafe survey confidence intervals" [ref=f1e377]
            - gridcell "Complete" [ref=f1e379]
            - gridcell [ref=f1e381]
            - gridcell "Algebra 101" [ref=f1e382]
          - row [ref=f1e384] [cursor=pointer]:
            - gridcell [ref=f1e385]:
              - generic "Select row" [ref=f1e386]:
                - checkbox "Select row" [ref=f1e389]
            - gridcell "Café survey confidence intervals" [ref=f1e390]
            - gridcell "Complete" [ref=f1e392]
            - gridcell [ref=f1e394]
            - gridcell "Algebra 101" [ref=f1e395]
          - row [ref=f1e397] [cursor=pointer]:
            - gridcell [ref=f1e398]:
              - generic "Select row" [ref=f1e399]:
                - checkbox "Select row" [ref=f1e402]
            - gridcell "Cafe survey confidence intervals" [ref=f1e403]
            - gridcell "Complete" [ref=f1e405]
            - gridcell [ref=f1e407]
            - gridcell "Algebra 101" [ref=f1e408]
          - row [ref=f1e410] [cursor=pointer]:
            - gridcell [ref=f1e411]:
              - generic "Select row" [ref=f1e412]:
                - checkbox "Select row" [ref=f1e415]
            - gridcell "Café survey confidence intervals" [ref=f1e416]
            - gridcell "Complete" [ref=f1e418]
            - gridcell [ref=f1e420]
            - gridcell "Statistics 122" [ref=f1e421]
        - navigation "Pagination" [ref=f1e425]:
          - list [ref=f1e426]:
            - listitem [ref=f1e427]:
              - button "Previous" [ref=f1e428] [cursor=pointer]
            - listitem [ref=f1e434]:
              - button "Go to page 1" [ref=f1e435] [cursor=pointer]: "1"
            - listitem [ref=f1e436]:
              - button "Jump to page 3, skipping 4 pages" [ref=f1e437] [cursor=pointer]:
                - generic [aria-hidden] [ref=f1e438]: …
            - listitem [ref=f1e439]:
              - button "Go to page 6" [ref=f1e440] [cursor=pointer]: "6"
            - listitem [ref=f1e441]:
              - button "Go to page 7" [ref=f1e442]: "7"
            - listitem [ref=f1e443]:
              - button "Go to page 8" [ref=f1e444] [cursor=pointer]: "8"
            - listitem [ref=f1e445]:
              - button "Go to page 9" [ref=f1e446] [cursor=pointer]: "9"
            - listitem [ref=f1e447]:
              - button "Go to page 10" [ref=f1e448] [cursor=pointer]: "10"
            - listitem [ref=f1e449]:
              - button "Next" [ref=f1e450] [cursor=pointer]
        - generic:
          - status: 2 selected
          - generic [ref=f1e456]:
            - generic [ref=f1e457]: 2 selected
            - button "Pin selected" [ref=f1e462] [cursor=pointer]
            - button "Clear selection" [ref=f1e464] [cursor=pointer]
  - generic: Discard changes?
  - generic: Your saved preferences will stay in place.
  - generic: Cancel
  - generic: Discard
  - generic [ref=f1e468]: Requests · Cedar
```

# Test source

```ts
  1   | import {test,expect} from '@playwright/test'
  2   | import {snap,passwordFor,expectNoHorizontalScroll} from './helpers.js'
  3   | import {login,pause,visit,at} from './desk.js'
  4   | import {outOfOrder,delayResponses,holdResponses,failResponses,countRequests,watchErrors,auditOverflow,expireSession} from './chaos.js'
  5   | import fs from 'node:fs'
  6   | const cases=JSON.parse(fs.readFileSync('../case.json','utf8')), queue='**/api/requests**'
  7   | export function blind(id){
  8   |  const scenario=[...cases.testScenarios,...cases.edgeCases].find(s=>s.id===id)
  9   |  test(id+' '+scenario.steps[0],async({page:p,request,context},i)=>{
  10  |  test.setTimeout(50000)
  11  |  const uid=Date.now().toString()+i.workerIndex,title='Calculus '+uid, btn=name=>p.getByRole('button',{name}).first(),field=name=>p.getByRole('textbox',{name,exact:true}).first(),shot=step=>snap(p,i,id,step),search=p.getByRole('searchbox').first(),row=p.getByRole('gridcell').nth(1),pick=p.getByRole('checkbox',{name:'Select row'}).first(),err=watchErrors(p)
  12  |  const start=async(t=title)=>{
  13  |  await visit(p,'new')
  14  |  await btn(/^Review$/).click()
  15  |  await expect(field('Title')).toBeVisible()
  16  |  await field('Title').fill(t)
  17  |  const course=p.getByRole('combobox',{name:'Course'})
  18  |  await course.fill('Algebra');await pause(p);await course.press('ArrowDown');await course.press('Enter')
  19  |  await field('Minutes').fill('15m');await field('Minutes').press('Tab')
  20  |  await p.getByRole('option',{name:'11:00 AM'}).click()
  21  |  await btn(/^Review$/).click();await pause(p);await shot('review')
  22  |  }
  23  |  const submit=btn(/submit|send|create|confirm/i)
  24  |  const result=async()=>{await pause(p);await shot('created');await expect(p.getByText(title,{exact:false}).first()).toBeVisible()}
  25  |  if(id==='S1'){
  26  |  expect((await request.get('/api/requests')).status()).toBe(401)
  27  |  await visit(p,'login');await btn('Show password').click();await expect(btn('Show password')).toHaveAttribute('aria-pressed','true');await btn('Show password').click()
  28  |  const email=uid+'@cedar.test'
  29  |  await field('Email').fill(email);await field('Password').fill(passwordFor('learner'))
  30  |  await btn('Register').click();await pause(p);await shot('registration')
  31  |  if(await field('Name').count()){await field('Name').fill('Review Tutor');await btn('Register').click()}
  32  |  await p.waitForURL(/home|requests/,{timeout:5000})
  33  |  await visit(p,'admin');await shot('forbidden')
  34  |  expect((await p.request.get('/api/admin')).status()).toBe(403)
  35  |  if(!await btn('Sign out').isVisible())await btn('Navigation').click()
  36  |  await btn('Sign out').click();await visit(p,'login');await field('Email').fill(email);await btn('Email reset link').click();await btn('Email reset link').click();await pause(p)
  37  |  const messages=await (await request.get('http://127.0.0.1:11080/email')).json()
  38  |  const msg=messages.find(x=>JSON.stringify(x.to).includes(email));expect(msg).toBeTruthy()
  39  |  const url=(msg.text||msg.html).match(/http[^\s"<>]+/)[0];await p.goto(url);await field('Password').fill('NewSecret!567');await btn(/save|reset password/i).click();await p.goto(url);await shot('reset')
  40  |  expect((await p.request.get('/api/requests')).status()).toBe(401)
  41  |  return
  42  |  }
  43  |  const actor=({S3:'luca',S4:'iris',S5:'ana',E5:'iris',E7:'iris',E9:'iris',E12:'iris'})[id]||'noor'
  44  |  await login(p,actor)
  45  |  if(id.startsWith('S'))await shot(actor)
  46  |  if(id==='S2'){
  47  |  await btn('Goal help').click();await p.keyboard.press('Escape');await btn('Commands').hover();await btn('Commands').focus()
  48  |  await p.keyboard.press('Control+k');await pause(p);await shot('commands');await p.locator('c2-command input').first().fill('Requests');await pause(p);await p.keyboard.press('Enter');await p.waitForURL(/requests/,{timeout:4000})
  49  |  await search.fill('cafe');await expect(row).toContainText(/caf[eé]/i);await btn(/clear/i).click()
  50  |  await btn(/Title/).click();await p.mouse.wheel(0,800);await btn(/next/i).click()
  51  |  await pick.check();await p.getByRole('checkbox',{name:'Select row'}).nth(1).check()
> 52  |  await btn(/pin/i).click();await btn(/undo/i).click();await p.reload();await row.press('Enter');await shot('detail');await btn(/copy/i).click();await p.keyboard.press('Escape')
      |                                               ^ TimeoutError: locator.click: Timeout 8000ms exceeded.
  53  |  await delayResponses(p,queue,2000);await btn('Refresh').click();await shot('delay');await p.waitForTimeout(2300)
  54  |  await failResponses(p,queue);await btn('Refresh').click();await pause(p);await shot('error');await btn(/retry/i).click()
  55  |  }
  56  |  if(id==='S3'){
  57  |  await visit(p,'requests');await shot('empty');await visit(p,'inbox');await shot('inbox');await visit(p,'home')
  58  |  if(await btn(/dismiss/i).isVisible())await btn(/dismiss/i).click()
  59  |  await start();await submit.click();await result();await p.reload();await expect(p.getByText(title).first()).toBeVisible()
  60  |  }
  61  |  if(id==='S4'||id==='E11'){
  62  |  await start();await submit.click();await result()
  63  |  const q=await (await p.context().browser().newContext({baseURL:i.project.use.baseURL,viewport:i.project.use.viewport})).newPage()
  64  |  try{
  65  |  await login(q);await visit(q,'inbox');await q.getByRole('listitem').filter({hasText:title}).first().getByRole('button').first().click();await q.getByText(title,{exact:false}).first().click()
  66  |  await q.waitForURL(/requests.*id=/);const record=new URL(q.url()).searchParams.get('id');expect(record).toBeTruthy()
  67  |  const notes='notes?id='+record
  68  |  if(id==='S4'){
  69  |  await visit(q,'schedule?id='+record);await snap(q,i,id,'scheduler');await q.getByRole('button',{name:/book/i}).first().click()
  70  |  const item=q.getByText(title).last();await item.dragTo(q.getByRole('gridcell').last());await q.reload();await expect(item).toBeVisible()
  71  |  await visit(q,'board');await item.dragTo(q.getByRole('list',{name:'Booked'}));await q.getByText('Undo').click()
  72  |  for(let n=0;n<2;n++){await item.press('Space');await q.keyboard.press('ArrowRight');await q.keyboard.press('Space');await pause(q)}
  73  |  await q.reload();await expect(q.getByRole('list',{name:'Teaching'})).toContainText(title)
  74  |  }
  75  |  await visit(q,notes)
  76  |  const another=await q.context().newPage();await visit(another,notes)
  77  |  for(const page of [q,another]){await page.locator('[contenteditable=true]').first().click();await page.keyboard.press('Control+b');await page.keyboard.type(page===q?'Derivative':'Chain rule');await page.getByRole('button',{name:/save/i}).first().click();await pause(page)}
  78  |  await snap(another,i,id,'conflict');await expect(another.getByText(/conflict|changed|newer/i).first()).toBeVisible()
  79  |  await q.reload();await expect(q.locator('[contenteditable=true]').first()).toContainText('Derivative')
  80  |  if(id==='S4'){await visit(q,'board');await q.getByText(title).first().dragTo(q.getByRole('list',{name:'Complete'}));await visit(p,'inbox');await p.getByText(title,{exact:false}).first().click();await expect(p.getByText('Complete').first()).toBeVisible();await visit(q,'activity?id='+record);await snap(q,i,id,'history');expect((await p.request.post('/api/notes',{data:{id:record,notes:'X'}})).status()).toBe(403)}
  81  |  }finally{await q.context().close()}
  82  |  }
  83  |  if(id==='S5'){
  84  |  await visit(p,'settings');await p.getByRole('switch').click();await shot('dirty')
  85  |  await btn('Commands').click();await pause(p);await p.locator('c2-command input').first().fill('Home');await pause(p);await p.keyboard.press('Enter');await shot('confirm')
  86  |  await btn('Cancel').click();await btn(/discard/i).click();await btn(/^Discard$/).last().click()
  87  |  await visit(p,'settings');await p.getByRole('switch').click();await btn(/save/i).click();await p.reload()
  88  |  await visit(p,'admin');await btn('Show secret').click();await btn('Copy secret').click();await shot('export');await expect(p.getByText('No data')).toHaveCount(0)
  89  |  await p.getByRole('spinbutton').fill('89');await field('Rate, tier 1').fill('Review');await btn('Save program').click();await p.reload();await expect(p.getByRole('spinbutton')).toHaveValue('89')
  90  |  }
  91  |  if(id==='S6'){
  92  |  if(!await p.getByRole('link',{name:/Help/}).first().isVisible())await btn('Navigation').click()
  93  |  await p.getByRole('link',{name:/Help/}).first().click();await expect(p.getByRole('math')).toBeVisible();await expect(p.getByText('Keyboard shortcuts')).toBeVisible()
  94  |  await p.locator('input[type=file]').first().setInputFiles({name:'worksheet.txt',mimeType:'text/plain',buffer:Buffer.from('Quadratic formula')});await pause(p);await shot('preview');await expect(p.getByText('Quadratic formula').first()).toBeVisible()
  95  |  await btn(/remove/i).click();await p.reload();await visit(p,'settings');await p.goBack();await expect(p).toHaveURL(/help/);await p.goForward();await expect(p).toHaveURL(/settings/)
  96  |  }
  97  |  if(['E1','E2','E3','E4','E6','E8','E10'].includes(id)){await visit(p,'requests');await expect(row).toBeVisible()}
  98  |  switch(id){
  99  |  case 'E1': case 'E2': {
  100 |  const stats=await outOfOrder(p,queue);await search.fill('sum');await pause(p);await search.fill('cafe')
  101 |  if(id==='E2'){await btn(/Title/).click();await pause(p);await btn(/next/i).click()}
  102 |  await p.waitForTimeout(1900);expect(stats.requests).toBeGreaterThan(1);await expect(row).toContainText(/caf[eé]/i);await expect(p).toHaveURL(/cafe/);break}
  103 |  case 'E3':{const gate=await holdResponses(p,queue);await btn('Refresh').click();await pause(p);await visit(p,'home');gate.release();expect(gate.held).toBeGreaterThan(0);await expect(btn('Goal help')).toBeVisible();await p.goBack();await expect(row).toBeVisible();break}
  104 |  case 'E4':await pick.check();await btn('Refresh').click();await search.focus();await pause(p);await expect(search).toBeFocused();await expect(pick).toBeChecked();break
  105 |  case 'E5':{await start();const count=countRequests(p,'**/api/**','POST');await submit.press('Enter');await p.keyboard.press('Enter');await result();expect(count.count).toBe(1);break}
  106 |  case 'E6':await delayResponses(p,queue,2300);await btn('Refresh').click();await pause(p);await shot('slow');await expect(p.locator('c2-skeleton').first()).toBeVisible();await p.waitForTimeout(2400);await expect(row).toBeVisible();break
  107 |  case 'E7':await start();await failResponses(p,'**/api/**',{method:'POST'});await submit.click();await pause(p);await shot('failed');await expect(p.getByText(title).first()).toBeVisible();await submit.click();await result();break
  108 |  case 'E8':await search.fill('cafe');await pause(p);await btn(/Title/).click();await pause(p);await row.click();await pause(p);await p.goBack();await p.goForward();await p.reload();await expect(p.locator('c2-sheet').first()).toBeVisible();await expect(search).toHaveValue('cafe');break
  109 |  case 'E9':await start(title.padEnd(150,'x'));await submit.click();await visit(p,'requests');await search.fill('never'+uid);await expect(p.locator('c2-status-panel').first()).toBeVisible();await search.fill(title);await expect(row).toContainText(title);break
  110 |  case 'E10':await row.click();await p.setViewportSize({width:375,height:720});await shot('narrow');await expectNoHorizontalScroll(p);await expect(p.locator('c2-sheet').first()).toBeVisible();await p.setViewportSize({width:800,height:400});await p.keyboard.press('Escape');break
  111 |  case 'E12':await start();await expireSession(context);await submit.click();await pause(p);await shot('expired');await expect(p.getByText(/sign in/i).first()).toBeVisible();break
  112 |  }
  113 |  await shot('end');await expectNoHorizontalScroll(p)
  114 |  if(id.startsWith('E'))err.expectNone()
  115 |  })
  116 | }
  117 | 
```