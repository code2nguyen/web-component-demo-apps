# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: E11.spec.js >> E11 Sign in and open the same lesson notes in two sessions
- Location: tests/blind.js:9:2

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/conflict|changed|newer/i).first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/conflict|changed|newer/i).first() with timeout 5000ms
  - waiting for getByText(/conflict|changed|newer/i).first()

```

```yaml
- link "Skip to main content":
  - /url: "#"
- banner:
  - button "Navigation" [expanded]
  - strong: ✳︎ Cedar
  - navigation "Primary"
  - button "Commands": ⌕
  - link "Inbox":
    - /url: /inbox
  - img "Noor Ali": "N"
- navigation "Main":
  - paragraph: Study desk
  - link "⌂ Home":
    - /url: /home
  - link "☷ Requests":
    - /url: /requests
  - link "＋ New request":
    - /url: /new
  - link "▥ Board":
    - /url: /board
  - link "✎ Lesson notes":
    - /url: /notes
  - link "◷ Schedule":
    - /url: /schedule
  - link "↗ Activity":
    - /url: /activity
  - link "✉ Inbox":
    - /url: /inbox
  - link "⚙ Settings":
    - /url: /settings
  - link "? Help":
    - /url: /help
  - text: Noor Ali tutor
  - button "Sign out"
- main:
  - banner:
    - heading "Lesson notes" [level=1]
  - status: Service unavailable. Try again.
  - button "Retry"
  - text: "Request #12 Calculus 17975031900990"
  - combobox "Request":
    - option "Calculus 17975031900990" [selected]
    - option "Calculus 179750315901932"
    - option "Calculus 179750315417431"
    - option "Calculus 179750314608428xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    - option "Calculus 179750313722726"
    - option "Calculus 179750313621824"
    - option "Calculus 179750311471319"
    - option "Calculus 179750309537015"
    - option "Calculus 179750308938914"
    - option "Calculus 179750308172711xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    - option "Calculus 17975030762879"
    - option "Calculus 17975030718497"
    - option "Balancing redox reactions in acid"
    - option "Proof by induction for sums"
    - option "東京 • Solving linear systems"
    - option "東京 • Solving linear systems"
    - option "Using \"<em>\" in citations"
    - option "Factoring cubic equations before finals"
    - option "Balancing redox reactions in acid"
    - option "Proof by induction for sums"
    - option "Balancing redox reactions in acid"
    - option "Proof by induction for sums"
    - option "東京 • Solving linear systems"
    - option "Using \"<em>\" in citations"
  - toolbar "Formatting":
    - button "Bold": B
    - button "Italic": I
    - button "Underline": U
    - button "Strikethrough": S
    - button "Link"
    - button "Inline code"
    - button "Bulleted list"
    - button "Numbered list"
    - button "Quote"
    - button "Code block"
  - textbox "Lesson notes":
    - paragraph: Chain rule
  - button "Save notes"
  - button "Reload notes"
  - link "View request →":
    - /url: /requests?id=12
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
  70  |  const item=q.getByText(title).last();await item.dragTo(q.getByRole('gridcell').last());await q.reload();await expect(item).toBeVisible()
  71  |  await visit(q,'board');await item.dragTo(q.getByRole('list',{name:'Booked'}));await q.getByText('Undo').click()
  72  |  for(let n=0;n<2;n++){await item.press('Space');await q.keyboard.press('ArrowRight');await q.keyboard.press('Space');await pause(q)}
  73  |  await q.reload();await expect(q.getByRole('list',{name:'Teaching'})).toContainText(title)
  74  |  }
  75  |  await visit(q,notes)
  76  |  const another=await q.context().newPage();await visit(another,notes)
  77  |  for(const page of [q,another]){await page.locator('[contenteditable=true]').first().click();await page.keyboard.press('Control+b');await page.keyboard.type(page===q?'Derivative':'Chain rule');await page.getByRole('button',{name:/save/i}).first().click();await pause(page)}
> 78  |  await snap(another,i,id,'conflict');await expect(another.getByText(/conflict|changed|newer/i).first()).toBeVisible()
      |                                                                                                         ^ Error: expect(locator).toBeVisible() failed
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