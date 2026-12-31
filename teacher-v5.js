"use strict";
/* Original sky-themed classroom homepage, timetable, lunch rotation and exam clock. */
const v4Handle=handle, v4Render=render;
let weekDay=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Taipei",weekday:"short"}).format(new Date());
const defaultLessonTimes=["08:30–09:10","09:25–10:05","10:20–11:00","11:15–11:55","13:20–14:00","14:15–14:55","15:15–15:55"];
const workDays=["Mon","Tue","Wed","Thu","Fri"],dayNames={"Mon":"星期一","Tue":"星期二","Wed":"星期三","Thu":"星期四","Fri":"星期五","Sat":"星期六","Sun":"星期日"};
let displayedDay=workDays.includes(weekDay)?weekDay:"Mon",lunchPanel=false;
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
 if(!b.lunch)b.lunch={size:8,start:0,skip:[],round:1,history:[],signature:""};
 if(!b.service)b.service={};if(!b.gentleReminder)b.gentleReminder={};
 let sig=activeSeatNumbers(state).join(",");
 if(b.lunch.signature!==sig){b.lunch.start=0;b.lunch.round=1;b.lunch.history=[];b.lunch.skip=[];b.lunch.signature=sig}
 return b;
}
function dateTaipei(){return new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",month:"long",day:"numeric",weekday:"long"}).format(new Date())}
function clockTaipei(){return new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Taipei",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(new Date())}
function updateClock(){let x=$("#skyClock");if(x)x.textContent=clockTaipei();let y=$("#skyDate");if(y)y.textContent=dateTaipei()}
const skyAction=(title,action,mark,cls="")=>'<button type="button" data-action="'+esc(action)+'" class="sky-quick '+cls+'"><span class="sky-symbol" aria-hidden="true">'+esc(mark)+'</span><strong>'+esc(title)+'</strong><span class="sky-arrow">›</span></button>';
function homeV5(){
 const b=initBoard(),r=roster(),tod=b.schedule[displayedDay]||[],pending=state.tasks.filter(t=>taskStatus(t).left.length>0),lunch=SeatRegistry.pick(activeSeatNumbers(state),b.lunch.start,b.lunch.size,b.lunch.skip),notices=b.announcements,activeReminders=state.reminderCategories.flatMap(c=>c.items.filter(x=>!x.done).map(x=>({category:c.name,x})));
 const tasks=state.tasks.slice(0,3).map(t=>{let s=taskStatus(t),p=s.required.length?Math.round(s.done/s.required.length*100):100;return '<div class="sky-task"><div><strong>'+esc(t.title)+'</strong><b>'+s.done+' / '+s.required.length+'</b></div><div class="sky-track"><i style="width:'+p+'%"></i></div></div>'}).join("");
 return '<section class="sky-dashboard">'+
 '<header class="sky-hero"><div class="sky-orbit" aria-hidden="true"><span class="cloud cloud-a"></span><span class="cloud cloud-b"></span><span class="star star-a">✦</span><span class="star star-b">✧</span></div><div class="sky-welcome"><span class="sky-kicker">☁ 班級首頁</span><h2>'+esc(state.name)+'</h2><p id="skyDate">'+esc(dateTaipei())+'</p></div><div class="sky-clock"><span id="skyClock">'+clockTaipei()+'</span><small>現在時間</small></div><div class="sky-counters"><div><b>'+r.length+'</b><span>有效座號</span></div><div><b>'+pending.length+'</b><span>進行中任務</span></div></div></header>'+
 '<div class="sky-board-grid"><section class="sky-card schedule-card"><div class="sky-card-head"><h3>今日課表'+(b.scheduleExample?.[displayedDay]?'<small class="sky-sample">範例</small>':"")+'</h3><button class="sky-icon-btn private-only" data-action="skyScheduleEdit" aria-label="編輯課表">編輯</button></div><div class="sky-week">'+workDays.map((d,i)=>'<button data-action="skyDay:'+d+'" class="'+(displayedDay===d?"active":"")+'" aria-pressed="'+(displayedDay===d)+'">'+["一","二","三","四","五"][i]+'</button>').join("")+'</div><div class="sky-schedule">'+(tod.length?tod.slice(0,8).map((v,i)=>'<div class="sky-lesson"><span class="sky-period">'+(lessonIndex(v,i)+1)+'</span><strong>'+esc(v.subject)+'</strong><time>'+esc(v.time)+'</time></div>').join(""):'<div class="sky-empty">還沒有安排'+dayNames[displayedDay]+'課表。<button class="btn secondary private-only" data-action="skyScheduleEdit">新增課程</button></div>')+'</div></section>'+
 '<section class="sky-card sky-notices"><div class="sky-card-head"><h3>今日公告</h3><button class="sky-icon-btn private-only" data-action="skyAnnouncement">＋ 新增</button></div><div class="sky-ann-list">'+(notices.length?notices.slice(0,3).map((n)=>'<div class="sky-ann"><span aria-hidden="true">✦</span><div><strong>'+esc(n.title)+'</strong>'+(n.note?'<p>'+esc(n.note)+'</p>':"")+'</div><button class="sky-icon-btn private-only" data-action="skyAnnouncementEdit:'+esc(n.id)+'" aria-label="編輯公告">···</button></div>').join(""):'<div class="sky-empty">現在沒有公告</div>')+'</div>'+(notices.length>3?'<button class="btn secondary private-only" data-action="skyAllAnnouncements">查看全部 '+notices.length+' 則公告</button>':"")+'<div class="sky-card-head sky-rem-head"><h3>小提醒</h3><button class="sky-icon-btn" data-action="go:reminders">查看全部</button></div><div class="sky-rem-list">'+(activeReminders.length?activeReminders.slice(0,2).map(({category,x})=>'<div><strong>'+esc(x.title)+'</strong><span>'+esc(category)+' · '+(reminderTargets(x).filter(n=>!x.doneSeats.includes(n)).length||"待處理")+'</span></div>').join(""):'<span class="sky-empty small">沒有待處理的提醒</span>')+'</div></section>'+
 '<section class="sky-card sky-task-card"><div class="sky-card-head"><h3>班級任務</h3><button class="sky-icon-btn" data-action="go:tasks">打開任務看板</button></div><div class="sky-task-list">'+(tasks||'<div class="sky-empty">目前沒有任務</div>')+'</div><div class="sky-lunch-preview"><div class="sky-card-head"><h3>抬餐小組</h3><button class="sky-icon-btn" data-action="skyLunch">輪替設定</button></div><div class="sky-lunch-seats">'+(lunch.seats.length?lunch.seats.map(n=>'<span>'+n+'</span>').join(""):'<span>無可輪替座號</span>')+'</div><small>第 '+b.lunch.round+' 組</small></div></section></div>'+
 '<div class="sky-quick-grid">'+skyAction("401好夥伴","go:monsters","✿")+skyAction("學生抽籤","go:draw","✦")+skyAction("愛班服務","skyService","♥")+skyAction("提醒小幫手","skyGentle","☁")+skyAction("考試計時","go:examClock","◷")+'</div></section>';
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
function lunchGroup(){let b=initBoard().lunch;return SeatRegistry.pick(activeSeatNumbers(state),b.start,b.size,b.skip)}
function lunchModal(){
 let b=initBoard().lunch,cur=lunchGroup(),next=SeatRegistry.pick(activeSeatNumbers(state),cur.next,b.size);
 modal("抬餐小組 · 第 "+b.round+" 組",'<div class="sky-lunch-large">'+cur.seats.map(n=>'<span>'+n+'</span>').join("")+'</div><p class="muted">下一組：'+esc(next.seats.join("、"))+'</p><div class="actions">'+btn("上一組","skyLunchPrev") +btn("下一組","skyLunchNext","") +btn("從第一組開始","skyLunchReset")+'</div><form id="skyLunchForm" class="form-stack">'+field("每組人數",'<input type="number" name="size" min="1" max="60" required value="'+b.size+'">')+field("本組跳過座號（例：3,21-23）",'<input name="skip" value="'+esc(b.skip.join(","))+'">')+'<button class="btn secondary">套用設定</button></form>');
 $("#skyLunchForm").onsubmit=async e=>{e.preventDefault();let f=new FormData(e.currentTarget),size=Number(f.get("size")),skip=SeatRegistry.parse(f.get("skip"));if(!Number.isInteger(size)||size<1||size>60||!skip||skip.some(n=>!activeSeatNumbers(state).includes(n)))return toast("請輸入有效座號及人數");if(await saveMutation(()=>{b.size=size;b.skip=skip})){render();lunchModal()}};
}
function serviceModal(kind){
 let b=initBoard(),map=b[kind],title=kind==="service"?"愛班服務":"提醒小幫手";
 modal(title,'<p class="muted">點選座號即可增加一次紀錄；扣回可修正誤按。請勿公開私密行為紀錄。</p><div class="sky-service-grid">'+activeSeatNumbers(state).map(n=>'<div class="sky-service-seat"><button data-action="skyCounter:'+kind+':'+n+'" class="sky-service-main"><b>'+n+'</b><small>'+Number(map[n]||0)+' 次</small></button><button data-action="skyCounterMinus:'+kind+':'+n+'" aria-label="扣回 '+n+' 號一次" class="sky-service-minus">−</button></div>').join("")+'</div><div class="actions">'+btn("清除本項計數","skyCounterClear:"+kind,"secondary")+'</div>');
}
function remainingSeconds(){return Math.max(0,examTime.running?Math.ceil((examTime.end-Date.now())/1000):examTime.remaining)}
function formatTimer(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function examClockBoard(){
 return '<section class="exam-clock-board"><div class="exam-clock-card"><div class="sky-card-head"><h2>'+esc(examTime.title)+'</h2><button class="btn secondary private-only" data-action="skyExamSetup">設定考試</button></div><div class="exam-dial"><span id="examRemaining">'+formatTimer(remainingSeconds())+'</span><p id="examStatus">'+(examTime.running?"計時中":remainingSeconds()===0?"時間到":"準備開始")+'</p></div><div class="actions exam-actions">'+btn(examTime.running?"暫停":"開始／繼續","skyExamToggle","")+btn("重新計時","skyExamReset","secondary")+'</div></div></section>';
}
function updateExamClock(){
 let sec=remainingSeconds(),x=$("#examRemaining"),status=$("#examStatus");
 if(examTime.running&&sec===0){examTime.running=false;examTime.remaining=0;if(view==="examClock")render();return}
 if(x)x.textContent=formatTimer(sec);if(status)status.textContent=examTime.running?"計時中":sec===0?"時間到":"準備開始";
}
views.examClock="考試計時";
renderers.home=homeV5;renderers.examClock=examClockBoard;
render=function(){initBoard();v4Render();document.body.classList.toggle("exam-clock-page",view==="examClock");updateClock();if(view==="examClock")updateExamClock()};
handle=async function(action){
 let [a,n,k]=action.split(":");let b=initBoard();
 switch(a){
 case "skyDay":if(workDays.includes(n)){displayedDay=n;render()}return;
 case "skyScheduleEdit":if(!screenMode)scheduleModal();return;
 case "skyAnnouncement":if(!screenMode)announcementModal();return;
 case "skyAnnouncementEdit":if(!screenMode){let r=b.announcements.find(x=>x.id===n);if(r)announcementModal(r)}return;
 case "skyAnnouncementDelete":if(!screenMode&&confirm("確定刪除這則公告？")&&await saveMutation(()=>b.announcements=b.announcements.filter(x=>x.id!==n))){closeModal();render()}return;
 case "skyAllAnnouncements":modal("全部公告",b.announcements.map(x=>'<div class="check-item"><div><strong>'+esc(x.title)+'</strong><p>'+esc(x.note)+'</p></div>'+btn("編輯","skyAnnouncementEdit:"+x.id)+'</div>').join(""));return;
 case "skyLunch":lunchModal();return;
 case "skyLunchNext":{let r=lunchGroup();if(r.seats.length&&await saveMutation(()=>{b.lunch.history.push({start:b.lunch.start,size:b.lunch.size,skip:b.lunch.skip.slice(),round:b.lunch.round});b.lunch.start=r.next;b.lunch.skip=[];b.lunch.round++})){render();lunchModal()}return}
 case "skyLunchPrev":if(b.lunch.history.length&&await saveMutation(()=>Object.assign(b.lunch,b.lunch.history.pop()))){render();lunchModal()}return;
 case "skyLunchReset":if(confirm("確定重新開始輪替？")&&await saveMutation(()=>{b.lunch.start=0;b.lunch.round=1;b.lunch.skip=[];b.lunch.history=[]})){render();lunchModal()}return;
 case "skyService":serviceModal("service");return;
 case "skyGentle":serviceModal("gentleReminder");return;
 case "skyCounter":case "skyCounterMinus":if(["service","gentleReminder"].includes(n)&&activeSeatNumbers(state).includes(Number(k))&&await saveMutation(()=>b[n][k]=Math.max(0,Number(b[n][k]||0)+(a==="skyCounter"?1:-1))))serviceModal(n);return;
 case "skyCounterClear":if(["service","gentleReminder"].includes(n)&&confirm("清除這項計數？")&&await saveMutation(()=>b[n]={}))serviceModal(n);return;
 case "skyExamSetup":if(screenMode)return;formModal("設定考試計時",field("考試名稱",'<input name="title" required maxlength="50" value="'+esc(examTime.title)+'">')+field("分鐘數",'<input name="minutes" type="number" min="1" max="240" required value="'+Math.ceil(examTime.duration/60)+'">'),async f=>{let m=Number(f.get("minutes"));if(!Number.isInteger(m)||m<1||m>240)return false;examTime={title:String(f.get("title")).trim()||"考試計時",duration:m*60,remaining:m*60,end:0,running:false};render();return true});return;
 case "skyExamToggle":if(examTime.running){examTime.remaining=remainingSeconds();examTime.running=false}else if(examTime.remaining>0){examTime.end=Date.now()+examTime.remaining*1000;examTime.running=true}render();return;
 case "skyExamReset":examTime.remaining=examTime.duration;examTime.running=false;render();return;
 default:return v4Handle(action)
 }
};
setInterval(()=>{if(view==="home")updateClock();if(view==="examClock"||examTime.running)updateExamClock()},350);render();
