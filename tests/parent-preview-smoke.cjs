const fs=require("fs"),vm=require("vm"),assert=require("assert"),crypto=require("crypto");
let store=new Map(),nodes=new Map(),events={},timers=new Map(),nextTimer=1;
function elem(s){if(!nodes.has(s))nodes.set(s,{innerHTML:"",textContent:"",value:s==="#drawCount"?"2":"",open:false,classes:new Set(),classList:{add(...v){v.forEach(x=>nodes.get(s).classes.add(x))},remove(...v){v.forEach(x=>nodes.get(s).classes.delete(x))},toggle(v,on){if(on)nodes.get(s).classes.add(v);else nodes.get(s).classes.delete(v)}},showModal(){this.open=true},close(){this.open=false},querySelector(sel){return elem(s+" "+sel)},querySelectorAll(){return []},focus(){},setSelectionRange(){}});return nodes.get(s)}
function timeout(fn,ms){let n=nextTimer++;timers.set(n,{fn,ms});return n}
let ctx=vm.createContext({console,crypto,Date,Math,Intl,JSON,URL,Uint8Array,DataView,Blob,TextDecoder,DecompressionStream,window:{CLASS_CONFIG:{url:"",publishableKey:"",classroomPreview:true,parentPreview:true},scrollTo(){},addEventListener(){},matchMedia(){return {matches:false}}},document:{body:elem("body"),documentElement:elem("html"),querySelector:elem,getElementById: id=>elem("#"+id),querySelectorAll(){return []},addEventListener(k,f){(events[k]??=[]).push(f)}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},setTimeout:timeout,clearTimeout:id=>timers.delete(id),setInterval:timeout,clearInterval:id=>timers.delete(id),confirm:()=>true});
for(const f of ["seat-registry.js","common.js","teacher.js","excel-import.js","teacher-v2.js","teacher-v3.js","teacher-v4.js","teacher-v5.js","parent-preview.js"])vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);const html=()=>elem("#main").innerHTML;

(async()=>{
 assert.equal(run("configured"),false);
 run('go("home")');assert(html().includes("sky-dashboard"));
 await run('handle("parentPreviewOpen")');assert(html().includes("家長個人專區"));assert(html().includes("家長端示範"));assert(html().includes("1 號學生"));assert(html().includes("班級成績組距與平均"));assert(!html().includes("2 號學生"));assert(elem("body").classes.has("parent-preview-mode"));
 assert.equal(run('readPreview().classStats[0].n'),20);
 await run('handle("parentPreviewClose")');assert(html().includes("sky-dashboard"));assert(!elem("body").classes.has("parent-preview-mode"));
 run('state.students[2].name="SECRET_OTHER_CHILD";state.students[2].notes=[{date:day(),tag:"測試",text:"OTHER_CHILD_PRIVATE"}];state.students[1].notes=[{date:day(),tag:"測試",text:"1號測試留言"}];state.students[1].homework.d1={submission:"未繳交",correction:"待訂正"};state.students[1].rewards.push({id:"test",date:stamp(),delta:10,reason:"示範獎勵"})');
 assert(!run('readPreview().notes.some(n=>n.text==="1號測試留言")'));
 await run('handle("parentPreviewPublish")');assert(elem("#modalContent").innerHTML.includes("確認更新"));await run('handle("parentPreviewConfirm")');assert.equal(run('readPreview().seat'),1);assert(run('readPreview().notes.some(n=>n.text==="1號測試留言")'));
 let p=JSON.parse(store.get("class401IndependentParentPreview_v1"));assert.deepEqual(Object.keys(p),["one"]);assert(!JSON.stringify(p).includes("SECRET_OTHER_CHILD"));assert(!JSON.stringify(p).includes("OTHER_CHILD_PRIVATE"));
 assert(p.one.classStats.every(g=>!g.entries));assert(p.one.classStats.every(g=>g.n>=10));
 await run('handle("parentPreviewOpen")');assert(html().includes("1號測試留言"));assert(html().includes("未繳交"));assert(!html().includes("OTHER_CHILD_PRIVATE"));assert(!html().includes("SECRET_OTHER_CHILD"));
 await run('handle("parentPreviewClose")');run('state.students[1].notes.push({date:day(),tag:"草稿",text:"NOT_PUBLISHED"})');
 await run('applyLeave(1,[attDate],"事假")');assert.equal(run('readPreview().attendance[attDate]'),"事假");assert(!run('readPreview().notes.some(n=>n.text==="NOT_PUBLISHED")'));
 let old=store.get("class401IndependentParentPreview_v1");await run('applyLeave(2,[attDate],"病假")');assert.equal(store.get("class401IndependentParentPreview_v1"),old);
 await run('updateRoster("401",[14,21,32])');run('render()');assert.equal(run('readPreview()'),null);await run('handle("parentPreviewOpen")');assert(html().includes("1 號不在有效座號清單"));assert(!html().includes("1號測試留言"));
 await run('handle("parentPreviewClose")');run('screenMode=true;render()');await run('handle("parentPreviewOpen")');assert.equal(run("view"),"home");assert(fs.readFileSync("parent.html","utf8").includes("index.html#parent-preview"));
 console.log("PASS parent demo: one fictional seat, parent page, anonymized statistics, explicit publication, attendance only auto-update, other-seat isolation in rendered demo, inactive-seat guard, no backend, whiteboard guard.");
})().catch(e=>{console.error(e);process.exit(1)})
