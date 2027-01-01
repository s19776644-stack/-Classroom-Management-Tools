const fs=require("fs"),vm=require("vm"),assert=require("assert"),crypto=require("crypto");
let approve=true,failStore=false,store=new Map(),nodes=new Map(),events={},timers=new Map(),nextTimer=1;
function elem(s){if(!nodes.has(s))nodes.set(s,{innerHTML:"",textContent:"",value:s==="#drawCount"?"2":"",open:false,classes:new Set(),classList:{add(...v){v.forEach(x=>nodes.get(s).classes.add(x))},remove(...v){v.forEach(x=>nodes.get(s).classes.delete(x))},toggle(v,on){if(on)nodes.get(s).classes.add(v);else nodes.get(s).classes.delete(v)}},showModal(){this.open=true},close(){this.open=false},querySelector(sel){return elem(s+" "+sel)},querySelectorAll(){return []},focus(){},setSelectionRange(){}});return nodes.get(s)}
function timeout(fn,ms){let n=nextTimer++;timers.set(n,{fn,ms});return n}
let ctx=vm.createContext({console,crypto,Date,Math,Intl,JSON,URL,Uint8Array,DataView,Blob,TextDecoder,DecompressionStream,window:{CLASS_CONFIG:{url:"",publishableKey:"",classroomPreview:true,parentPreview:true},scrollTo(){},addEventListener(){},matchMedia(){return {matches:false}}},document:{body:elem("body"),documentElement:elem("html"),querySelector:elem,getElementById: id=>elem("#"+id),querySelectorAll(){return []},addEventListener(k,f){(events[k]??=[]).push(f)}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(failStore&&k==="class401IndependentPreview_v1")throw Error("storage failure");store.set(k,v)}},setTimeout:timeout,clearTimeout:id=>timers.delete(id),setInterval:timeout,clearInterval:id=>timers.delete(id),confirm:()=>approve});
for(const f of ["seat-registry.js","common.js","teacher.js","excel-import.js","teacher-v2.js","teacher-v3.js","teacher-v4.js","teacher-v5.js","parent-preview.js"])vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);const html=()=>elem("#main").innerHTML;

(async()=>{
 run('go("home")');assert(html().includes('午餐服務小幫手'));assert(html().includes('抬水果'));assert(html().includes('擦餐車'));assert(html().includes('選擇座號'));assert(!html().includes('輪替設定'));assert.equal(run('lunchGroup().seats.length'),0);
 const boxes=Array.from(run('activeSeatNumbers(state)'),n=>({value:String(n),checked:false,disabled:false}));elem('#lunchManualForm').querySelectorAll=()=>boxes;
 await run('handle("skyLunch")');assert(elem('#modalContent').innerHTML.includes('午餐服務小幫手'));assert(elem('#modalContent').innerHTML.includes('儲存 7 位抬餐同學'));assert(elem('#modalContent').innerHTML.includes('name="lunchSeat" value="21"'));assert(!elem('#modalContent').innerHTML.includes('name="lunchSeat" value="15"'));assert(!elem('#modalContent').innerHTML.includes('下一組'));assert(!elem('#modalContent').innerHTML.includes('輪替'));
 const form=elem('#lunchManualForm');assert.equal(elem('#lunchSaveSelection').disabled,true);boxes.slice(0,7).forEach(b=>b.checked=true);form.onchange();assert.equal(elem('#lunchSaveSelection').disabled,false);assert(boxes.slice(7).every(b=>b.disabled));boxes[0].checked=false;form.onchange();assert.equal(elem('#lunchSaveSelection').disabled,true);assert(boxes.every(b=>!b.disabled));elem('#lunchClearSelection').onclick();assert(boxes.every(b=>!b.checked));assert.equal(elem('#lunchSelectedCount').textContent,'已選 0 / 7 人');
 assert.equal(await run('setLunchSeats([1,2,3,4,5,6])'),false);assert.equal(await run('setLunchSeats([1,2,3,4,5,6,7,8])'),false);assert.equal(await run('setLunchSeats([1,2,3,4,5,6,15])'),false);assert.equal(await run('setLunchSeats([1,1,2,3,4,5,6])'),false);
 const selected=[1,3,5,7,21,23,26];boxes.forEach(b=>b.checked=selected.includes(Number(b.value)));form.onchange();await form.onsubmit({preventDefault(){}});assert.equal(run('lunchGroup().seats.join()'),selected.join());assert(html().includes('已選 7 / 7 人'));assert(!elem('#modal').open);
 failStore=true;assert.equal(await run('setLunchSeats([2,4,6,8,22,24,25])'),false);assert.equal(run('lunchGroup().seats.join()'),selected.join());failStore=false;
 run('delete state.board.lunch.manualSeats;state.board.lunch.override=[1,2,3,4,5,6,7];initBoard()');assert.equal(run('lunchGroup().seats.join()'),'1,2,3,4,5,6,7');run('delete state.board.lunch.manualSeats;state.board.lunch.override=[1,2,3,4,5,6,7,8];initBoard()');assert.equal(run('lunchGroup().seats.length'),0);
 // Each role can be saved separately; fruit and cart can share seats but neither overlaps meal.
 assert.equal(await run('setLunchSeats([1,2,3,4,5,21,22])'),true);
 boxes.forEach(b=>b.checked=false);await run('handle("skyLunch:fruit")');
 assert(elem('#modalContent').innerHTML.includes('儲存 2 位抬水果同學'));
 assert(boxes.filter(b=>[1,2,3,4,5,21,22].includes(+b.value)).every(b=>b.disabled));
 boxes.find(b=>+b.value===6).checked=true;boxes.find(b=>+b.value===7).checked=true;form.onchange();assert(!elem('#lunchSaveSelection').disabled);await form.onsubmit({preventDefault(){}});
 assert.equal(run('lunchGroup("fruit").seats.join()'),'6,7');
 assert.equal(await run('setLunchSeats([6],"cart")'),true);assert.equal(run('lunchGroup("cart").seats.join()'),'6');
 assert.equal(await run('setLunchSeats([1],"cart")'),false);
 assert.equal(await run('setLunchSeats([6,8,9,10,11,12,13])'),false);
 assert.equal(await run('setLunchSeats([6],"fruit")'),false);
 assert.equal(await run('setLunchSeats([6,6],"fruit")'),false);
 assert.equal(await run('setLunchSeats([6,15],"fruit")'),false);
 assert.equal(await run('setLunchSeats([8,9],"cart")'),false);
 assert.equal(await run('setLunchSeats([6],"unknown")'),false);
 run('state=JSON.parse(localStorage.getItem(DEMO_KEY));render()');
 assert.equal(run('lunchGroup().seats.join()'),'1,2,3,4,5,21,22');assert.equal(run('lunchGroup("fruit").seats.join()'),'6,7');assert.equal(run('lunchGroup("cart").seats.join()'),'6');
 assert(html().includes('role-fruit'));assert(html().includes('role-cart'));assert(html().includes('已選 2 / 2 人'));assert(html().includes('已選 1 / 1 人'));
 boxes.forEach(b=>b.checked=false);await run('handle("skyLunch:cart")');assert(elem('#modalContent').innerHTML.includes('儲存 1 位擦餐車同學'));assert(!boxes.find(b=>+b.value===6).disabled);assert(boxes.find(b=>+b.value===1).disabled);
 await run('updateRoster("401",[1,2,21,22])');run('render()');assert.equal(run('lunchGroup().seats.join()'),'1,2,21,22');assert.equal(run('lunchGroup("fruit").seats.length'),0);assert.equal(run('lunchGroup("cart").seats.length'),0);assert.equal(await run('setLunchSeats([1,2,21,22])'),false);
 run('go("homework")');assert(html().includes('編輯／刪除作業'));await run('handle("manageHomework")');assert(elem('#modalContent').innerHTML.includes('editHomework:d1'));assert(elem('#modalContent').innerHTML.includes('deleteHomework:d1'));await run('handle("editHomework:d1")');assert(elem('#modalContent').innerHTML.includes('國語習作 L12'));
 run('state.students[1].homework.d1={submission:"未繳交",correction:"待訂正"};state.students[15].homework.d1={submission:"未繳交"};state.students[1].homework.d2={submission:"補交"};publishPreview()');let preserved=run('JSON.stringify(state.students[1].homework.d1)'),other=run('JSON.stringify(state.students[1].homework.d2)');
 assert.equal(await run('updateHomeworkAssignment("d1","新版作業","2026-12-30")'),true);assert.equal(run('state.assignments.find(a=>a.id==="d1").title'),'新版作業');assert.equal(run('JSON.stringify(state.students[1].homework.d1)'),preserved);assert(run('personalEntries(state.students[1]).some(x=>x.a.id==="d1"&&x.a.title==="新版作業")'));
 approve=false;assert.equal(await run('deleteHomeworkAssignment("d1")'),false);assert(run('state.assignments.some(a=>a.id==="d1")'));approve=true;
 failStore=true;assert.equal(await run('deleteHomeworkAssignment("d1")'),false);assert(run('state.assignments.some(a=>a.id==="d1")'));failStore=false;
 run('screenMode=true');assert.equal(await run('deleteHomeworkAssignment("d1")'),false);run('screenMode=false;chosenHomework=["d1","d2"];selectedAssignment="d1"');
 assert.equal(await run('deleteHomeworkAssignment("d1")'),true);assert(!run('state.assignments.some(a=>a.id==="d1")'));assert(run('Object.values(state.students).every(t=>!Object.hasOwn(t.homework,"d1"))'));assert.equal(run('JSON.stringify(state.students[1].homework.d2)'),other);assert.equal(run('chosenHomework.join()'),'d2');assert.equal(run('selectedAssignment'),'');assert(!run('personalEntries(state.students[1]).some(x=>x.a.id==="d1")'));assert(run('readPreview().assignments.some(a=>a.id==="d1")'));run('publishPreview()');assert(!run('readPreview().assignments.some(a=>a.id==="d1")'));
 console.log('PASS three manual lunch roles, exact counts, allowed fruit/cart overlap, disallowed meal overlap, UI limits, reload, migration, active-seat filter, rollback; homework edit with stable record IDs, selective deletion, cancel/rollback, parent refresh.');
})().catch(e=>{console.error(e);process.exit(1)});
