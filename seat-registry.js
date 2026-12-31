"use strict";
const SeatRegistry=(()=>{
 const key="class401IndependentSeats_v1";
 const normalize=values=>[...new Set((Array.isArray(values)?values:[]).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=60))].sort((a,b)=>a-b);
 const defaults=(max=26)=>Array.from({length:Math.min(60,Math.max(1,Number(max)||26))},(_,i)=>i+1).filter(n=>n<15||n>20);
 function parse(raw){const out=[];for(const token of String(raw||"").trim().split(/[\s.。．,，、;；]+/).filter(Boolean)){const m=token.match(/^(\d+)[-~～–](\d+)$/);if(m){let a=Number(m[1]),b=Number(m[2]);if(a<1||b>60||a>b)return null;for(let n=a;n<=b;n++)out.push(n)}else if(/^\d+$/.test(token)&&+token>=1&&+token<=60)out.push(+token);else return null}return normalize(out)}
 function write(list){try{localStorage.setItem(key,JSON.stringify(normalize(list)))}catch{}}
 function read(max=26){try{let q=new URLSearchParams(location.search).get("seats");if(q!==null){let a=parse(q);if(a?.length)return a}}catch{}try{let a=normalize(JSON.parse(localStorage.getItem(key)||"[]"));if(a.length)return a}catch{}return defaults(max)}
 function pick(list,start,size,skip=[]){list=normalize(list);const excluded=new Set(skip),available=list.filter(n=>!excluded.has(n));if(!available.length)return {seats:[],next:start};start=((Number(start)||0)%list.length+list.length)%list.length;let seats=[],i=start;for(let step=0;step<list.length&&seats.length<Math.min(Math.max(1,size),available.length);step++){let n=list[i];if(!excluded.has(n))seats.push(n);i=(i+1)%list.length}return {seats,next:i}}
 return {key,normalize,defaults,parse,write,read,pick};
})();
if(typeof module!=="undefined")module.exports=SeatRegistry;
