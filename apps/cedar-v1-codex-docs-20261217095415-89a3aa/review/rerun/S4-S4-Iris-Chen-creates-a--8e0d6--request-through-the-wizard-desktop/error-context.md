# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: S4.spec.js >> S4 Iris Chen creates a uniquely titled request through the wizard
- Location: tests/blind.js:9:2

# Error details

```
TimeoutError: locator.dragTo: Timeout 8000ms exceeded.
Call log:
  - waiting for getByText('Calculus 17975031972463').last()
    - locator resolved to <option value="13">…</option>
  - attempting move and down action
    2 × waiting for element to be visible and stable
      - element is not visible
    - retrying move and down action
    - waiting 20ms
    2 × waiting for element to be visible and stable
      - element is not visible
    - retrying move and down action
      - waiting 100ms
    15 × waiting for element to be visible and stable
       - element is not visible
     - retrying move and down action
       - waiting 500ms

```

# Page snapshot

```yaml
- generic [ref=f2e2]:
  - generic [ref=f2e4]:
    - generic [ref=f2e5]:
      - link "Skip to main content":
        - /url: "#"
    - banner [ref=f2e8]:
      - generic [ref=f2e9]:
        - generic [ref=f2e11]:
          - button "Navigation" [expanded] [ref=f2e13] [cursor=pointer]
          - strong [ref=f2e17]: ✳︎ Cedar
        - navigation "Primary"
        - generic [ref=f2e19]:
          - generic "Commands" [ref=f2e20]:
            - button "Commands" [ref=f2e21] [cursor=pointer]:
              - generic: ⌕
          - link "Inbox" [ref=f2e23] [cursor=pointer]:
            - /url: /inbox
          - img "Iris Chen" [ref=f2e25]:
            - generic [ref=f2e26]: I
    - navigation "Main" [ref=f2e29]:
      - generic [ref=f2e30]:
        - paragraph [ref=f2e31]: Study desk
        - link "⌂ Home" [ref=f2e32] [cursor=pointer]:
          - /url: /home
          - generic [ref=f2e33]: ⌂
          - text: Home
        - link "☷ Requests" [ref=f2e34] [cursor=pointer]:
          - /url: /requests
          - generic [ref=f2e35]: ☷
          - text: Requests
        - link "＋ New request" [ref=f2e36] [cursor=pointer]:
          - /url: /new
          - generic [ref=f2e37]: ＋
          - text: New request
        - link "✎ Lesson notes" [ref=f2e38] [cursor=pointer]:
          - /url: /notes
          - generic [ref=f2e39]: ✎
          - text: Lesson notes
        - link "↗ Activity" [ref=f2e40] [cursor=pointer]:
          - /url: /activity
          - generic [ref=f2e41]: ↗
          - text: Activity
        - link "✉ Inbox" [ref=f2e45] [cursor=pointer]:
          - /url: /inbox
          - generic [ref=f2e46]: ✉
          - text: Inbox
        - link "⚙ Settings" [ref=f2e47] [cursor=pointer]:
          - /url: /settings
          - generic [ref=f2e48]: ⚙
          - text: Settings
        - link "? Help" [ref=f2e49] [cursor=pointer]:
          - /url: /help
          - generic [ref=f2e50]: "?"
          - text: Help
        - generic [ref=f2e51]:
          - text: Iris Chen
          - generic [ref=f2e52]: learner
          - button "Sign out" [ref=f2e54] [cursor=pointer]
    - main [ref=f2e56]:
      - generic [ref=f2e57]:
        - banner [ref=f2e59]:
          - generic [ref=f2e60]:
            - heading "Requests" [level=1] [ref=f2e64]
            - button "New request" [ref=f2e67] [cursor=pointer]
        - generic [ref=f2e69]:
          - generic "Search titles" [ref=f2e70]:
            - searchbox "Search titles" [ref=f2e77]
          - button "Title ↓" [ref=f2e79] [cursor=pointer]
          - button "Refresh" [ref=f2e82] [cursor=pointer]
          - generic [ref=f2e84]: 15 requests
        - grid [ref=f2e88]:
          - row [ref=f2e89]:
            - columnheader [ref=f2e90]:
              - generic "Select all rows" [ref=f2e91]:
                - checkbox "Select all rows" [ref=f2e94] [cursor=pointer]
            - columnheader "Topic" [ref=f2e95]
            - columnheader "Stage" [ref=f2e98]
            - columnheader "Pin" [ref=f2e101]
            - columnheader "Course" [ref=f2e104]
          - row [ref=f2e107] [cursor=pointer]:
            - gridcell [ref=f2e108]:
              - generic "Select row" [ref=f2e109]:
                - checkbox "Select row" [ref=f2e112]
            - gridcell "Calculus 17975031972463" [ref=f2e113]
            - gridcell "Requested" [ref=f2e115]
            - gridcell [ref=f2e117]
            - gridcell "Algebra 102" [ref=f2e118]
          - row [ref=f2e120] [cursor=pointer]:
            - gridcell [ref=f2e121]:
              - generic "Select row" [ref=f2e122]:
                - checkbox "Select row" [ref=f2e125]
            - gridcell "Calculus 179750315901932" [ref=f2e126]
            - gridcell "Requested" [ref=f2e128]
            - gridcell [ref=f2e130]
            - gridcell "Algebra 102" [ref=f2e131]
          - row [ref=f2e133] [cursor=pointer]:
            - gridcell [ref=f2e134]:
              - generic "Select row" [ref=f2e135]:
                - checkbox "Select row" [ref=f2e138]
            - gridcell "Calculus 179750314608428xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" [ref=f2e139]
            - gridcell "Requested" [ref=f2e141]
            - gridcell [ref=f2e143]
            - gridcell "Algebra 102" [ref=f2e144]
          - row [ref=f2e146] [cursor=pointer]:
            - gridcell [ref=f2e147]:
              - generic "Select row" [ref=f2e148]:
                - checkbox "Select row" [ref=f2e151]
            - gridcell "Calculus 179750313722726" [ref=f2e152]
            - gridcell "Requested" [ref=f2e154]
            - gridcell [ref=f2e156]
            - gridcell "Algebra 102" [ref=f2e157]
          - row [ref=f2e159] [cursor=pointer]:
            - gridcell [ref=f2e160]:
              - generic "Select row" [ref=f2e161]:
                - checkbox "Select row" [ref=f2e164]
            - gridcell "Calculus 179750313621824" [ref=f2e165]
            - gridcell "Requested" [ref=f2e167]
            - gridcell [ref=f2e169]
            - gridcell "Algebra 102" [ref=f2e170]
          - row [ref=f2e172] [cursor=pointer]:
            - gridcell [ref=f2e173]:
              - generic "Select row" [ref=f2e174]:
                - checkbox "Select row" [ref=f2e177]
            - gridcell "Calculus 179750309537015" [ref=f2e178]
            - gridcell "Requested" [ref=f2e180]
            - gridcell [ref=f2e182]
            - gridcell "Algebra 102" [ref=f2e183]
          - row [ref=f2e185] [cursor=pointer]:
            - gridcell [ref=f2e186]:
              - generic "Select row" [ref=f2e187]:
                - checkbox "Select row" [ref=f2e190]
            - gridcell "Calculus 179750308172711xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" [ref=f2e191]
            - gridcell "Requested" [ref=f2e193]
            - gridcell [ref=f2e195]
            - gridcell "Algebra 102" [ref=f2e196]
          - row [ref=f2e198] [cursor=pointer]:
            - gridcell [ref=f2e199]:
              - generic "Select row" [ref=f2e200]:
                - checkbox "Select row" [ref=f2e203]
            - gridcell "Calculus 17975030762879" [ref=f2e204]
            - gridcell "Requested" [ref=f2e206]
            - gridcell [ref=f2e208]
            - gridcell "Algebra 102" [ref=f2e209]
          - row [ref=f2e211] [cursor=pointer]:
            - gridcell [ref=f2e212]:
              - generic "Select row" [ref=f2e213]:
                - checkbox "Select row" [ref=f2e216]
            - gridcell "Calculus 17975030718497" [ref=f2e217]
            - gridcell "Requested" [ref=f2e219]
            - gridcell [ref=f2e221]
            - gridcell "Algebra 102" [ref=f2e222]
          - row [ref=f2e224] [cursor=pointer]:
            - gridcell [ref=f2e225]:
              - generic "Select row" [ref=f2e226]:
                - checkbox "Select row" [ref=f2e229]
            - gridcell "Café survey confidence intervals" [ref=f2e230]
            - gridcell "Requested" [ref=f2e232]
            - gridcell [ref=f2e234]
            - gridcell "Algebra 101" [ref=f2e235]
          - row [ref=f2e237] [cursor=pointer]:
            - gridcell [ref=f2e238]:
              - generic "Select row" [ref=f2e239]:
                - checkbox "Select row" [ref=f2e242]
            - gridcell "Balancing redox reactions in acid" [ref=f2e243]
            - gridcell "Requested" [ref=f2e245]
            - gridcell [ref=f2e247]
            - gridcell "Algebra 101" [ref=f2e248]
          - row [ref=f2e250] [cursor=pointer]:
            - gridcell [ref=f2e251]:
              - generic "Select row" [ref=f2e252]:
                - checkbox "Select row" [ref=f2e255]
            - gridcell "Finding limits from a graph" [ref=f2e256]
            - gridcell "Requested" [ref=f2e258]
            - gridcell [ref=f2e260]
            - gridcell "Algebra 104" [ref=f2e261]
          - row [ref=f2e263] [cursor=pointer]:
            - gridcell [ref=f2e264]:
              - generic "Select row" [ref=f2e265]:
                - checkbox "Select row" [ref=f2e268]
            - gridcell "Proof by induction for sums" [ref=f2e269]
            - gridcell "Requested" [ref=f2e271]
            - gridcell [ref=f2e273]
            - gridcell "Algebra 101" [ref=f2e274]
          - row [ref=f2e276] [cursor=pointer]:
            - gridcell [ref=f2e277]:
              - generic "Select row" [ref=f2e278]:
                - checkbox "Select row" [ref=f2e281]
            - gridcell "Cafe survey confidence intervals" [ref=f2e282]
            - gridcell "Requested" [ref=f2e284]
            - gridcell [ref=f2e286]
            - gridcell "Algebra 101" [ref=f2e287]
          - row [ref=f2e289] [cursor=pointer]:
            - gridcell [ref=f2e290]:
              - generic "Select row" [ref=f2e291]:
                - checkbox "Select row" [ref=f2e294]
            - gridcell "東京 • Solving linear systems" [ref=f2e295]
            - gridcell "Requested" [ref=f2e297]
            - gridcell [ref=f2e299]
            - gridcell "Algebra 107" [ref=f2e300]
        - navigation "Pagination" [ref=f2e303]:
          - list [ref=f2e304]:
            - listitem [ref=f2e305]:
              - button "Previous" [disabled] [ref=f2e306]
            - listitem [ref=f2e312]:
              - button "Go to page 1" [ref=f2e313]: "1"
            - listitem [ref=f2e314]:
              - button "Next" [disabled] [ref=f2e315]
        - generic:
          - status
          - generic: 0 selected
          - generic: Pin selected
        - dialog [ref=f2e322]:
          - generic [ref=f2e323]:
            - banner [ref=f2e324]:
              - generic [ref=f2e326]:
                - text: "Request #13"
                - generic [ref=f2e327]:
                  - button "Copy"
                  - status [ref=f2e328]
              - button "Close" [ref=f2e329] [cursor=pointer]
            - generic [ref=f2e333]:
              - generic:
                - heading "Calculus 17975031972463" [level=2] [ref=f2e334]
                - generic [ref=f2e335]: Requested
                - paragraph [ref=f2e337]: Algebra 102 · 15 minutes
                - paragraph [ref=f2e338]: 2026-12-17T11:00
                - paragraph [ref=f2e342]: No additional detail
                - generic [ref=f2e343]:
                  - link "Lesson notes" [ref=f2e344] [cursor=pointer]:
                    - /url: /notes?id=13
                  - link "Activity" [ref=f2e345] [cursor=pointer]:
                    - /url: /activity?id=13
  - generic: Discard changes?
  - generic: Your saved preferences will stay in place.
  - generic: Cancel
  - generic: Discard
  - generic [ref=f2e346]: Requests · Cedar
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
  52  |  await btn(/pin/i).click();await btn(/undo/i).click();await p.reload();await row.press('Enter');await shot('detail');await btn(/copy/i).click();await p.keyboard.press('Escape')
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
> 70  |  const item=q.getByText(title).last();await item.dragTo(q.getByRole('gridcell').last());await q.reload();await expect(item).toBeVisible()
      |                                                  ^ TimeoutError: locator.dragTo: Timeout 8000ms exceeded.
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