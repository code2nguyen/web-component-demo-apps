# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: S1.spec.js >> S1 Call the protected list anonymously
- Location: tests/blind.js:9:2

# Error details

```
Error: page.goto: net::ERR_ABORTED at http://127.0.0.1:4173/login
Call log:
  - navigating to "http://127.0.0.1:4173/login", waiting until "load"

```

# Page snapshot

```yaml
- generic [ref=f3e4]:
  - strong [ref=f3e5]: ✳︎ Cedar
  - paragraph [ref=f3e6]: Campus tutoring
  - heading "Sign in" [level=1] [ref=f3e7]
  - generic [ref=f3e9]:
    - generic [ref=f3e10]: Email
    - generic "Email" [ref=f3e14]:
      - textbox "Email" [ref=f3e17]
  - generic [ref=f3e20]:
    - generic [ref=f3e21]: Password
    - generic "Password" [ref=f3e25]:
      - generic [ref=f3e26]:
        - textbox "Password" [ref=f3e27]
        - button "Show password" [ref=f3e28] [cursor=pointer]
      - status [ref=f3e33]
  - button "Sign in" [ref=f3e36] [cursor=pointer]
  - generic [ref=f3e38]:
    - button "Register" [ref=f3e40] [cursor=pointer]
    - button "Email reset link" [ref=f3e43] [cursor=pointer]
```

# Test source

```ts
  1  | import {test,expect} from '@playwright/test'
  2  | import {snap,auditHints,renderedComponents,expectNoSeriousAxe,passwordFor} from './helpers.js'
  3  | import {auditOverflow} from './chaos.js'
  4  | import fs from 'node:fs'
  5  | export const pause=p=>p.waitForTimeout(500), at=(p,t)=>p.getByText(t,{exact:true}).first()
  6  | export async function login(p,id='noor'){
  7  |  p.setDefaultTimeout(8000)
  8  |  await p.goto('/login')
  9  |  await p.locator('input:visible').first().fill(id+'@cedar.test')
  10 |  await p.locator('input[type=password]').first().fill(passwordFor(id))
  11 |  await p.keyboard.press('Enter')
  12 |  await pause(p)
  13 |  await p.waitForURL(/home|requests/);await pause(p)
  14 | }
> 15 | export async function visit(p,path){await p.goto('/'+path);await pause(p)}
     |                                             ^ Error: page.goto: net::ERR_ABORTED at http://127.0.0.1:4173/login
  16 | export async function survey(p,i,path){
  17 |  let file=await snap(p,i,'routes',path)
  18 |  let item={file,url:p.url(),hints:await auditHints(p),overflow:await auditOverflow(p),tags:await renderedComponents(p),title:await p.title(),text:(await p.locator('body').innerText()).slice(0,600)}
  19 |  try{await expectNoSeriousAxe(p);item.axe='ok'}catch(e){item.axe=e.message.slice(0,600)}
  20 |  fs.appendFileSync('../review/views.jsonl',JSON.stringify(item)+'\n')
  21 | }
  22 | 
```