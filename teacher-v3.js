"use strict";
const v2Handle=handle,v2Render=render,v2Modal=modal;
let homeworkView="board",homeworkPage=0,chosenHomework=null,personalSeat=1,personalFilter="all",personalPage=0;
let pendingDraw=null,drawInterval=null,drawTimeout=null,revealDraw=false;
views.monsters="401好夥伴";
moduleList.forEach(m=>{if(m[0]==="monsters"){m[2]="401好夥伴";m[3]="小寵物與快速集點"}});
modal=function(title,html){$("#modal").classList.remove("point-dialog");v2Modal(title,html)};
function pointModal(title,content){modal(title,content);$("#modal").classList.add("point-dialog")}
quickPet=function(n){let s=state.students[n];if(!s)return;pointModal(n+" 號好夥伴",'<div class="point-intro">'+avatar(s)+'<div><h2>★ '+pointTotal(s)+' 點</h2><p>點選加扣分項目</p></div></div>'+presetButtons(n)+'<div class="point-footer">'+btn("編輯角色／照片／歷史","managePet:"+n,"secondary")+btn("設定加扣點項目","presets","secondary")+'</div>')};
function wholePointV3(){pointModal("401 好夥伴｜全班加扣分",'<div class="point-intro">'+avatar({avatar:0})+avatar({avatar:1})+'<div><h2>全班 '+state.count+' 人</h2><p>選擇項目後，確認即可一次為全班加扣點</p></div></div>'+presetButtons("all")+'<div class="point-footer">'+btn("設定加扣點項目","presets","secondary")+'</div>')}

function availableDrawSeats(){return roster().filter(s=>!excluded.has(s.seat)&&(!excludeDrawn||!state.drawn.includes(s.seat))).map(s=>s.seat)}
function pickDraw(available,count,random=Math.random){if(!Number.isInteger(count)||count<1||count>available.length)return [];let a=available.slice(),picked=[];for(let i=0;i<count;i++)picked.push(a.splice(Math.floor(random()*a.length),1)[0]);return picked}
function drawBoardV3(){let avail=availableDrawSeats(),drawing=!!pendingDraw;let stage=drawing?'<span class="draw-sparkle s1">✦</span><span class="draw-sparkle s2">✧</span><span class="draw-sparkle s3">✦</span><div class="draw-spin" id="rollingNumber">✦</div><div class="draw-caption">抽籤中，準備揭曉！</div>':lastDraw.length?'<div class="draw-result-grid">'+lastDraw.map(n=>'<div>'+avatar(state.students[n])+'<div class="big-number">'+n+' 號</div></div>').join("")+'</div><p class="draw-caption">抽籤完成！</p>':avatar({avatar:4})+'<div class="big-number">?</div><p class="draw-caption">準備抽出今天的小幫手</p>';let disabled=drawing?" disabled":"";
return '<div class="split"><div class="card"><h2>學生抽籤</h2><div class="draw-stage '+(drawing?"drawing":revealDraw?"reveal":"")+'" aria-live="'+(drawing?"off":"polite")+'">'+stage+'</div><div class="form-row" style="margin-top:15px">'+field("抽出人數",'<input id="drawCount" type="number" min="1" max="'+Math.max(avail.length,1)+'" value="'+(drawing?pendingDraw.count:1)+'"'+disabled+'>')+'<button class="btn" data-action="drawNow"'+disabled+'>'+(drawing?"抽籤中…":"✦ 開始抽籤")+'</button></div><p class="muted">可抽選 '+avail.length+' 人</p></div><div class="card"><h2>抽籤設定</h2><label class="check-item"><span>排除已抽過座號</span><input id="noRepeat" type="checkbox" '+(excludeDrawn?"checked":"")+disabled+'></label><div class="section-head"><strong>排除指定座號</strong><small>勾選後不會被抽中</small></div><div class="seat-list">'+roster().map(s=>'<label class="pill"><input class="exclude" type="checkbox" value="'+s.seat+'" '+(excluded.has(s.seat)?"checked":"")+disabled+'>'+s.seat+'</label>').join("")+'</div><div class="section-head"><strong>抽籤紀錄</strong><button class="btn small secondary" data-action="resetDraw"'+disabled+'>重設抽籤輪次</button></div><ul class="log">'+(state.drawLog.length?state.drawLog.slice().reverse().map(d=>'<li><span>'+esc(d.seats.join("、"))+' 號</span><small>'+esc(dateFmt(d.date))+'</small></li>').join(""):'<li class="muted">尚未抽籤</li>')+'</ul></div></div>'}
function cancelDrawAnimation(){if(drawInterval!==null)clearInterval(drawInterval);if(drawTimeout!==null)clearTimeout(drawTimeout);drawInterval=drawTimeout=null;pendingDraw=null}
async function finishDraw(token){if(pendingDraw!==token)return false;clearInterval(drawInterval);clearTimeout(drawTimeout);drawInterval=drawTimeout=null;const picked=token.picked,ok=await saveMutation(()=>{state.drawn=[...new Set([...state.drawn,...picked])];state.drawLog.push({date:stamp(),seats:picked})});if(pendingDraw!==token)return ok;pendingDraw=null;if(ok){lastDraw=picked;revealDraw=true;render();toast("抽出 "+picked.join("、")+" 號");setTimeout(()=>{revealDraw=false},700)}else render();return ok}
function startDraw(){if(pendingDraw||saving)return;let count=Number($("#drawCount").value),avail=availableDrawSeats(),picked=pickDraw(avail,count);if(!picked.length)return toast("可抽座號不足，請調整抽選人數或重設輪次");revealDraw=false;let token={count,picked,available:avail};pendingDraw=token;render();const reduced=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(!reduced){drawInterval=setInterval(()=>{let el=$("#rollingNumber");if(pendingDraw===token&&el)el.textContent=avail[Math.floor(Math.random()*avail.length)]+" 號"},145)}drawTimeout=setTimeout(()=>{void finishDraw(token)},2400)}

function dateList(from,to,weekends){if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to))return [];let first=Date.parse(from+"T00:00:00Z"),last=Date.parse(to+"T00:00:00Z");if(!Number.isFinite(first)||!Number.isFinite(last)||first>last||(last-first)/86400000>365)return [];if(new Date(first).toISOString().slice(0,10)!==from||new Date(last).toISOString().slice(0,10)!==to)return [];let result=[];for(let ms=first;ms<=last;ms+=86400000){let d=new Date(ms);if(weekends||![0,6].includes(d.getUTCDay()))result.push(d.toISOString().slice(0,10))}return result}
function dailyAttendanceV3(){let html=attendanceDaily();return html.replace('全班出席</button>','✓ 一鍵全班出席</button>').replace('data-action="allPresentV2"','data-action="oneClickPresent"').replace('學期統整</button>','學期統整</button>'+btn("多日請假","multiLeave","secondary"))}
function leaveModal(){let r=roster();modal("學生多日請假",'<form id="leaveForm" class="form-stack leave-form"><div class="form-row">'+field("學生座號",'<select name="seat">'+r.map(s=>'<option value="'+s.seat+'">'+s.seat+' 號</option>').join("")+'</select>')+field("假別",'<select name="kind">'+options(["事假","病假","公假"],"事假")+'</select>')+'</div><div class="form-row">'+field("請假起日",'<input name="from" type="date" value="'+esc(attDate)+'" required>')+field("請假迄日",'<input name="to" type="date" value="'+esc(attDate)+'" required>')+'</div><label class="check-item"><span>包含星期六、星期日</span><input name="weekends" type="checkbox"></label><p class="muted">預設排除週末；國定假日、校內非上課日可取消勾選。</p><div id="leavePreview" aria-live="polite"></div><div class="leave-dates" id="leaveDateList"></div><button id="leaveSubmit" class="btn">確認登記請假</button></form>');let f=$("#leaveForm");function chosenDates(){return [...f.querySelectorAll("[data-leave-date]:checked")].map(x=>x.value)}
function updateCount(){let dates=chosenDates();$("#leavePreview").textContent=dates.length?"將為 "+f.elements.seat.value+" 號登記 "+dates.length+" 天 "+f.elements.kind.value:"請選擇有效日期（最長 366 天）";$("#leaveSubmit").disabled=!dates.length}
function updateDates(){let ds=dateList(f.elements.from.value,f.elements.to.value,f.elements.weekends.checked);$("#leaveDateList").innerHTML=ds.map(d=>'<label class="pill"><input type="checkbox" data-leave-date value="'+d+'" checked> '+d+'</label>').join("");updateCount()}
f.elements.from.onchange=updateDates;f.elements.to.onchange=updateDates;f.elements.weekends.onchange=updateDates;f.elements.kind.onchange=updateCount;f.elements.seat.onchange=updateCount;$("#leaveDateList").onchange=updateCount;updateDates();
f.onsubmit=async e=>{e.preventDefault();let seat=Number(f.elements.seat.value),s=state.students[seat],kind=f.elements.kind.value,dates=chosenDates(),allowed=dateList(f.elements.from.value,f.elements.to.value,f.elements.weekends.checked);if(!s||!["事假","病假","公假"].includes(kind)||!dates.length||dates.some(d=>!allowed.includes(d)))return toast("請重新確認日期及假別");let conflicts=dates.filter(d=>s.attendance[d]&&s.attendance[d]!=="未登記"&&s.attendance[d]!==kind);if(conflicts.length&&!confirm("已有 "+conflicts.length+" 天不同的點名紀錄，確定改為 "+kind+"？"))return;if(await applyLeave(seat,dates,kind)){closeModal();render()}};
}
async function applyLeave(seat,dates,kind){let s=state.students[seat];if(!s||!activeSeatNumbers(state).includes(seat)||!dates.length||!["事假","病假","公假"].includes(kind))return false;let ok=await saveMutation(()=>dates.forEach(d=>s.attendance[d]=kind));if(ok){toast(seat+" 號已登記 "+dates.length+" 天"+kind);await syncAttendance([seat])}return ok}
async function oneClickPresent(){let target=roster().filter(s=>!s.attendance[attDate]||s.attendance[attDate]==="未登記");if(!target.length)return toast("所有座號已登記，既有假別與出席紀錄均保留。");if(await saveMutation(()=>target.forEach(s=>s.attendance[attDate]="出席"))){render();toast("已登記 "+target.length+" 人出席；原有假別保留");await syncAttendance(target.map(s=>s.seat))}}
function homeworkSorted(){return [...state.assignments].reverse().sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
function homeworkState(s,a){let h=s.homework[a.id]||{},missing=h.submission==="未繳交",correction=h.correction==="待訂正",submitted=["已繳交","補交"].includes(h.submission),corrected=["已完成","免訂正"].includes(h.correction);return {missing,correction,submitted,corrected,submission:h.submission||"未登記",correctionStatus:h.correction||"未登記"}}
function homeworkTile(s,a){let h=homeworkState(s,a),cls=h.missing&&h.correction?"both":h.missing?"missing":h.correction?"correct":h.submitted||h.corrected?"resolved":"",status=h.missing&&h.correction?"缺＋訂":h.missing?"缺交":h.correction?"訂正":h.submitted&&h.corrected?"✓ 完成":"";return seatTile(s,"toggleHomework:"+a.id+":"+s.seat,cls,status)}
function homeworkPanels(){let all=homeworkSorted(),r=roster();if(chosenHomework){chosenHomework=chosenHomework.filter(x=>all.some(a=>a.id===x));if(!chosenHomework.length)chosenHomework=null}let visible=chosenHomework?chosenHomework.map(x=>all.find(a=>a.id===x)).filter(Boolean):all;let pages=Math.max(1,Math.ceil(visible.length/4));homeworkPage=Math.min(homeworkPage,pages-1);let as=visible.slice(homeworkPage*4,homeworkPage*4+4);let tools=btn("＋ 新增作業","addHomeworkV3","")+btn("編輯／刪除作業","manageHomework","secondary private-only")+btn("選擇顯示作業","pickHomework")+btn("個人缺交／訂正清單","personalHomework","light");if(pages>1)tools+=btn("上一頁","homePrev","small secondary")+'<span>'+ (homeworkPage+1)+' / '+pages+'</span>'+btn("下一頁","homeNext","small secondary");
if(!as.length)return board("作業與訂正","新增作業即可開始記錄每位學生。",tools,empty("目前沒有作業"));
let mode='<div class="homework-mode"><button class="btn missing-mode secondary '+(homeIssue==="submission"?"active":"")+'" data-action="issueMode:submission" aria-pressed="'+(homeIssue==="submission")+'">標記缺交</button><button class="btn correction-mode secondary '+(homeIssue==="correction"?"active":"")+'" data-action="issueMode:correction" aria-pressed="'+(homeIssue==="correction")+'">標記待訂正</button><button class="btn complete-mode '+(homeIssue==="complete"?"active":"")+'" data-action="issueMode:complete" aria-pressed="'+(homeIssue==="complete")+'">✓ 標記已完成</button><span class="hint">選擇狀態後點座號；已完成會同時解除缺交及待訂正。</span></div>';
let panels=as.map(a=>{let m=r.filter(s=>homeworkState(s,a).missing).length,c=r.filter(s=>homeworkState(s,a).correction).length;return '<article class="task-panel homework-panel"><header><div><h3 title="'+esc(a.title)+'">'+esc(a.title)+'</h3><small>'+esc(a.date||"")+'</small></div><div class="issue-summary"><span class="issue-count">缺 '+m+'</span><span class="issue-count correction">訂 '+c+'</span></div></header>'+grid(r.map(s=>homeworkTile(s,a)),"task")+'</article>'});
return board("作業與訂正","每頁最多四項作業；點座號標記缺交、待訂正或已完成。未標記不等於已繳交。",tools,mode+'<div class="task-board homework-panels" data-count="'+as.length+'" style="--task-cols:'+(as.length===1?1:2)+';--task-rows:'+(as.length<=2?1:2)+'">'+panels.join("")+'</div>')}
function chooseHomeworkModal(){let all=homeworkSorted(),active=chosenHomework||all.slice(homeworkPage*4,homeworkPage*4+4).map(a=>a.id);if(!all.length)return toast("先新增作業");modal("選擇白板顯示作業",'<p class="muted">可任意選擇最多四項，其他作業的紀錄仍保留。</p><form id="homePicker" class="form-stack"><div class="assignment-picker-list">'+all.map(a=>'<label><input type="checkbox" value="'+esc(a.id)+'" '+(active.includes(a.id)?"checked":"")+'><span class="name"><strong>'+esc(a.title)+'</strong><small>'+esc(a.date||"")+'</small></span></label>').join("")+'</div><div class="actions"><button class="btn">顯示選擇的作業</button>'+btn("恢復全部依日期分頁","showAllHomework","secondary")+'</div></form>');$("#homePicker").onsubmit=e=>{e.preventDefault();let list=[...e.currentTarget.querySelectorAll("input:checked")].map(x=>x.value);if(list.length<1||list.length>4)return toast("請選擇 1 至 4 項作業");chosenHomework=list;homeworkPage=0;closeModal();render()}}
function addHomework(){formModal("新增作業",field("作業名稱",'<input name="title" maxlength="100" required>')+field("日期",'<input name="date" type="date" required value="'+day()+'">'),async f=>{let name=String(f.get("title")).trim();if(!name){toast("請輸入作業名稱");return false}let ok=await saveMutation(()=>{let a={id:id(),title:name,date:String(f.get("date"))};state.assignments.push(a);selectedAssignment=a.id});if(ok){homeworkView="board";chosenHomework=null;homeworkPage=0}return ok})}
// Rename assignments without changing their IDs; deletion removes only that assignment's records.
function manageHomeworkModal(){
 if(screenMode){toast("請先退出電子白板模式，再管理作業");return}
 const all=homeworkSorted();modal("編輯／刪除作業",'<p class="muted">修改名稱與日期會保留學生的繳交及訂正紀錄。若只是暫時不顯示，請用「選擇顯示作業」。</p><div class="checklist">'+(all.length?all.map(a=>'<div class="check-item"><div><strong>'+esc(a.title)+'</strong><small style="display:block">'+esc(a.date||"")+'</small></div><div class="actions">'+btn("編輯","editHomework:"+esc(a.id),"small secondary")+btn("刪除","deleteHomework:"+esc(a.id),"small danger")+'</div></div>').join(""):empty("目前沒有作業"))+'</div>');
}
async function updateHomeworkAssignment(aid,title,date){
 if(screenMode)return false;const a=state.assignments.find(a=>a.id===aid);title=String(title||"").trim();date=String(date||"");if(!a||!title||title.length>100||!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast("請填寫有效的作業名稱和日期");return false}
 return saveMutation(()=>{a.title=title;a.date=date});
}
function editHomeworkModal(aid){
 if(screenMode)return;const a=state.assignments.find(x=>x.id===aid);if(!a)return;
 formModal("編輯作業",field("作業名稱",'<input name="title" maxlength="100" required value="'+esc(a.title)+'">')+field("日期",'<input name="date" type="date" required value="'+esc(a.date||day())+'">'),async f=>updateHomeworkAssignment(aid,f.get("title"),f.get("date")));
}
async function deleteHomeworkAssignment(aid){
 if(screenMode){toast("請先退出電子白板模式，再管理作業");return false}const a=state.assignments.find(x=>x.id===aid);if(!a)return false;
 const affected=Object.values(state.students).filter(t=>Object.hasOwn(t.homework||{},aid)).length;
 if(!confirm("確定刪除作業「"+a.title+"」？\n此作業及其 "+affected+" 位學生的繳交、缺交與訂正紀錄將被移除，其他作業不受影響。若只是暫時不顯示，請取消並使用選擇顯示作業。"))return false;
 if(!await saveMutation(()=>{state.assignments=state.assignments.filter(x=>x.id!==aid);for(const t of Object.values(state.students))if(t.homework)delete t.homework[aid]}))return false;
 if(selectedAssignment===aid)selectedAssignment="";if(chosenHomework){chosenHomework=chosenHomework.filter(x=>x!==aid);if(!chosenHomework.length)chosenHomework=null}homeworkPage=0;personalPage=0;render();manageHomeworkModal();toast("作業及相關紀錄已刪除；家長預覽需重新更新");return true;
}
function personalEntries(s){return homeworkSorted().map(a=>({a,...homeworkState(s,a)})).filter(x=>x.missing||x.correction||x.submitted||x.corrected).sort((a,b)=>Number(b.missing||b.correction)-Number(a.missing||a.correction))}
function personalHomeworkV3(){if(!activeSeatNumbers(state).includes(personalSeat))personalSeat=roster()[0]?.seat||1;let s=state.students[personalSeat],all=personalEntries(s),missing=all.filter(x=>x.missing).length,cor=all.filter(x=>x.correction).length,done=all.filter(x=>!x.missing&&!x.correction&&(x.submitted||x.corrected)).length;let items=all.filter(x=>personalFilter==="pending"?x.missing||x.correction:personalFilter==="done"?!x.missing&&!x.correction&&(x.submitted||x.corrected):true),perPage=6,pages=Math.max(1,Math.ceil(items.length/perPage));personalPage=Math.min(personalPage,pages-1);let shown=items.slice(personalPage*perPage,personalPage*perPage+perPage);
let header='<div class="personal-header"><div class="actions">'+avatar({avatar:s.avatar})+'<div><h2>'+s.seat+' 號｜我的作業清單</h2><small>僅顯示這位學生已標記的紀錄</small></div></div><div class="actions"><span class="personal-badge missing">缺交 '+missing+'</span><span class="personal-badge correction">待訂正 '+cor+'</span><span class="personal-badge done">完成 '+done+'</span></div></div>';
let controls='<div class="personal-toolbar"><div class="actions">'+btn("上一號","personalPrevSeat","secondary")+'<select id="personalSeat" aria-label="選擇學生座號">'+roster().map(t=>'<option value="'+t.seat+'" '+(t.seat===s.seat?"selected":"")+'>'+t.seat+' 號</option>').join("")+'</select>'+btn("下一號","personalNextSeat","secondary")+'</div><div class="actions">'+[["all","全部"],["pending","待處理"],["done","已完成"]].map(([v,l])=>'<button class="btn small secondary '+(personalFilter===v?"active":"")+'" data-action="personalFilter:'+v+'">'+l+'</button>').join("")+(pages>1?btn("上一頁","personalPrevPage","small secondary")+'<span>'+ (personalPage+1)+'／'+pages+'</span>'+btn("下一頁","personalNextPage","small secondary"):"")+'</div></div>';
let cards=shown.map(x=>{let pending=x.missing||x.correction;let statuses=[x.missing?"未繳交":x.submitted?x.submission:null,x.correction?"待訂正":x.corrected?x.correctionStatus:null].filter(Boolean);return '<article class="personal-card '+(pending?"pending":"complete")+'"><h3 title="'+esc(x.a.title)+'">'+esc(x.a.title)+'</h3><small>'+esc(x.a.date||"")+'</small><div class="statuses">'+statuses.map(pill).join("")+'</div><div class="actions">'+(x.missing?btn("已補交","resolveHomework:"+x.a.id+":"+s.seat+":submission","small light"):"")+(x.correction?btn("訂正完成","resolveHomework:"+x.a.id+":"+s.seat+":correction","small light"):"")+(x.missing&&x.correction?btn("✓ 標記已完成","completeHomework:"+x.a.id+":"+s.seat,"small homework-complete"):"")+'</div></article>'}).join("");
let content=shown.length?'<div class="personal-grid" data-count="'+shown.length+'" style="--personal-rows:'+Math.ceil(shown.length/2)+'">'+cards+'</div>':'<div class="personal-empty">'+avatar({avatar:s.avatar})+'<strong>'+ (personalFilter==="done"?"尚無已確認完成的項目":"目前沒有符合條件的作業紀錄")+'</strong><p>未標記的項目不代表老師已確認完成。</p></div>';
return board("個人缺交／訂正清單","選擇單一座號查看與確認；請避免公開不必要的個人學習紀錄。",btn("返回全班作業","allHomework",""),header+controls+content)}
function setHomeworkStatus(aid,seat,kind,resolveOnly=false){
 let s=state.students[seat],a=state.assignments.find(a=>a.id===aid);
 if(!s||!activeSeatNumbers(state).includes(seat)||!a||!["submission","correction","complete"].includes(kind))return false;
 let h=s.homework[aid]||{};
 if(kind==="complete"){
   if(resolveOnly)return false;
   // A completed assignment is an explicit confirmation of both statuses.
   // Preserve an existing makeup submission or exemption; repeated clicks stay completed.
   if(h.submission==="未繳交")h.submission="補交";
   else if(!["已繳交","補交"].includes(h.submission))h.submission="已繳交";
   if(!["已完成","免訂正"].includes(h.correction))h.correction="已完成";
   s.homework[aid]=h;return true;
 }
 const pending=kind==="submission"?"未繳交":"待訂正",completed=kind==="submission"?"補交":"已完成";
 if(resolveOnly&&h[kind]!==pending)return false;
 h[kind]=h[kind]===pending?completed:pending;s.homework[aid]=h;return true;
}
function homeworkV3(){return homeworkView==="personal"?personalHomeworkV3():homeworkPanels()}

Object.assign(renderers,{draw:drawBoardV3,attendance:()=>attendancePage==="daily"?dailyAttendanceV3():attendanceSummary(),homework:homeworkV3});
render=function(){if(view!=="draw"&&pendingDraw)cancelDrawAnimation();v2Render()};
handle=async function(action){let [op,n,k,j]=action.split(":");switch(op){
case "wholePoint":wholePointV3();return;
case "drawNow":startDraw();return;
case "oneClickPresent":return oneClickPresent();
case "multiLeave":leaveModal();return;
case "addHomeworkV3":addHomework();return;
case "manageHomework":manageHomeworkModal();return;
case "editHomework":editHomeworkModal(n);return;
case "deleteHomework":return deleteHomeworkAssignment(n);
case "pickHomework":chooseHomeworkModal();return;
case "showAllHomework":chosenHomework=null;homeworkPage=0;closeModal();render();return;
case "homePrev":homeworkPage=Math.max(0,homeworkPage-1);render();return;
case "homeNext":homeworkPage++;render();return;
case "personalHomework":homeworkView="personal";personalPage=0;personalFilter="all";render();return;
case "allHomework":homeworkView="board";render();return;
case "personalFilter":personalFilter=n;personalPage=0;render();return;
case "personalPrevPage":personalPage=Math.max(0,personalPage-1);render();return;
case "personalNextPage":personalPage++;render();return;
case "personalPrevSeat":personalSeat=activeSeatNumbers(state)[Math.max(0,activeSeatNumbers(state).indexOf(personalSeat)-1)];personalPage=0;render();return;
case "personalNextSeat":personalSeat=activeSeatNumbers(state)[Math.min(state.count-1,activeSeatNumbers(state).indexOf(personalSeat)+1)];personalPage=0;render();return;
case "issueMode":if(["submission","correction","complete"].includes(n)){homeIssue=n;render()}return;
case "toggleHomework":return change(()=>setHomeworkStatus(n,Number(k),homeIssue));
case "completeHomework":return change(()=>setHomeworkStatus(n,Number(k),"complete"));
case "resolveHomework":return change(()=>setHomeworkStatus(n,Number(k),j,true));
default:return v2Handle(action)}};
document.addEventListener("change",e=>{if(e.target.id==="personalSeat"){personalSeat=Number(e.target.value);personalPage=0;render()}});
render();
