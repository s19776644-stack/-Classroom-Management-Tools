"use strict";
/* Original sky-themed classroom homepage, timetable, lunch service and exam clock. */
const v4Handle=handle, v4Render=render;
let weekDay=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Taipei",weekday:"short"}).format(new Date());
const defaultLessonTimes=["08:30–09:10","09:25–10:05","10:20–11:00","11:15–11:55","13:20–14:00","14:15–14:55","15:15–15:55"];
const workDays=["Mon","Tue","Wed","Thu","Fri"],dayNames={"Mon":"星期一","Tue":"星期二","Wed":"星期三","Thu":"星期四","Fri":"星期五","Sat":"星期六","Sun":"星期日"};
let displayedDay=workDays.includes(weekDay)?weekDay:"Mon";
const LUNCH_ROLES={
 meal:{label:"抬餐",key:"manualSeats",count:7},
 fruit:{label:"抬水果",key:"fruitSeats",count:2},
 cart:{label:"擦餐車",key:"cartSeats",count:1}
};
let examDisplayMode="single",selectedExamDate="",homeServiceMode="plus";
const MAX_EXAM_DAYS=12,MAX_EXAMS_PER_DAY=8;
let examTime={title:"考試計時",duration:40*60,remaining:40*60,end:0,running:false};
// Legacy entries use their array index; new entries keep their actual period even across blank lessons.
function lessonIndex(item,i){return Number.isInteger(item?.period)&&item.period>=1&&item.period<=8?item.period-1:i}
function lessonSlots(items){const slots=Array(8).fill(null);(items||[]).slice(0,8).forEach((v,i)=>{slots[lessonIndex(v,i)]=v});return slots}
function standardizeLessonTimes(items){return (items||[]).map((v,i)=>{const slot=lessonIndex(v,i);return {...v,period:slot+1,time:defaultLessonTimes[slot]??v.time}})}
function initBoard(){
 if(!state.board||typeof state.board!=="object")state.board={};
 let b=state.board;
 if(!b.schedule){const examples=["國語","數學","閱讀","社會","綜合","美勞"];b.schedule=Object.fromEntries(workDays.map(d=>[d,examples.map((subject,i)=>({subject,time:defaultLessonTimes[i],period:i+1}))]));b.scheduleExample=Object.fromEntries(workDays.map(d=>[d,true]));}
 // Only update untouched examples automatically; keep any custom saved schedule.
 if(b.scheduleDefaultsVersion!==1){for(const d of workDays)if(b.scheduleExample?.[d])b.schedule[d]=standardizeLessonTimes(b.schedule[d]);b.scheduleDefaultsVersion=1;}
 if(!Array.isArray(b.announcements))b.announcements=[{id:"sampleNotice",title:"範例｜今日小提醒",note:"完成聯絡簿後，記得整理自己的桌面。"}];
 if(!b.lunch||typeof b.lunch!=="object")b.lunch={size:7,start:0,skip:[],round:1,history:[],signature:"",manualSeats:[]};
 // Migrate only an explicitly selected seven-person list. Never infer or truncate a group.
 // Legacy rotation fields remain in backups for compatibility, but no longer control the display.
 if(!Array.isArray(b.lunch.manualSeats)){
   const previous=lunchActiveSeats(Array.isArray(b.lunch.override)&&b.lunch.override.length?b.lunch.override:b.lunch.mode==="custom"?b.lunch.customGroups?.[b.lunch.customIndex||0]:[]);
   b.lunch.manualSeats=previous.length===LUNCH_ROLES.meal.count?previous:[];
 }
 // Existing explicit meal choices take priority; fruit and cart may share a seat.
 for(const [role,cfg] of Object.entries(LUNCH_ROLES)){
   const chosen=lunchActiveSeats(b.lunch[cfg.key]).filter(n=>role==="meal"||!b.lunch.manualSeats.includes(n));
   b.lunch[cfg.key]=chosen.length<=cfg.count?chosen:[];
 }
 b.lunch.signature=activeSeatNumbers(state).join(",");
 if(!b.service)b.service={};if(!b.gentleReminder)b.gentleReminder={};
 if(!b.examPlan||!Array.isArray(b.examPlan.days))b.examPlan={days:[],clock:"digital"};
 if(!["digital","analog"].includes(b.examPlan.clock))b.examPlan.clock="digital";
 return b;
}
function dateTaipei(){return new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",month:"long",day:"numeric",weekday:"long"}).format(new Date())}
function clockTaipei(){return new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Taipei",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(new Date())}
function updateClock(){let x=$("#skyClock");if(x)x.textContent=clockTaipei();let y=$("#skyDate");if(y)y.textContent=dateTaipei()}
const skyAction=(title,action,mark,cls="")=>'<button type="button" data-action="'+esc(action)+'" class="sky-quick '+cls+'"><span class="sky-symbol" aria-hidden="true">'+esc(mark)+'</span><strong>'+esc(title)+'</strong><span class="sky-arrow">›</span></button>';
function homeV5(){
 const b=initBoard(),r=roster(),tod=b.schedule[displayedDay]||[],pending=state.tasks.filter(t=>taskStatus(t).left.length>0),notices=b.announcements,activeReminders=state.reminderCategories.flatMap(c=>c.items.filter(x=>!x.done).map(x=>({category:c.name,x})));
 const tasks=state.tasks.slice(0,3).map(t=>{let s=taskStatus(t),p=s.required.length?Math.round(s.done/s.required.length*100):100;return '<div class="sky-task"><div><strong>'+esc(t.title)+'</strong><b>'+s.done+' / '+s.required.length+'</b></div><div class="sky-track"><i style="width:'+p+'%"></i></div></div>'}).join("");
 return '<section class="sky-dashboard">'+
 '<header class="sky-hero"><div class="sky-orbit" aria-hidden="true"><span class="cloud cloud-a"></span><span class="cloud cloud-b"></span><span class="star star-a">✦</span><span class="star star-b">✧</span></div><div class="sky-welcome"><span class="sky-kicker">☁ 班級首頁</span><h2>'+esc(state.name)+'</h2><p id="skyDate">'+esc(dateTaipei())+'</p></div><div class="sky-clock"><span id="skyClock">'+clockTaipei()+'</span><small>現在時間</small></div><div class="sky-counters"><div><b>'+r.length+'</b><span>有效座號</span></div><div><b>'+pending.length+'</b><span>進行中任務</span></div></div></header>'+
 '<div class="sky-board-grid"><section class="sky-card schedule-card"><div class="sky-card-head"><h3>今日課表'+(b.scheduleExample?.[displayedDay]?'<small class="sky-sample">範例</small>':"")+'</h3><button class="sky-icon-btn private-only" data-action="skyScheduleEdit" aria-label="編輯課表">編輯</button></div><div class="sky-week">'+workDays.map((d,i)=>'<button data-action="skyDay:'+d+'" class="'+(displayedDay===d?"active":"")+'" aria-pressed="'+(displayedDay===d)+'">'+["一","二","三","四","五"][i]+'</button>').join("")+'</div><div class="sky-schedule">'+(tod.length?tod.slice(0,8).map((v,i)=>'<div class="sky-lesson"><span class="sky-period">'+(lessonIndex(v,i)+1)+'</span><strong>'+esc(v.subject)+'</strong><time>'+esc(v.time)+'</time></div>').join(""):'<div class="sky-empty">還沒有安排'+dayNames[displayedDay]+'課表。<button class="btn secondary private-only" data-action="skyScheduleEdit">新增課程</button></div>')+'</div></section>'+
 '<section class="sky-card sky-notices"><div class="sky-card-head"><h3>今日公告</h3><button class="sky-icon-btn private-only" data-action="skyAnnouncement">＋ 新增</button></div><div class="sky-ann-list">'+(notices.length?notices.slice(0,3).map((n)=>'<div class="sky-ann"><span aria-hidden="true">✦</span><div><strong>'+esc(n.title)+'</strong>'+(n.note?'<p>'+esc(n.note)+'</p>':"")+'</div><button class="sky-icon-btn private-only" data-action="skyAnnouncementEdit:'+esc(n.id)+'" aria-label="編輯公告">···</button></div>').join(""):'<div class="sky-empty">現在沒有公告</div>')+'</div>'+(notices.length>3?'<button class="btn secondary private-only" data-action="skyAllAnnouncements">查看全部 '+notices.length+' 則公告</button>':"")+'<div class="sky-card-head sky-rem-head"><h3>小提醒</h3><button class="sky-icon-btn" data-action="go:reminders">查看全部</button></div><div class="sky-rem-list">'+(activeReminders.length?activeReminders.slice(0,2).map(({category,x})=>'<div><strong>'+esc(x.title)+'</strong><span>'+esc(category)+' · '+(reminderTargets(x).filter(n=>!x.doneSeats.includes(n)).length||"待處理")+'</span></div>').join(""):'<span class="sky-empty small">沒有待處理的提醒</span>')+'</div></section>'+
 '<section class="sky-card sky-task-card"><div class="sky-card-head"><h3>班級任務</h3><button class="sky-icon-btn" data-action="go:tasks">打開任務看板</button></div><div class="sky-task-list">'+(tasks||'<div class="sky-empty">目前沒有任務</div>')+'</div><div class="sky-lunch-preview"><div class="sky-card-head"><h3>午餐服務小幫手</h3><button class="sky-icon-btn" data-action="skyLunch">選擇座號</button></div><div class="sky-lunch-roles">'+lunchRoleRows()+'</div></div></section></div>'+
 homeServiceBoard()+'<div class="sky-quick-grid">'+skyAction("401好夥伴","go:monsters","✿")+skyAction("學生抽籤","go:draw","✦")+skyAction("提醒小幫手","skyGentle","☁")+skyAction("考試計時","go:examClock","◷")+'</div></section>';
}
function readScheduleFields(form){const f=new FormData(form),list=[];for(let i=0;i<8;i++){const subject=String(f.get("subject"+i)||"").trim(),time=String(f.get("time"+i)||"").trim();if(subject)list.push({subject,time,period:i+1})}return list}
async function applyWeekLessonTimes(editDay,editedItems){
 if(screenMode||saving)return false;
 if(!confirm("將星期一到星期五第 1～7 節的時間套用為班級預設時間？已儲存的科目不變；目前編輯的科目也會一併儲存，第 8 節保留原時間。"))return false;
 const b=initBoard();if(await saveMutation(()=>{if(workDays.includes(editDay)&&Array.isArray(editedItems)){b.schedule[editDay]=editedItems;if(b.scheduleExample&&typeof b.scheduleExample==="object")delete b.scheduleExample[editDay]}for(const d of workDays)b.schedule[d]=standardizeLessonTimes(b.schedule[d])})){closeModal();render();toast("已將全週第 1～7 節套用預設時間");return true}return false;
}
function scheduleModal(){
 let day=displayedDay,items=lessonSlots(initBoard().schedule[day]);
 modal("編輯 "+dayNames[day]+" 課表",'<form id="skyScheduleForm" class="form-stack"><p class="muted">第 1～7 節已預設班級時間；第 8 節可自訂。沒有填寫科目的節次不顯示。</p><button type="button" id="skyApplyWeekTimes" class="btn secondary">一鍵套用全週預設時間</button><div class="sky-schedule-form">'+Array.from({length:8},(_,i)=>'<div class="form-row"><span class="sky-period">'+(i+1)+'</span>'+field("科目",'<input name="subject'+i+'" maxlength="30" value="'+esc(items[i]?.subject||"")+'" placeholder="科目名稱">')+field("時間",'<input name="time'+i+'" maxlength="24" value="'+esc(items[i]?.time||defaultLessonTimes[i]||"")+'" placeholder="'+esc(defaultLessonTimes[i]||"自訂時間")+'">')+'</div>').join("")+'</div><button class="btn">儲存課表</button></form>');
 const form=$("#skyScheduleForm");$("#skyApplyWeekTimes").onclick=()=>applyWeekLessonTimes(day,readScheduleFields(form));
 form.onsubmit=async e=>{e.preventDefault();let list=readScheduleFields(e.currentTarget);if(await saveMutation(()=>{const b=initBoard();b.schedule[day]=list;if(b.scheduleExample&&typeof b.scheduleExample==="object")delete b.scheduleExample[day]})){closeModal();render();toast("已儲存課表")}};
}
function announcementModal(n){
 modal(n?"編輯公告":"新增公告",'<form id="skyAnnouncementForm" class="form-stack">'+field("公告標題",'<input name="title" maxlength="50" required value="'+esc(n?.title||"")+'">')+field("公告內容（選填）",'<textarea name="note" maxlength="160" rows="3">'+esc(n?.note||"")+'</textarea>')+'<button class="btn">儲存公告</button>'+(n?btn("刪除公告","skyAnnouncementDelete:"+n.id,"danger"):"")+'</form>');
 $("#skyAnnouncementForm").querySelectorAll("[data-action]").forEach(b=>b.type="button");$("#skyAnnouncementForm").onsubmit=async e=>{e.preventDefault();let f=new FormData(e.currentTarget),title=String(f.get("title")).trim(),note=String(f.get("note")).trim();if(!title)return;if(await saveMutation(()=>{if(n)Object.assign(n,{title,note});else initBoard().announcements.unshift({id:id(),title,note})})){closeModal();render();toast("公告已儲存")}};
}
// The three lunch duties are manually assigned; fruit and cart may overlap.
function lunchActiveSeats(list){const active=new Set(activeSeatNumbers(state));return SeatRegistry.normalize(list).filter(n=>active.has(n))}
function lunchGroup(role="meal"){
 const cfg=LUNCH_ROLES[role],seats=lunchActiveSeats(initBoard().lunch[cfg.key]);
 return {seats,label:"已選 "+seats.length+" / "+cfg.count+" 人"};
}
function lunchRoleRows(){
 return Object.entries(LUNCH_ROLES).map(([role,cfg])=>{
   const group=lunchGroup(role);
   return '<div class="sky-lunch-role role-'+role+'"><button type="button" class="sky-lunch-role-label" data-action="skyLunch:'+role+'" aria-label="選擇'+cfg.label+'座號"><strong>'+cfg.label+'</strong><small>'+group.seats.length+' / '+cfg.count+' 人</small></button><div class="sky-lunch-seats" aria-label="'+group.label+'">'+(group.seats.length?group.seats.map(n=>'<span>'+n+'</span>').join(""):'<small class="sky-lunch-unset">尚未設定</small>')+'</div></div>';
 }).join("");
}
function lunchBlockedSeats(role){
 const l=initBoard().lunch;
 return new Set(role==="meal"?[...l.fruitSeats,...l.cartSeats]:l.manualSeats);
}
async function setLunchSeats(seats,role="meal"){
 if(!Object.hasOwn(LUNCH_ROLES,role))return false;
 const cfg=LUNCH_ROLES[role],normalized=lunchActiveSeats(seats),blocked=lunchBlockedSeats(role);
 if(!Array.isArray(seats)||seats.length!==cfg.count||normalized.length!==cfg.count){toast("請選擇正好 "+cfg.count+" 個有效座號");return false}
 if(normalized.some(n=>blocked.has(n))){toast("抬餐座號不能與抬水果、擦餐車重複");return false}
 if(await saveMutation(()=>initBoard().lunch[cfg.key]=normalized)){closeModal();render();toast("已儲存 "+cfg.count+" 位"+cfg.label+"同學");return true}return false;
}
function lunchModal(role="meal"){
 if(!Object.hasOwn(LUNCH_ROLES,role))role="meal";
 const cfg=LUNCH_ROLES[role],current=new Set(lunchGroup(role).seats),r=activeSeatNumbers(state),blocked=lunchBlockedSeats(role);
 const available=r.filter(n=>!blocked.has(n)).length;
 const tabs=Object.entries(LUNCH_ROLES).map(([key,c])=>'<button type="button" id="lunchTab-'+key+'" class="lunch-role-tab '+(key===role?"active":"")+'" aria-pressed="'+(key===role)+'"><strong>'+c.label+'</strong><span>'+lunchGroup(key).seats.length+' / '+c.count+' 人</span></button>').join("");
 modal("午餐服務小幫手",'<form id="lunchManualForm" class="form-stack"><div class="lunch-role-tabs">'+tabs+'</div><p class="muted lunch-help">直接點選座號，再按儲存。抬水果與擦餐車可重複；抬餐不得與其他兩項重複。</p>'+(available<cfg.count?'<p class="muted">目前可選的有效座號不足 '+cfg.count+' 人，請先調整座號或其他服務名單。</p>':"")+'<div class="toolbar"><strong id="lunchSelectedCount" aria-live="polite">已選 '+current.size+' / '+cfg.count+' 人</strong><button type="button" class="btn secondary" id="lunchClearSelection">清除勾選</button></div><div class="roster-grid lunch-roster">'+r.map(n=>'<label class="roster-choice"><input type="checkbox" name="lunchSeat" value="'+n+'" aria-label="'+n+' 號'+(blocked.has(n)?"（已安排其他服務）":"")+'" '+(current.has(n)?"checked":"")+' '+(blocked.has(n)?"disabled":"")+'><span>'+n+'</span></label>').join("")+'</div><div class="actions"><button class="btn" id="lunchSaveSelection" '+(current.size===cfg.count?"":"disabled")+'>儲存 '+cfg.count+' 位'+cfg.label+'同學</button><button type="button" class="btn secondary" id="lunchCancelSelection">取消</button></div></form>');
 const f=$("#lunchManualForm"),boxes=[...f.querySelectorAll('input[name="lunchSeat"]')],selected=()=>boxes.filter(b=>b.checked).map(b=>Number(b.value));
 const refresh=()=>{const count=selected().length;$("#lunchSelectedCount").textContent="已選 "+count+" / "+cfg.count+" 人";boxes.forEach(b=>b.disabled=blocked.has(Number(b.value))||(!b.checked&&count>=cfg.count));$("#lunchSaveSelection").disabled=count!==cfg.count||selected().some(n=>blocked.has(n))};
 f.onchange=refresh;$("#lunchClearSelection").onclick=()=>{boxes.forEach(b=>b.checked=false);refresh()};$("#lunchCancelSelection").onclick=closeModal;refresh();
 for(const key of Object.keys(LUNCH_ROLES))$("#lunchTab-"+key).onclick=()=>{
   if(key===role)return;
   const draft=selected(),dirty=draft.length!==current.size||draft.some(n=>!current.has(n));
   if(!dirty||confirm("本項座號尚未儲存，確定要切換服務項目？"))lunchModal(key);
 };
 f.onsubmit=async e=>{e.preventDefault();const submit=$("#lunchSaveSelection");submit.disabled=true;if(!await setLunchSeats(selected(),role))refresh()};
}
// Home controls use the same service count map as the full dialog.
function homeServiceBoard(){
 const r=activeSeatNumbers(state),map=initBoard().service,total=r.reduce((sum,n)=>sum+Number(map[n]||0),0),cols=Math.max(1,Math.ceil(r.length/Math.ceil(Math.max(1,r.length)/20)));
 const cells=r.map(n=>{const count=Number(map[n]||0);return '<button type="button" class="sky-home-service-seat '+(count>0?"has-service":"")+'" data-action="skyHomeService:'+n+'" aria-label="'+n+' 號，愛班服務 '+count+' 次，'+(homeServiceMode==="minus"?"扣回一次":"增加一次")+'"><strong>'+n+'</strong><small>'+count+' 次</small></button>'}).join("");
 return '<section class="sky-card sky-home-service" data-many="'+(r.length>40)+'"><div class="sky-card-head"><div class="sky-service-title"><h3>愛班服務</h3><span>全班共 '+total+' 次</span></div><div class="sky-home-service-tools"><button type="button" class="sky-icon-btn '+(homeServiceMode==="plus"?"active":"")+'" data-action="skyHomeServiceMode:plus" aria-pressed="'+(homeServiceMode==="plus")+'">＋ 登記</button><button type="button" class="sky-icon-btn '+(homeServiceMode==="minus"?"active":"")+'" data-action="skyHomeServiceMode:minus" aria-pressed="'+(homeServiceMode==="minus")+'">− 扣回</button><button class="sky-icon-btn" data-action="skyService">完整紀錄</button></div></div><div class="sky-home-service-grid" style="--service-cols:'+cols+'">'+cells+'</div></section>';
}
async function updateHomeService(seat){
 if(!activeSeatNumbers(state).includes(seat))return false;
 const map=initBoard().service,count=Math.max(0,Number(map[seat]||0)),next=Math.max(0,count+(homeServiceMode==="minus"?-1:1));
 if(next===count){toast(seat+" 號目前沒有可扣回的次數");return false}
 if(await saveMutation(()=>map[seat]=next)){render();return true}return false;
}
function serviceModal(kind){
 let b=initBoard(),map=b[kind],title=kind==="service"?"愛班服務":"提醒小幫手";
 modal(title,'<p class="muted">點選座號即可增加一次紀錄；扣回可修正誤按。請勿公開私密行為紀錄。</p><div class="sky-service-grid">'+activeSeatNumbers(state).map(n=>'<div class="sky-service-seat"><button data-action="skyCounter:'+kind+':'+n+'" class="sky-service-main"><b>'+n+'</b><small>'+Number(map[n]||0)+' 次</small></button><button data-action="skyCounterMinus:'+kind+':'+n+'" aria-label="扣回 '+n+' 號一次" class="sky-service-minus">−</button></div>').join("")+'</div><div class="actions">'+btn("清除本項計數","skyCounterClear:"+kind,"secondary")+'</div>');
}
function remainingSeconds(){return Math.max(0,examTime.running?Math.ceil((examTime.end-Date.now())/1000):examTime.remaining)}
function formatTimer(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
// Regular examinations are scheduled by date and Taipei wall-clock time.
function examToday(now=Date.now()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(now));
 return ["year","month","day"].map(k=>parts.find(p=>p.type===k).value).join("-");
}
function isExamDate(date){
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const t=Date.parse(date+"T00:00:00+08:00");return Number.isFinite(t)&&examToday(t)===date;
}
function isExamTime(t){return typeof t==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)}
function examTimestamp(date,time){return Date.parse(date+"T"+time+":00+08:00")}
function normalizeExams(items){
 if(!Array.isArray(items)||!items.length||items.length>MAX_EXAMS_PER_DAY)return null;
 if(items.some(x=>!x||typeof x.subject!=="string"||!x.subject.trim()||x.subject.trim().length>30||!isExamTime(x.start)||!isExamTime(x.end)||x.start>=x.end))return null;
 const sorted=items.map(x=>({subject:x.subject.trim(),start:x.start,end:x.end})).sort((a,b)=>a.start.localeCompare(b.start));
 return sorted.some((x,i)=>i>0&&x.start<sorted[i-1].end)?null:sorted;
}
function examDays(){return initBoard().examPlan.days.slice().sort((a,b)=>a.date.localeCompare(b.date))}
function regularExamDay(now=Date.now()){
 const days=examDays(),today=examToday(now);
 return days.find(d=>d.date===selectedExamDate)||days.find(d=>d.date>=today)||days.at(-1)||null;
}
function examProgress(day,now=Date.now()){
 if(!day)return {status:"尚未設定考試",subject:"—",next:"—",remaining:null,states:[]};
 const rows=day.exams.map(e=>({...e,from:examTimestamp(day.date,e.start),to:examTimestamp(day.date,e.end)}));
 const states=rows.map(e=>now<e.from?"waiting":now>=e.to?"done":"current");
 const at=states.indexOf("current"),next=states.indexOf("waiting");
 const upcoming=next>=0?rows[next]:null,active=at>=0?rows[at]:null;
 if(active)return {status:"考試中・剩餘時間",subject:active.subject,next:upcoming?upcoming.subject+" "+upcoming.start:"今日最後一科",remaining:Math.max(0,Math.ceil((active.to-now)/1000)),states};
 if(upcoming){
   const sameDay=day.date===examToday(now),hasDone=states.includes("done");
   return {status:sameDay?(hasDone?"休息時間・距下一科":"距考試開始"):"尚未開始",subject:upcoming.subject,next:upcoming.start+" 開始",remaining:sameDay?Math.max(0,Math.ceil((upcoming.from-now)/1000)):null,states};
 }
 return {status:"今日考試結束",subject:"辛苦了！",next:"—",remaining:0,states};
}
function regularCountdown(s){if(s===null)return "—";return s>=3600?String(Math.floor(s/3600)).padStart(2,"0")+":"+formatTimer(s%3600):formatTimer(s)}
function examModeTabs(){return '<div class="exam-mode-tabs" aria-label="考試模式"><button class="btn '+(examDisplayMode==="single"?"":"secondary")+'" data-action="skyExamMode:single" aria-pressed="'+(examDisplayMode==="single")+'">單項計時</button><button class="btn '+(examDisplayMode==="regular"?"":"secondary")+'" data-action="skyExamMode:regular" aria-pressed="'+(examDisplayMode==="regular")+'">定期考試</button></div>'}
function examClockFace(clock){
 const time=clockTaipei(),[h,m,s]=time.split(":").map(Number),angles=[(h%12)*30+m*.5+s/120,m*6+s*.1,s*6];
 if(clock==="digital")return '<div class="exam-real-digital" id="regularExamClock">'+time+'</div>';
 return '<div class="exam-analog" role="img" id="regularAnalogFace" aria-label="現在時間 '+time+'">'+Array.from({length:12},(_,i)=>'<span class="exam-clock-mark" style="--mark:'+i+'">'+(i===0?12:i)+'</span>').join("")+angles.map((x,i)=>'<i class="exam-hand exam-hand-'+i+'" id="regularHand'+i+'" style="--angle:'+x+'deg"></i>').join("")+'<i class="exam-hub"></i></div><div class="exam-analog-digital" id="regularExamClock">'+time+'</div>';
}
const EXAM_ROW_TEXT={waiting:"待考",current:"考試中",done:"已結束"};
function regularExamBoard(){
 const plan=initBoard().examPlan,days=examDays(),day=regularExamDay(),progress=examProgress(day);
 return '<section class="regular-exam-board"><div class="regular-exam-toolbar">'+examModeTabs()+'<div class="actions"><button class="btn secondary private-only" data-action="skyExamNewDay">＋ 新增考試日</button>'+(day?'<button class="btn secondary private-only" data-action="skyExamEditDay">編輯當日考程</button>':"")+'</div></div><div class="regular-exam-grid"><section class="regular-exam-schedule"><header><h2>定期考試順序</h2>'+(day?'<select id="regularExamDate" aria-label="選擇考試日期">'+days.map(d=>'<option value="'+esc(d.date)+'" '+(d.date===day.date?"selected":"")+'>'+esc(d.date.replaceAll("-","/"))+'</option>').join("")+'</select>':"")+'</header><div class="regular-exam-list">'+(day?day.exams.map((e,i)=>'<article id="regularExamRow'+i+'" class="regular-exam-row '+progress.states[i]+'"><span class="exam-order">'+(i+1)+'</span><div class="regular-exam-subject"><strong>'+esc(e.subject)+'</strong><time>'+e.start+'–'+e.end+'</time></div><span id="regularExamTag'+i+'" class="regular-exam-tag">'+EXAM_ROW_TEXT[progress.states[i]]+'</span></article>').join(""):'<div class="sky-empty">尚未設定考程。<button class="btn secondary private-only" data-action="skyExamNewDay">新增考試日</button></div>')+'</div></section><section class="regular-exam-time"><div class="regular-clock-head"><h2>現在時間</h2><div class="exam-clock-switch"><button class="sky-icon-btn '+(plan.clock==="digital"?"active":"")+'" data-action="skyExamClockType:digital" aria-pressed="'+(plan.clock==="digital")+'">電子鐘</button><button class="sky-icon-btn '+(plan.clock==="analog"?"active":"")+'" data-action="skyExamClockType:analog" aria-pressed="'+(plan.clock==="analog")+'">指針鐘</button></div></div><div class="regular-clock-face">'+examClockFace(plan.clock)+'</div><div class="regular-exam-progress"><p id="regularExamStatus">'+progress.status+'</p><h3 id="regularExamSubject">'+esc(progress.subject)+'</h3><strong id="regularExamCountdown">'+regularCountdown(progress.remaining)+'</strong><div class="regular-exam-next">下個時段：<span id="regularExamNext">'+esc(progress.next)+'</span></div></div></section></div></section>';
}
function examClockBoard(){
 if(examDisplayMode==="regular")return regularExamBoard();
 return '<section class="exam-clock-board">'+examModeTabs()+'<div class="exam-clock-card"><div class="sky-card-head"><h2>'+esc(examTime.title)+'</h2><button class="btn secondary private-only" data-action="skyExamSetup">設定考試</button></div><div class="exam-dial"><span id="examRemaining">'+formatTimer(remainingSeconds())+'</span><p id="examStatus">'+(examTime.running?"計時中":remainingSeconds()===0?"時間到":"準備開始")+'</p></div><div class="actions exam-actions">'+btn(examTime.running?"暫停":"開始／繼續","skyExamToggle","")+btn("重新計時","skyExamReset","secondary")+'</div></div></section>';
}
async function saveRegularExamDay(date,items,editingDate=""){
 if(screenMode||saving)return false;
 const exams=normalizeExams(items),plan=initBoard().examPlan;
 if(!isExamDate(date)||!exams){toast("請填寫有效日期、科目及開始／結束時間；各科時間不能重疊。");return false}
 if(plan.days.some(d=>d.date===date&&date!==editingDate)){toast("這個日期已設定，請先選取該日並編輯。");return false}
 if(!editingDate&&plan.days.length>=MAX_EXAM_DAYS){toast("最多可設定 "+MAX_EXAM_DAYS+" 個考試日。");return false}
 if(editingDate&&!plan.days.some(d=>d.date===editingDate))return false;
 if(await saveMutation(()=>{plan.days=plan.days.filter(d=>d.date!==editingDate).concat({date,exams}).sort((a,b)=>a.date.localeCompare(b.date))})){
   selectedExamDate=date;examDisplayMode="regular";closeModal();render();toast("考試順序已儲存");return true
 }return false;
}
async function deleteRegularExamDay(date){
 if(screenMode||saving||!examDays().some(d=>d.date===date)||!confirm("確定刪除 "+date+" 的考程？"))return false;
 if(await saveMutation(()=>initBoard().examPlan.days=examDays().filter(d=>d.date!==date))){selectedExamDate="";closeModal();render();toast("當日考程已刪除");return true}return false;
}
function regularExamDayModal(editing=false){
 const day=editing?regularExamDay():null,existing=day?.exams||[],date=day?.date||examToday();
 modal(day?"編輯當日考程":"新增考試日",'<form id="regularExamForm" class="form-stack">'+field("考試日期",'<input type="date" name="examDate" required value="'+esc(date)+'">')+'<p class="muted">可填寫最多 8 科，依開始時間自動排列。空白科目不列入考程，時間可自行修改。</p><div class="regular-exam-editor">'+Array.from({length:MAX_EXAMS_PER_DAY},(_,i)=>{const e=existing[i],defaults=(defaultLessonTimes[i]||"16:00–16:40").split("–");return '<div class="regular-exam-editor-row"><span class="sky-period">'+(i+1)+'</span>'+field("科目",'<input name="examSubject'+i+'" maxlength="30" value="'+esc(e?.subject||"")+'" placeholder="例：國語">')+field("開始",'<input type="time" name="examStart'+i+'" value="'+esc(e?.start||defaults[0])+'">')+field("結束",'<input type="time" name="examEnd'+i+'" value="'+esc(e?.end||defaults[1])+'">')+'</div>'}).join("")+'</div><div class="actions"><button class="btn" id="regularExamSave">儲存考程</button>'+(day?'<button type="button" class="btn danger" id="regularExamDelete">刪除當日考程</button>':"")+'</div></form>');
 const f=$("#regularExamForm");if(day)$("#regularExamDelete").onclick=()=>deleteRegularExamDay(day.date);
 f.onsubmit=async e=>{e.preventDefault();const data=new FormData(f),items=[];for(let i=0;i<MAX_EXAMS_PER_DAY;i++){const subject=String(data.get("examSubject"+i)||"").trim();if(subject)items.push({subject,start:String(data.get("examStart"+i)||""),end:String(data.get("examEnd"+i)||"")})}
 const submit=$("#regularExamSave");submit.disabled=true;if(!await saveRegularExamDay(String(data.get("examDate")||""),items,day?.date||""))submit.disabled=false;};
}
function updateRegularExam(){
 const now=Date.now(),day=regularExamDay(now),p=examProgress(day,now);
 const set=(id,value)=>{const e=$(id);if(e)e.textContent=value};
 set("#regularExamStatus",p.status);set("#regularExamSubject",p.subject);set("#regularExamCountdown",regularCountdown(p.remaining));set("#regularExamNext",p.next);
 p.states.forEach((state,i)=>{const row=$("#regularExamRow"+i);if(row)for(const cls of Object.keys(EXAM_ROW_TEXT))row.classList.toggle(cls,state===cls);set("#regularExamTag"+i,EXAM_ROW_TEXT[state])});
 const time=clockTaipei(),[h,m,s]=time.split(":").map(Number),angles=[(h%12)*30+m*.5+s/120,m*6+s*.1,s*6];
 set("#regularExamClock",time);const face=$("#regularAnalogFace");if(face?.setAttribute)face.setAttribute("aria-label","現在時間 "+time);
 angles.forEach((a,i)=>{const el=$("#regularHand"+i);if(el?.style)el.style.setProperty("--angle",a+"deg")});
}
function updateExamClock(){
 const sec=remainingSeconds();
 if(examTime.running&&sec===0){examTime.running=false;examTime.remaining=0;if(view==="examClock"&&examDisplayMode==="single"){render();return}}
 if(view==="examClock"&&examDisplayMode==="regular"){updateRegularExam();return}
 const x=$("#examRemaining"),status=$("#examStatus");
 if(x)x.textContent=formatTimer(sec);if(status)status.textContent=examTime.running?"計時中":sec===0?"時間到":"準備開始";
}
views.examClock="考試計時";
renderers.home=homeV5;renderers.examClock=examClockBoard;
render=function(){initBoard();v4Render();document.body.classList.toggle("exam-clock-page",view==="examClock");document.body.classList.toggle("exam-regular-page",view==="examClock"&&examDisplayMode==="regular");updateClock();if(view==="examClock"){const dateSelect=$("#regularExamDate");if(dateSelect)dateSelect.onchange=()=>{selectedExamDate=dateSelect.value;render()};updateExamClock()}};
handle=async function(action){
 let [a,n,k]=action.split(":");let b=initBoard();
 switch(a){
 case "skyDay":if(workDays.includes(n)){displayedDay=n;render()}return;
 case "skyScheduleEdit":if(!screenMode)scheduleModal();return;
 case "skyAnnouncement":if(!screenMode)announcementModal();return;
 case "skyAnnouncementEdit":if(!screenMode){let r=b.announcements.find(x=>x.id===n);if(r)announcementModal(r)}return;
 case "skyAnnouncementDelete":if(!screenMode&&confirm("確定刪除這則公告？")&&await saveMutation(()=>b.announcements=b.announcements.filter(x=>x.id!==n))){closeModal();render()}return;
 case "skyAllAnnouncements":modal("全部公告",b.announcements.map(x=>'<div class="check-item"><div><strong>'+esc(x.title)+'</strong><p>'+esc(x.note)+'</p></div>'+btn("編輯","skyAnnouncementEdit:"+x.id)+'</div>').join(""));return;
 case "skyLunch":lunchModal(n);return;
 case "skyHomeServiceMode":if(["plus","minus"].includes(n)){homeServiceMode=n;render()}return;
 case "skyHomeService":return updateHomeService(Number(n));
 case "skyService":serviceModal("service");return;
 case "skyGentle":serviceModal("gentleReminder");return;
 case "skyCounter":case "skyCounterMinus":if(["service","gentleReminder"].includes(n)&&activeSeatNumbers(state).includes(Number(k))&&await saveMutation(()=>b[n][k]=Math.max(0,Number(b[n][k]||0)+(a==="skyCounter"?1:-1)))){if(view==="home"&&n==="service")render();serviceModal(n)}return;
 case "skyCounterClear":if(["service","gentleReminder"].includes(n)&&confirm("清除這項計數？")&&await saveMutation(()=>b[n]={})){if(view==="home"&&n==="service")render();serviceModal(n)}return;
 case "skyExamMode":if(["single","regular"].includes(n)){examDisplayMode=n;if(n==="regular"){selectedExamDate="";selectedExamDate=regularExamDay()?.date||""}render()}return;
 case "skyExamNewDay":if(!screenMode)regularExamDayModal(false);return;
 case "skyExamEditDay":if(!screenMode&&regularExamDay())regularExamDayModal(true);return;
 case "skyExamClockType":if(["digital","analog"].includes(n)&&await saveMutation(()=>b.examPlan.clock=n))render();return;
 case "skyExamSetup":if(screenMode)return;formModal("設定考試計時",field("考試名稱",'<input name="title" required maxlength="50" value="'+esc(examTime.title)+'">')+field("分鐘數",'<input name="minutes" type="number" min="1" max="240" required value="'+Math.ceil(examTime.duration/60)+'">'),async f=>{let m=Number(f.get("minutes"));if(!Number.isInteger(m)||m<1||m>240)return false;examTime={title:String(f.get("title")).trim()||"考試計時",duration:m*60,remaining:m*60,end:0,running:false};render();return true});return;
 case "skyExamToggle":if(examTime.running){examTime.remaining=remainingSeconds();examTime.running=false}else if(examTime.remaining>0){examTime.end=Date.now()+examTime.remaining*1000;examTime.running=true}render();return;
 case "skyExamReset":examTime.remaining=examTime.duration;examTime.running=false;render();return;
 default:return v4Handle(action)
 }
};
setInterval(()=>{if(view==="home")updateClock();if(view==="examClock"||examTime.running)updateExamClock()},350);render();
