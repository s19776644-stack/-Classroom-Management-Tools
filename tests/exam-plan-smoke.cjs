const fs=require("fs"),vm=require("vm"),assert=require("assert"),crypto=require("crypto");
let approve=true,failStore=false,store=new Map(),nodes=new Map(),events={},timers=new Map(),nextTimer=1;
function elem(s){if(!nodes.has(s))nodes.set(s,{innerHTML:"",textContent:"",value:s==="#drawCount"?"2":"",open:false,classes:new Set(),classList:{add(...v){v.forEach(x=>nodes.get(s).classes.add(x))},remove(...v){v.forEach(x=>nodes.get(s).classes.delete(x))},toggle(v,on){if(on)nodes.get(s).classes.add(v);else nodes.get(s).classes.delete(v)}},showModal(){this.open=true},close(){this.open=false},querySelector(sel){return elem(s+" "+sel)},querySelectorAll(){return []},focus(){},setSelectionRange(){}});return nodes.get(s)}
function timeout(fn,ms){let n=nextTimer++;timers.set(n,{fn,ms});return n}
let ctx=vm.createContext({console,crypto,Date,Math,Intl,JSON,URL,Uint8Array,DataView,Blob,TextDecoder,DecompressionStream,window:{CLASS_CONFIG:{url:"",publishableKey:"",classroomPreview:true,parentPreview:true},scrollTo(){},addEventListener(){},matchMedia(){return {matches:false}}},document:{body:elem("body"),documentElement:elem("html"),querySelector:elem,getElementById: id=>elem("#"+id),querySelectorAll(){return []},addEventListener(k,f){(events[k]??=[]).push(f)}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(failStore&&k==="class401IndependentPreview_v1")throw Error("storage failure");store.set(k,v)}},setTimeout:timeout,clearTimeout:id=>timers.delete(id),setInterval:timeout,clearInterval:id=>timers.delete(id),confirm:()=>approve});
for(const f of ["seat-registry.js","common.js","teacher.js","excel-import.js","teacher-v2.js","teacher-v3.js","teacher-v4.js","teacher-v5.js","parent-preview.js"])vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);const html=()=>elem("#main").innerHTML;

(async()=>{
 run('go("examClock")');assert(html().includes('40:00'));assert(html().includes('定期考試'));
 await run('handle("skyExamMode:regular")');assert(html().includes('尚未設定考程'));assert(html().includes('電子鐘'));assert(html().includes('指針鐘'));
 await run('handle("skyExamNewDay")');assert(elem('#modalContent').innerHTML.includes('examSubject7'));assert(elem('#modalContent').innerHTML.includes('08:30'));assert(elem('#modalContent').innerHTML.includes('15:55'));
 assert(!run('isExamDate("2027-02-30")'));assert(!run('isExamTime("24:00")'));assert.equal(await run('saveRegularExamDay("2027-01-15",[])'),false);
 assert.equal(await run('saveRegularExamDay("2027-01-15",[{subject:"國語",start:"10:00",end:"09:00"}])'),false);
 assert.equal(await run('saveRegularExamDay("2027-01-15",[{subject:"國語",start:"08:30",end:"09:10"},{subject:"數學",start:"09:05",end:"10:00"}])'),false);
 assert.equal(await run('saveRegularExamDay("2027-01-15",[{subject:"數學",start:"09:25",end:"10:05"},{subject:"國語",start:"08:30",end:"09:10"}])'),true);
 assert.equal(run('regularExamDay().exams.map(e=>e.subject).join()'),'國語,數學');assert(html().includes('08:30–09:10'));assert(html().includes('09:25–10:05'));
 assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-15","08:00")).remaining'),1800);
 assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-15","08:30")).subject'),'國語');assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-15","08:30")).remaining'),2400);
 assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-15","09:10")).status'),'休息時間・距下一科');assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-15","09:10")).remaining'),900);
 assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-15","09:25")).subject'),'數學');assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-15","10:05")).status'),'今日考試結束');
 assert.equal(run('examProgress(regularExamDay(),examTimestamp("2027-01-14","08:30")).remaining'),null);
 assert.equal(await run('saveRegularExamDay("2027-01-15",[{subject:"重複日",start:"08:00",end:"09:00"}])'),false);
 assert.equal(await run('saveRegularExamDay("2027-01-16",[{subject:"社會",start:"08:30",end:"09:10"}])'),true);
 assert.equal(run('examDays().length'),2);assert.equal(run('regularExamDay().date'),'2027-01-16');
 run('selectedExamDate="2027-01-15";render()');await run('handle("skyExamEditDay")');assert(elem('#modalContent').innerHTML.includes('國語'));assert(elem('#modalContent').innerHTML.includes('09:25'));
 assert.equal(await run('saveRegularExamDay("2027-01-15",[{subject:"自然",start:"08:30",end:"09:10"}],"2027-01-15")'),true);assert.equal(run('regularExamDay().exams[0].subject'),'自然');
 await run('handle("skyExamClockType:analog")');assert(html().includes('regularAnalogFace'));assert(html().includes('regularHand2'));assert.equal(run('state.board.examPlan.clock'),'analog');
 run('state=JSON.parse(localStorage.getItem(DEMO_KEY));render()');assert.equal(run('examDays().length'),2);assert.equal(run('state.board.examPlan.clock'),'analog');assert.equal(run('regularExamDay().exams[0].subject'),'自然');
 await run('handle("skyExamClockType:digital")');assert(html().includes('exam-real-digital'));
 run('screenMode=true');assert.equal(await run('saveRegularExamDay("2027-01-17",[{subject:"測試",start:"08:30",end:"09:10"}])'),false);assert.equal(await run('deleteRegularExamDay("2027-01-15")'),false);run('screenMode=false');
 failStore=true;assert.equal(await run('saveRegularExamDay("2027-01-17",[{subject:"測試",start:"08:30",end:"09:10"}])'),false);assert.equal(run('examDays().length'),2);failStore=false;
 approve=false;assert.equal(await run('deleteRegularExamDay("2027-01-15")'),false);approve=true;assert.equal(await run('deleteRegularExamDay("2027-01-15")'),true);assert.equal(run('examDays().length'),1);
 await run('handle("skyExamMode:single")');assert(html().includes('40:00'));await run('handle("skyExamToggle")');assert(run('examTime.running'));await run('handle("skyExamReset")');assert.equal(run('remainingSeconds()'),2400);
 console.log('PASS regular exam: date and time validation, sorted schedule, overlapping rejection, Taipei boundaries, breaks and completion, multi-day edits and delete, real clock choice, persistence, rollback, projection safeguards, existing single timer.');
})().catch(e=>{console.error(e);process.exit(1)});
