"use strict";
function parentBaseContent(s){let a=s.assignments||[],att=s.attendance||{},num=a.filter(x=>x.submission==="未繳交").length,cor=a.filter(x=>x.correction==="待訂正").length;return '<section class="parent-hero">'+avatar(s)+'<div><small>'+esc(s.className)+'</small><h1>'+esc(s.name||s.seat+" 號學生")+' 的學習小天地</h1><p class="muted">預覽更新時間：'+esc(dateFmt(s.updatedAt))+'</p></div></section><div class="metric-grid">'+[["✿","好夥伴點數",s.points+" 點","獎勵累積"],["▤","缺交作業",num+" 件","老師已標記缺交"],["✎","待訂正",cor+" 件","仍待完成"],["✓","今日出缺席",att[day()]||"未登記","老師公布紀錄"]].map(([i,l,n,d])=>'<div class="metric"><span class="mini-icon">'+i+'</span><small>'+l+'</small><b>'+esc(n)+'</b><small>'+d+'</small></div>').join("")+'</div><div class="section-head"><h2>作業與訂正</h2></div><p class="muted" style="margin-bottom:10px">未標記缺交或訂正，不表示老師已逐一確認完成。</p>'+(a.length?table(["日期","作業","繳交","訂正"],a.map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.title)+'</td><td>'+pill(!x.submission||x.submission==='未登記'?'未標記缺交':x.submission)+'</td><td>'+pill(!x.correction||x.correction==='未登記'?'未標記訂正':x.correction)+'</td></tr>')):empty("尚未公布作業"))+'<div class="section-head"><h2>成績紀錄</h2></div>'+((s.grades||[]).length?table(["日期","科目","評量","分數"],s.grades.map(g=>'<tr><td>'+esc(g.date)+'</td><td>'+esc(g.subject)+'</td><td>'+esc(g.title)+'</td><td><strong>'+esc(g.score)+' / '+esc(g.max)+'</strong></td></tr>')):empty("尚未公布成績"))+'<div class="section-head"><h2>在校情況與老師留言</h2></div>'+((s.notes||[]).length?s.notes.map(n=>'<article class="card"><div class="toolbar"><strong>'+esc(n.tag)+'</strong><small>'+esc(n.date)+'</small></div><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(n.text)+'</p></article>').join(""):empty("目前沒有老師留言"))+'<div class="section-head"><h2>出缺席紀錄</h2></div>'+(Object.keys(att).length?table(["日期","狀況"],Object.entries(att).sort().reverse().map(([d,v])=>'<tr><td>'+esc(d)+'</td><td>'+pill(v)+'</td></tr>')):empty("尚未公布出缺席"))+'<div class="section-head"><h2>好夥伴獎勵紀錄</h2></div>'+((s.rewards||[]).length?'<div class="card"><ul class="log">'+s.rewards.map(r=>'<li><span>'+esc(r.reason)+'<small>'+esc(dateFmt(r.date))+'</small></span><span class="'+(r.delta>0?"positive":"negative")+'">'+(r.delta>0?"+":"")+esc(r.delta)+'</span></li>').join("")+'</ul></div>':empty("尚未公布獎勵"))}
function parentPreviewContent(s){let base=parentBaseContent(s),stats=s.classStats||[];return base+'<div class="section-head"><h2>班級成績組距與平均</h2></div><p class="muted" style="margin-bottom:12px">匿名班級統計：至少 10 位有成績，過小組距合併；不提供姓名、座號、個別分數或排名。</p>'+(stats.length?stats.map(e=>'<article class="card"><h3>'+esc(e.subject+" · "+e.title)+'</h3><p class="muted">'+esc(e.date)+' · 有效成績 '+esc(e.n)+' 筆</p><strong>班級平均 '+esc(e.average)+' / '+esc(e.max)+'</strong><div class="chart-bars">'+(e.bins||[]).map(b=>'<div class="bar-row"><span>'+esc(b.lo)+'–'+esc(b.hi)+'%</span><div class="bar-track"><i style="width:'+Math.max(0,Math.min(100,Math.round(Number(b.count)/Math.max(1,Number(e.n))*100)))+'%"></i></div><b>'+esc(b.count)+' 人</b></div>').join("")+'</div></article>').join(""):empty("尚無可公布的班級匿名統計"))}
// The teacher and parent trial run in the same document to avoid file:// localStorage differences.
// This is intentionally not authentication or a family-data service.
const v5Handle=handle, v5Render=render;
const PREVIEW_SEAT=1;
function previewSeatActive(){return CFG.parentPreview===true&&activeSeatNumbers(state).includes(PREVIEW_SEAT)}
function previewSample(){let d=demoState();d.activeSeats=SeatRegistry.defaults(26);d.count=d.activeSeats.length;return {...snapshot(d,d.students[PREVIEW_SEAT]),updatedAt:stamp()}}
function readPreview(){
 if(!previewSeatActive())return null;
 try{const data=JSON.parse(localStorage.getItem(DEMO_PUBLIC_KEY)||"null");if(data?.one?.seat===PREVIEW_SEAT)return data.one}catch{}
 return previewSample();
}
function savePreview(record){
 if(!previewSeatActive()||record?.seat!==PREVIEW_SEAT)return false;
 try{localStorage.setItem(DEMO_PUBLIC_KEY,JSON.stringify({one:{...record,updatedAt:stamp()}}));return true}catch{return false}
}
function publishPreview(){
 if(!previewSeatActive())return false;
 return savePreview(snapshot(state,state.students[PREVIEW_SEAT]));
}
// Attendance is the only automatic update, just as in the earlier trial.
// All other fields require the explicit update button.
syncAttendance=async function(seats){
 if(!Array.isArray(seats)||!seats.includes(PREVIEW_SEAT)||!previewSeatActive())return;
 const base=readPreview();if(base&&!savePreview({...base,className:state.name,attendance:clone(state.students[PREVIEW_SEAT].attendance)}))toast("點名已儲存，但家長預覽更新失敗");
};
function previewPublishModal(){
 if(!previewSeatActive())return toast("請先在有效座號設定中啟用 1 號，才能測試家長預覽");
 const s=snapshot(state,state.students[PREVIEW_SEAT]);
 modal("更新家長示範（1 號）",'<div class="notice"><strong>僅更新本機虛構資料</strong>。不會向任何家長傳送訊息或提供登入。</div><div class="card"><div class="actions">'+avatar(s)+'<h3>1 號學生</h3></div><p>好夥伴點數：'+esc(s.points)+' 點</p><p>作業 '+s.assignments.length+' 項、成績 '+s.grades.length+' 筆、老師留言 '+s.notes.length+' 則</p></div><div class="actions" style="margin-top:15px">'+btn("確認更新","parentPreviewConfirm","")+btn("取消","parentPreviewCancel")+'</div>');
}
function parentPreviewPage(){
 const s=readPreview();
 return '<header class="preview-family-header"><div class="brand"><span class="brand-icon">✦</span><span>班級小宇宙<small>家長個人專區 · 測試版</small></span></div><button class="btn secondary" data-action="parentPreviewClose">返回教師管理</button></header><div class="preview-family-main"><div class="notice"><strong>家長端示範</strong> · 僅顯示虛構的 1 號學生及匿名班級統計。資料只存在此瀏覽器；沒有真正的登入或家長權限隔離，請勿使用真實學生資料。</div>'+
 (s?parentPreviewContent(s):empty("目前 1 號不在有效座號清單中。請返回教師端設定，以虛構資料測試。"))+'</div>';
}
views.parentPreview="家長個人專區";renderers.parentPreview=parentPreviewPage;
render=function(){
 v5Render();
 document.body.classList.toggle("parent-preview-mode",view==="parentPreview");
 if(view==="parentPreview")$("#main").innerHTML=parentPreviewPage();
};
function closeParentPreview(){
 if(typeof location!=="undefined"&&location.hash==="#parent-preview")try{history.replaceState(null,"",location.pathname+location.search)}catch{}
 go("home");
}
handle=async function(action){
 switch(action){
  case "parentPreviewOpen":if(screenMode)return toast("請先退出電子白板模式，再開啟家長預覽");go("parentPreview");return;
  case "parentPreviewClose":closeParentPreview();return;
  case "parentPreviewPublish":if(!screenMode)previewPublishModal();return;
  case "parentPreviewCancel":closeModal();return;
  case "parentPreviewConfirm":if(publishPreview()){closeModal();toast("已更新 1 號家長示範")}else toast("未能更新預覽，請檢查座號及瀏覽器儲存空間");return;
  default:return v5Handle(action);
 }
};
window.addEventListener("storage",e=>{if(e.key===DEMO_PUBLIC_KEY&&view==="parentPreview")render()});
if(typeof location!=="undefined"&&location.hash==="#parent-preview"&&CFG.parentPreview===true)go("parentPreview");else render();
