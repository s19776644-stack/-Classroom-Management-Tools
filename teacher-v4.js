"use strict";
const v3Handle=handle, v3Render=render;
let sharedSeatSignature="";
function ensureV4(){
 if(!state)return;
 if(!Array.isArray(state.activeSeats)){
   let existing=SeatRegistry.normalize(Object.keys(state.students||{}));
   state.activeSeats=mode==="demo"?existing.filter(n=>n<15||n>20):existing;
   if(!state.activeSeats.length)state.activeSeats=existing;
 }else state.activeSeats=SeatRegistry.normalize(state.activeSeats).filter(n=>state.students[n]);
 if(!state.activeSeats.length)state.activeSeats=SeatRegistry.normalize(Object.keys(state.students||{}));
 state.count=state.activeSeats.length;
 if(!state.activeSeats.includes(selectedSeat))selectedSeat=state.activeSeats[0];
 if(!state.activeSeats.includes(personalSeat))personalSeat=state.activeSeats[0];
 lastDraw=lastDraw.filter(n=>state.activeSeats.includes(n));
 for(const t of state.tasks||[]){if(!Array.isArray(t.freeSeats))t.freeSeats=[];if(!Array.isArray(t.doneSeats))t.doneSeats=t.done?state.activeSeats.slice():[];t.done=taskStatus(t).left.length===0}
 for(const c of state.reminderCategories||[])for(const x of c.items){x.seats=SeatRegistry.normalize(x.seats);if(!Array.isArray(x.doneSeats))x.doneSeats=x.done?x.seats.slice():[];let target=reminderTargets(x);if(x.seats.length)x.done=target.length>0&&target.every(n=>x.doneSeats.includes(n))}
 const sig=state.activeSeats.join(",");
 if(sig!==sharedSeatSignature){sharedSeatSignature=sig;SeatRegistry.write(state.activeSeats)}
}
function taskStatus(t){let required=activeSeatNumbers(state).filter(n=>!(t.freeSeats||[]).includes(n)),left=required.filter(n=>!(t.doneSeats||[]).includes(n));return {required,left,done:required.length-left.length}}
function reminderTargets(x){return activeSeatNumbers(state).filter(n=>(x.seats||[]).includes(n))}
function rosterModal(){
 const occupied=activeSeatNumbers(state),allowed=mode==="cloud"?SeatRegistry.normalize(Object.keys(state.students)):Array.from({length:60},(_,i)=>i+1);
 modal("班級名稱與有效座號",'<form id="rosterForm" class="form-stack roster-form">'+field("班級名稱",'<input required maxlength="40" name="name" value="'+esc(state.name)+'">')+'<div class="roster-summary" id="rosterSummary"></div><div class="actions"><button type="button" id="seatAll" class="btn secondary">全選可用座號</button><button type="button" id="seatDefault" class="btn secondary">1–14、21–26</button><button type="button" id="seatClear" class="btn secondary">清除勾選</button></div><div class="roster-grid">'+Array.from({length:60},(_,i)=>{let n=i+1;return '<label class="roster-choice"><input type="checkbox" name="seat" value="'+n+'" '+(occupied.includes(n)?"checked ":"")+(!allowed.includes(n)?"disabled ":"")+'><span>'+n+'</span></label>'}).join("")+'</div><p class="muted">勾選的座號會套用至全班功能；取消勾選只會停用座號，不會刪除舊紀錄。'+(mode==="cloud"?"正式模式僅能選取已建立的座號；新增學生需由管理員登記。":"")+'</p><button class="btn">儲存班級設定</button></form>');
 let f=$("#rosterForm"),boxes=[...f.querySelectorAll('input[name="seat"]')],selected=()=>boxes.filter(b=>b.checked&&!b.disabled).map(b=>Number(b.value));
 const refresh=()=>{$("#rosterSummary").textContent="目前選取 "+selected().length+" 人";};
 f.onchange=refresh;$("#seatAll").onclick=()=>{boxes.forEach(b=>b.checked=!b.disabled);refresh()};$("#seatDefault").onclick=()=>{boxes.forEach(b=>b.checked=!b.disabled&&SeatRegistry.defaults().includes(Number(b.value)));refresh()};$("#seatClear").onclick=()=>{boxes.forEach(b=>b.checked=false);refresh()};refresh();
 f.onsubmit=async e=>{e.preventDefault();let seats=selected(),name=String(f.elements.name.value).trim();if(!seats.length||!name)return toast("請至少選擇一個有效座號並填班級名稱");if(await updateRoster(name,seats)){closeModal();render();toast("已更新班級座號：共 "+seats.length+" 人")}};
}
async function updateRoster(name,seats){
 seats=SeatRegistry.normalize(seats);if(!seats.length||(mode==="cloud"&&seats.some(n=>!state.students[n])))return false;
 return saveMutation(()=>{state.name=name;for(const n of seats)if(!state.students[n])state.students[n]=student(n);state.activeSeats=seats;state.count=seats.length});
}
function tasksV4(){
 let r=roster(),pages=Math.max(1,Math.ceil(state.tasks.length/4));taskPage=Math.min(Math.max(0,taskPage),pages-1);let ts=state.tasks.slice(taskPage*4,taskPage*4+4);
 const tools='<span class="private-only">'+btn("＋ 新增任務","newTaskV2","")+'</span>'+(pages>1?btn("上一頁","taskPrev")+'<span>'+(taskPage+1)+' / '+pages+'</span>'+btn("下一頁","taskNext"):"");
 if(!ts.length)return board("班級任務","新增任務後，可由學生點選自己的座號。",tools,empty("今天還沒有任務"));
 return board("班級任務","完成後點自己的座號，就會亮起 ✦",tools,'<div class="task-board task-v4" data-count="'+ts.length+'" style="--task-cols:'+(ts.length===1?1:2)+';--task-rows:'+(ts.length<=2?1:2)+'">'+ts.map((t,i)=>{
  let x=taskStatus(t),pct=x.required.length?Math.round(x.done/x.required.length*100):100;
  return '<article class="task-panel task-color-'+i+'"><header><div><h3>'+esc(t.title)+'</h3><small>'+esc([t.note,t.owner,t.due].filter(Boolean).join(" · "))+'</small></div><div class="actions private-only">'+btn("全完成","taskAll:"+t.id,"small light")+btn("重設","taskReset:"+t.id,"small secondary")+btn("編輯","taskEdit:"+t.id,"small secondary")+'</div></header><div class="task-progress"><b>'+x.done+' / '+x.required.length+' 完成</b><span>'+(!x.left.length?"✦ 任務達成！":"還有 "+x.left.length+" 人")+'</span></div><div class="task-progress-line"><i style="width:'+pct+'%"></i><span class="task-runner" style="left:clamp(0px,calc('+pct+'% - 16px),calc(100% - 32px))">'+(pct===100?"★":"✦")+'</span></div>'+grid(r.map(s=>t.freeSeats.includes(s.seat)?'<button class="seat-button exempt-seat" disabled><span>'+s.seat+'</span><span class="seat-sub">免</span></button>':seatTile(s,"taskSeat:"+t.id+":"+s.seat,t.doneSeats.includes(s.seat)?"done":"",t.doneSeats.includes(s.seat)?"✓":"")),"task")+'<div class="task-left">'+(!x.left.length?"大家都完成啦！":'待完成：'+x.left.join("、"))+'</div></article>';
 }).join("")+'</div>');
}
function taskFormV4(t){
 modal(t?"編輯班級任務":"新增班級任務",'<form class="form-stack" id="taskFormV4">'+field("任務名稱",'<input name="title" required maxlength="100" value="'+esc(t?.title||"")+'">')+'<div class="actions task-presets">'+["國語習作","數學習作","國語考卷","數學考卷","聯絡簿","閱讀紀錄","自然習作","社會習作"].map(v=>'<button type="button" class="btn small secondary" data-title="'+v+'">'+v+'</button>').join("")+'</div>'+field("任務說明（選填）",'<input name="note" maxlength="140" value="'+esc(t?.note||"")+'">')+field("負責學生／小組（選填）",'<input name="owner" maxlength="60" value="'+esc(t?.owner||"")+'">')+field("期限",'<input name="due" type="date" value="'+esc(t?.due||day())+'">')+field("免完成座號（逗號或範圍，如 2,21-23）",'<input name="free" value="'+esc((t?.freeSeats||[]).join(","))+'">')+'<button class="btn">儲存任務</button>'+(t?'<button type="button" class="btn danger" data-action="removeTaskV2:'+t.id+'">刪除任務</button>':"")+'</form>');
 $("#taskFormV4").querySelectorAll("[data-title]").forEach(b=>b.onclick=()=>{$("#taskFormV4").elements.title.value=b.dataset.title});
 $("#taskFormV4").onsubmit=async e=>{e.preventDefault();let f=new FormData(e.currentTarget),free=SeatRegistry.parse(f.get("free")),title=String(f.get("title")).trim();if(!title||free===null||free.some(n=>!activeSeatNumbers(state).includes(n)))return toast("請確認任務名稱及有效座號");let v={title,note:String(f.get("note")).trim(),owner:String(f.get("owner")).trim(),due:String(f.get("due")),freeSeats:free};if(await saveMutation(()=>{if(t)Object.assign(t,v);else{state.tasks.push({id:id(),...v,doneSeats:[],done:false});taskPage=Math.floor((state.tasks.length-1)/4)}})){closeModal();render();toast("任務已儲存")}};
}
function remindersV4(){
 return '<section class="reminder-v4"><div class="toolbar"><div><h2>提醒事項</h2><p class="muted">完成後點亮自己的座號，再點一次可取消。</p></div><span class="private-only">'+btn("＋ 新增類別","addCategory","")+'</span></div><div class="category-list">'+state.reminderCategories.map(c=>'<article class="reminder-card"><div class="reminder-category"><h3>✦ '+esc(c.name)+'</h3><div class="actions private-only">'+btn("＋ 新增項目","reminderAdd:"+c.id,"light")+btn("編輯類別","categoryEdit:"+c.id,"secondary")+'</div></div>'+ (c.items.length?c.items.map(x=>{
  let target=reminderTargets(x),done=target.filter(n=>x.doneSeats.includes(n)).length;
  return '<div class="reminder-row '+(x.done?"finished":"")+'"><div class="reminder-title"><strong>'+esc(x.title)+'</strong><div class="reminder-meta">'+(x.seats.length?done+" / "+target.length+" 完成":(x.done?"已完成":"待處理"))+(x.due?" · "+esc(x.due):"")+'</div><div class="private-only reminder-private">'+esc(x.note||"")+'</div></div><div class="reminder-seats">'+(target.length?target.map(n=>'<button type="button" class="reminder-seat '+(x.doneSeats.includes(n)?"done":"")+'" aria-pressed="'+x.doneSeats.includes(n)+'" data-action="reminderSeat:'+esc(c.id)+':'+esc(x.id)+':'+n+'">'+n+(x.doneSeats.includes(n)?" ✓":"")+'</button>').join(""):x.seats.length?'<span class="muted">無有效座號</span>':btn(x.done?"✓ 已完成":"標記完成","reminderDone:"+c.id+":"+x.id,x.done?"light":"secondary"))+'</div><span class="private-only">'+btn("編輯","reminderEdit:"+c.id+":"+x.id,"secondary")+'</span></div>';
 }).join(""):empty("目前沒有提醒事項"))+'</article>').join("")+'</div></section>';
}
Object.assign(renderers,{tasks:tasksV4,reminders:remindersV4});
render=function(){ensureV4();v3Render();document.body.classList.toggle("home-projector",view==="home");document.body.classList.toggle("reminder-page",view==="reminders")};
handle=async function(action){let [a,n,k,j]=action.split(":"),t=state.tasks.find(t=>t.id===n),c=state.reminderCategories?.find(c=>c.id===n),x=c?.items.find(x=>x.id===k);
 switch(a){
 case "settings":if(!screenMode)rosterModal();return;
 case "newTaskV2":taskFormV4();return;
 case "taskEdit":if(t)taskFormV4(t);return;
 case "taskSeat":{let num=Number(k);if(!t||!taskStatus(t).required.includes(num))return;await change(()=>{t.doneSeats=t.doneSeats.includes(num)?t.doneSeats.filter(v=>v!==num):[...t.doneSeats,num];t.done=taskStatus(t).left.length===0});return;}
 case "taskAll":if(t&&confirm("將此任務所有需要完成的座號標記完成？"))await change(()=>{t.doneSeats=[...new Set([...t.doneSeats,...taskStatus(t).required])];t.done=true});return;
 case "taskReset":if(t&&confirm("清除目前有效座號的完成紀錄？"))await change(()=>{t.doneSeats=t.doneSeats.filter(n=>!activeSeatNumbers(state).includes(n));t.done=false});return;
 case "reminderSeat":{let num=Number(j);if(!x||!reminderTargets(x).includes(num))return;await change(()=>{x.doneSeats=x.doneSeats.includes(num)?x.doneSeats.filter(n=>n!==num):[...x.doneSeats,num];x.done=reminderTargets(x).every(n=>x.doneSeats.includes(n))});return;}
 case "reminderDone":if(x&&!x.seats.length)await change(()=>x.done=!x.done);return;
 default:return v3Handle(action);
 }
};

render();
if(typeof location!=="undefined"){if(location.hash==="#tasks")go("tasks");else if(location.hash==="#settings")rosterModal();else if(location.hash==="#reminders")go("reminders")}
