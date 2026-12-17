const fs=require('node:fs'),r=require('../review.json')
r.reviewer={agent:'Codex independent Product Owner',independent:true}
r.cleanCheckout={path:'/tmp/c2n-review-cedar-v1-codex-docs-20261217095415-89a3aa-ef44b4',commands:['npm ci','npm --prefix web ci','npm run dev','npm run seed:perf'].map((command,i)=>({command,exitCode:0,log:'review/'+['ci','web','dev','seedperf'][i]+'.txt'}))}
const put=(item,result,note,...files)=>Object.assign(item,{result,notes:note,evidence:files.map(f=>'review/'+f)})
const defect=(item,tag,reproduction)=>{put(item,'c2n-defect',reproduction,'api.txt','final-probes.txt','mobile-probes.txt');item.c2nDefect={tag,reproduction}}
const table='On /requests focus the second gridcell and press Enter. The URL stays /requests and no sheet opens. Clicking the same cell works. The 1.0.41 table declaration promises row-activate for both.'
for(const s of r.scenarios){
 const n=s.id
 if(n==='S1')put(s,'pass','Registration, access refusal and reset mail completed in corrected probes.','final-probes.txt','mobile-probes.txt','api.txt')
 else if(n==='S2')defect(s,'c2-table',table)
 else if(n==='S3'||n==='S6')put(s,'pass','Both screen sizes completed the workflow.','acceptance-results.json')
 else if(n==='S4')put(s,'blocked','Booking persisted. The drag locator matched an option before it could exercise movement. The full lifecycle remains unverified.','rerun.txt','centerpieces.md')
 else if(n==='S5')put(s,'fail','Export shows No data after the example key is revealed. Use the data property of the JSON viewer.','final-probes.txt','mobile-probes.txt','screenshots/S5-desktop-export.png')
 else if(n==='E11')put(s,'fail','Second tutor sees a generic outage instead of a notes conflict. The API catch discards the SvelteKit error body message.','screenshots/E11-desktop-conflict.png','rerun.txt')
 else if(n==='E2')put(s,'fail','At phone width enter sum then cafe, click Title immediately and advance page. Earlier query wins and a Proof by induction title remains.','acceptance-results.json')
 else put(s,'fail','The console guard found a favicon.ico 404 on first load. This is a shared failure across edge tests. E1 and E10 desktop also hit a sign-in timing issue in the original harness.','api.txt','acceptance-results.json')
}
for(const req of r.requirements){
 const journeys=r.scenarios.filter(s=>s.requirementIds.includes(req.id))
 const result=['fail','blocked','c2n-defect','pass'].find(k=>journeys.some(s=>s.result===k))
 const child=journeys.find(s=>s.result===result)
 put(req,result,'Linked scenarios '+journeys.filter(s=>s.result===result).map(s=>s.id).join(', ')+'. '+child.notes,...child.evidence.map(s=>s.slice(7)))
 if(result==='c2n-defect')req.c2nDefect=child.c2nDefect
}
for(const b of r.baseline)put(b,'pass','Inspected README, migrations, framework hooks, service setup and clean startup.','component-selection.md','dev.txt','api.txt','seedperf.txt')
const check=(id,...args)=>put(r.checks.find(c=>c.id===id),...args)
for(const [id,file] of Object.entries({'clean-checkout':'dev.txt','library-use':'component-selection.md','component-selection':'component-selection.md',screens:'screens.md','api-unauthenticated':'api.txt','api-forbidden':'api.txt','local-services':'api.txt'}))check(id,'pass','See clean review evidence.',file)
for(const [id,[note,file]] of Object.entries({
'component-coverage':['JSON viewer never renders its payload.','component-coverage.md'],
centerpieces:['Notes conflict recovery fails. The scheduler movement probe is incomplete.','centerpieces.md'],
'experience-moments':['Conflicting save misdiagnosed as outage.','experience-moments.md'],
'ui-patterns':['Filter churn loses the query and the dashboard chart areas are blank in the capture.','views.jsonl'],
'ux-heuristics':['Missing conflict recovery and empty admin export.','ux-heuristics.md'],
'visual-design':['Request stages lack color coding and the administrator payload is missing.','visual-design.md'],
'mobile-375':['Phone query churn fails and the export is empty.','mobile-probes.txt'],
accessibility:['Insufficient contrast in the home hero eyebrow. Also observed internal ordered list and file picker accessible-name mismatches.','views.jsonl'],
'lived-in-data':['The seeded scheduler has no bookings despite 400 booked requests.','lived-in-data.md'],
'edge-cases':['Lost filtered query, missing conflict explanation and favicon 404.','acceptance-results.json'],
performance:['P8 and P9 exceed frame budgets. Five interaction samples are diagnostic only. The next run uses the required full counts.','score.txt']
}))check(id,'fail',note,file)
defect(r.checks.find(c=>c.id==='keyboard'),'c2-table',table)
check('system-pages','blocked','Missing and forbidden pages reached. Draft restoration and full unavailable queue state are not yet independently verified.','system-pages.md')
check('data-variance','blocked','Mobile queue text is truncated. Keyboard opening is blocked and full cross-trait recovery is unverified.','views.jsonl')
r.verdict='rejected'
r.failedCriteria=['S5 empty export','E2 stale search after sort','E11 conflict notice','Shared favicon 404','Missing seeded bookings','Contrast and stage colors','P8 and P9 frame budgets']
r.summary='Rejected. The clean copy starts with PostgreSQL and MailDev. The admin export lacks data, a rapid sort can lose the current search and conflicting notes saves show a generic outage. A missing favicon trips the shared console guard. The seeded schedule lacks bookings. Animation and scrolling miss frame budgets. The table Enter issue is a c2-table defect. Internal editor and upload label findings are separate from the app contrast issue. Some blind journeys remain incomplete. See the corrected probes alongside the original run.'
fs.writeFileSync('../review.json',JSON.stringify(r,null,2)+'\n')
