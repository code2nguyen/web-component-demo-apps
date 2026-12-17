import '@c2n/components/theme.css'
import '@c2n/components/button'
import '@c2n/components/tree-select'
import '@c2n/components/table'
import '@c2n/components/format-number'
import '@c2n/components/badge'
import '@c2n/components/truncate'
import {html} from 'lit'
const $ = s=>document.querySelector(s)
const select=$('c2-tree-select'), grid=$('c2-table')
select.items=Array.from({length:10},(_,i)=>({label:'Plant '+i,value:'p'+i,children:Array.from({length:20},(_,j)=>({label:'Press '+i+'-'+j,value:i+'-'+j}))}))
const rows=press=>Array.from({length:10},(_,i)=>({title:'Sleeve registration',press,state:'Open',month:'2026-01',defects:i+1,sheets:1999+i}))
grid.columns=[
 {field:'title',renderCell:({value})=>html`<c2-truncate>${value}</c2-truncate>`},
 {field:'state',renderCell:({value})=>html`<c2-badge tone="warning">${value}</c2-badge>`},
 {field:'press'},{field:'month'},{field:'defects'},
 {field:'sheets',renderCell:({value})=>html`<c2-format-number .value=${value}></c2-format-number>`}
]
grid.rows=rows('0-0')
let tick=0
function refresh(){$('#count').dataset.stamp=String(++tick)}
select.onchange=()=>{grid.rows=rows(select.value[0]);refresh()}
$('#refresh').onclick=refresh
$('#account').onclick=()=>$('#queue').hidden=true
$('#open').onclick=()=>$('#queue').hidden=false
