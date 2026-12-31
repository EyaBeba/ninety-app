'use strict';
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const KEY='ninety.v1',CHECKS=[1,30,60,90],MEASURES=[['kg','Bodyweight','kg'],['waist','Waist','cm'],['chest','Chest','cm'],['shoulders','Shoulders','cm'],['arm','Flexed upper arm','cm'],['thigh','Thigh','cm'],['calf','Calf','cm']];
const pad2=n=>String(n).padStart(2,'0'),iso=(d=new Date(Date.now()-3*36e5))=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());   // a workout after midnight still counts for the evening
const at=s=>new Date(s+'T12:00'),shift=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)},between=(a,b)=>Math.round((at(b)-at(a))/864e5);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+pad2(s%60)},mins=s=>Math.round(s/60)+' min',r1=n=>Math.round(n*10)/10;
const nice=(s,o={weekday:'short',day:'numeric',month:'short'})=>at(s).toLocaleDateString('en-GB',o);
const DEF={v:1,start:'',time:'18:00',height:'',kg:'',log:[],body:{},weights:[],live:null,sound:true,voice:true,pace:true};
let S=load();
function load(){try{return {...DEF,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){return {...DEF}}}
let warned=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!warned){warned=true;toast('Your phone could not save this. Free up some storage.')}}}
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2600)}

/* ---------- program logic ---------- */
const dayNo=(d=iso())=>between(S.start,d)+1,dateOf=n=>shift(S.start,n-1),phaseOn=d=>phaseAt(Math.max(1,dayNo(d)));
const keyOn=d=>Object.keys(DAYS).find(k=>DAYS[k].dow===at(d).getDay());
const doneOn=d=>S.log.find(l=>l.date===d);
// the extra sets of phase 4 only stay while recovery is good
const extraOK=()=>S.log.slice(-4).filter(l=>l.feel==='bad').length<2;
const target=(id,ph)=>setsFor(id,ph,extraOK());
const setsOf=(l,id)=>(l.sets[id]||[]).filter(s=>s&&s.reps>0);
const history=id=>S.log.filter(l=>setsOf(l,id).length).sort((a,b)=>a.date<b.date?-1:1);
const snap=(kg,step)=>Math.max(step,Math.round(kg/step)*step);
// double progression: reps first, then a small weight increase
function advise(id,ph){
  const e=EX[id],[lo,hi]=e.reps,h=history(id).filter(l=>l.phase!==3),l=h[h.length-1];
  if(!l)return {kg:null,why:`First time: start with about ${e.start}. Finish with ${ph.rir} good reps left.`};
  const ss=setsOf(l,id),kgs=ss.map(s=>s.kg).filter(k=>k>0);if(!kgs.length)return {kg:null,why:'Enter the weight you use today.'};
  const kg=Math.max(...kgs),top=ss.filter(s=>s.kg===kg);
  if(ph.n===3)return {kg:snap(kg*.85,e.step),why:'Easy week: about 85% of your last weight.'};
  if(ss.length>=2&&top.length===ss.length&&ss.every(s=>s.reps>=hi&&(s.rir==null||s.rir>=1)))return {kg:r1(kg+e.step),up:1,why:`All sets reached ${hi} reps last time. Go up to ${r1(kg+e.step)} kg and aim for ${lo} or more.`};
  const miss=x=>{const t=setsOf(x,id);return t.length&&t.filter(s=>s.reps<lo).length>=Math.ceil(t.length/2)};
  if(miss(l)&&h.length>1&&miss(h[h.length-2]))return {kg:snap(kg*.9,e.step),why:`Under ${lo} reps two workouts in a row. Drop about 10% and build back up.`};
  if(miss(l))return {kg,why:`Same weight. Get every set to at least ${lo} reps first.`};
  return {kg,why:`Same weight. Beat last time: ${top.map(s=>s.reps).join(', ')} reps.`};
}
const e1rm=s=>s.kg*(1+Math.min(s.reps,15)/30),best=(l,id)=>Math.max(0,...setsOf(l,id).filter(s=>s.kg>0).map(e1rm));
function bestSet(id,before){let b=null;for(const l of S.log){if(before&&l.id===before)continue;for(const s of setsOf(l,id))if(s.kg>0&&(!b||e1rm(s)>e1rm(b)))b={...s,date:l.date}}return b}
function planned(){const end=Math.min(dayNo(),90),out=[];for(let n=1;n<=end;n++){const d=dateOf(n);if(keyOn(d))out.push(d)}return out}
const plannedTo=n=>[...Array(n)].filter((_,i)=>keyOn(dateOf(i+1))).length;
const weekOf=d=>{const s=shift(d,-at(d).getDay());return [...Array(7)].map((_,i)=>shift(s,i))};
// a workout can be done on another day of the same week
const doneKey=(d,k)=>{const w=weekOf(d);return S.log.find(l=>l.day===k&&w.includes(l.date))};
const nextGym=d=>{for(let i=1;i<8;i++){const x=shift(d,i);if(keyOn(x))return x}};

/* ---------- pages ---------- */
const ICON={today:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',plan:'<path d="M4 6h16M4 12h16M4 18h10"/>',moves:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',progress:'<path d="M4 19V5M4 19h16M8 15l4-5 3 3 5-7"/>',food:'<path d="M12 7c-3-3-8-1-8 4 0 5 4 10 6 10 1 0 1-.6 2-.6s1 .6 2 .6c2 0 6-5 6-10 0-5-5-7-8-4zM12 7c0-2 1-4 3-4"/>'};
const TABS=[['today','Today'],['plan','Plan'],['moves','Moves'],['progress','Progress'],['food','Food']];
let tab='today',figs=[];
function clearFigs(){figs.forEach(f=>{f.active=false;FIGS.delete(f)});figs=[]}
function fig(cv,id,still,u){if(!E3||!cv)return null;const f=new View3D(cv,id);if(still){f.active=false;f.stillAt=u||0;STILLS.push(f);let n=0;const again=()=>{if(E3.RB.state==='loading'&&n++<80)return setTimeout(again,250);if(cv.isConnected)STILLS.push(f)};again()}figs.push(f);return f}
function go(t,keep){tab=t;clearFigs();const v=$('#view');v.removeAttribute('data-day');v.innerHTML=S.start?({today:pgToday,plan:pgPlan,moves:pgMoves,progress:pgProgress,food:pgFood}[t])():pgSetup();
  $('#tabs').hidden=!S.start;$('#tabs').innerHTML=TABS.map(([k,n])=>`<button data-tab="${k}" ${k===t?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${n}</button>`).join('');
  after[t]&&S.start&&after[t]();if(!keep)scrollTo(0,0)}
const after={today(){const c=$('#hero');if(c)fig(c,c.dataset.id,true,.35)},progress(){loadPhotos()}};
function pgSetup(){const t=iso(),d=t<'2026-12-31'?'2026-12-31':t;return `<form class="stack" id="setup"><header class="stack"><h1>90 days in the gym</h1><p class="mut">Four workouts a week, built for your biceps, shoulders and calves. The app shows each exercise, times your rest and tells you when to add weight.</p></header>
  <div class="card"><label class="field">Start date<input type="date" name="start" value="${d}" required></label><div class="grid2"><label class="field">Height (cm)<input type="number" inputmode="decimal" name="height" min="120" max="230" step="0.5"></label><label class="field">Weight (kg)<input type="number" inputmode="decimal" name="kg" min="35" max="250" step="0.1" required></label></div>
  <label class="field">Training time<input type="time" name="time" value="18:00" required></label></div>
  <p class="mut sm">Everything you enter stays on this phone. If you have an injury, a heart condition or chest pain, see a doctor before you start.</p><button class="btn go full">Start my program</button>
  <label class="btn text full">Restore a backup<input type="file" accept=".json,application/json" data-restore hidden></label></form>`}
const clock=t=>{const [h,m]=t.split(':').map(Number);return (h%12||12)+(m?':'+pad2(m):'')+(h<12?' AM':' PM')};
function exRows(k,ph){return DAYS[k].ex.map(id=>{const n=target(id,ph),a=advise(id,ph);return `<li><button class="item" data-move="${id}"><span><b>${EX[id].name}</b><span class="mut sm">${a.up?'Go up to '+a.kg+' kg':a.kg?a.kg+' kg':'Start: '+EX[id].start}</span></span><span class="r">${n} × ${EX[id].reps.join('–')}<br>${mins(timing(id,n).all)}</span></button></li>`}).join('')}
function pgToday(){
  const t=iso(),n=dayNo(t);let h='<div class="stack">';
  if(n<1){const f=keyOn(S.start)?S.start:nextGym(S.start);
    h+=`<header><p class="mut">Starts ${nice(S.start,{weekday:'long',day:'numeric',month:'long'})}</p><h1>${n===0?'Tomorrow is day 1':'Day 1 is in '+(1-n)+' days'}</h1></header>${sessionCard(keyOn(f),phaseAt(1),false,'First workout')}${checkCard(1)}`;return h+'</div>'}
  if(n>90){const c=planned().filter(d=>doneKey(d,keyOn(d))).length;return h+`<header><h1>You finished 90 days</h1><p class="mut">${S.log.length} workouts logged. Open Progress to compare your measurements and lifts with day 1.</p></header>${checkCard(90)}<div class="card"><h2>What next</h2><p>Take an easy week, then repeat the program with your new weights.</p><button class="btn go full" data-act="again">Start another 90 days</button></div></div>`}
  const ph=phaseAt(n),k=keyOn(t),done=doneOn(t);
  h+=`<header class="stack" style="gap:8px"><div class="row sp"><h1>Day ${n}</h1><p class="mut" style="text-align:right">Phase ${ph.n}: ${ph.name}<br><span class="sm">${ph.to-n?ph.to-n+' days left in it':'last day of it'}</span></p></div><div class="bar" role="img" aria-label="${n} of 90 days"><i style="width:${n/90*100}%"></i></div></header>`;
  h+=weekStrip(t);
  if(S.live)h+=`<div class="card" data-day="${S.live.day}"><h2>Workout in progress</h2><p class="mut">${DAYS[S.live.day].title}. Your sets are saved.</p><button class="btn go full" data-act="resume">Continue</button></div>`;
  if(done)h+=`<div class="card" data-day="${done.day}"><h2>Done: ${DAYS[done.day].title}</h2><p>${summary(done)}</p><p class="mut">Eat a meal with 25–40 g of protein and get to bed on time.</p></div>`;
  else if(k&&!doneKey(t,k)){if(!S.live)h+=sessionCard(k,ph,true,'Today at '+clock(S.time))}
  else if(!S.live){const r=REST[at(t).getDay()]||{title:'Free day',text:'You already did today’s workout this week.'};h+=`<div class="card"><h2>${r.title}</h2><p>${r.text}</p></div>`}
  const late=weekOf(t).filter(d=>d<t&&d>=S.start&&keyOn(d)&&!doneKey(d,keyOn(d)));
  if(late.length&&!done&&!S.live&&!(k&&!doneKey(t,k)))h+=`<div class="card" data-day="${keyOn(late[0])}"><h3>${DAYS[keyOn(late[0])].name}’s workout is still open</h3><p class="mut">You can do it today. Don’t squeeze two workouts into one day.</p><button class="btn full" data-start="${keyOn(late[0])}">Do ${DAYS[keyOn(late[0])].title} today</button></div>`;
  const c=[...CHECKS].reverse().find(x=>n>=x&&n<x+7);if(c&&!(S.body[c]&&S.body[c].kg))h+=checkCard(c);
  if(done||!k){const x=nextGym(t);h+=`<div class="card" data-day="${keyOn(x)}"><p class="mut">Next workout, ${nice(x,{weekday:'long'})} at ${clock(S.time)}</p><h2>${DAYS[keyOn(x)].title}</h2><button class="btn full" data-day-open="${keyOn(x)}">See the exercises</button></div>`}
  return h+'</div>'}
function sessionCard(k,ph,start,when){const d=DAYS[k],sets=d.ex.reduce((a,id)=>a+target(id,ph),0);return `<article class="card hero" data-day="${k}"><canvas id="hero" data-id="${d.ex[0]}" aria-hidden="true"></canvas><div class="in"><div><p class="mut">${when}</p><h2>${d.title}</h2><p class="mut">${mins(sessionSecs(k,ph,extraOK()))}, ${d.ex.length} exercises, ${sets} sets</p></div>${start?`<button class="btn go full" data-start="${k}">Start workout</button>`:''}<ul class="list">${exRows(k,ph)}</ul></div></article>`}
function weekStrip(t){return `<div class="week">${weekOf(t).map(d=>{const k=keyOn(d),done=k?doneKey(d,k):null,miss=k&&!done&&d<t&&d>=S.start,l='SMTWTFS'[at(d).getDay()];return `<div class="${d===t?'now':''}" ${k?`data-day="${k}"`:''}>${l}<div class="disc ${done?'done':miss?'miss':''}" ${k?`data-day="${k}"`:''} role="img" aria-label="${nice(d)}: ${k?(done?'done':miss?'not done':DAYS[k].title):REST[at(d).getDay()].title}">${done?'✓':at(d).getDate()}</div></div>`}).join('')}</div>`}
function checkCard(c){return `<div class="card"><h2>Day ${c} check-in</h2><p class="mut">Measure in the morning before you eat, with relaxed muscles except your flexed arm. It takes 5 minutes.</p><button class="btn full" data-check="${c}">Enter measurements</button></div>`}
function summary(l){const n=Object.keys(l.sets).reduce((a,id)=>a+setsOf(l,id).length,0),v=Object.keys(l.sets).reduce((a,id)=>a+setsOf(l,id).reduce((x,s)=>x+(s.kg||0)*s.reps,0),0);return `${n} sets${v?', '+Math.round(v).toLocaleString('en')+' kg lifted in total':''}, ${mins(l.secs)}.`}

function pgPlan(){const n=Math.max(1,Math.min(90,dayNo())),cur=phaseAt(n);
  return `<div class="stack"><h1>The plan</h1><section class="card"><h2>Your week</h2><table>${[0,1,2,3,4,5,6].map(i=>{const k=Object.keys(DAYS).find(x=>DAYS[x].dow===i);return `<tr><td>${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][i]}</td><td>${k?`<b>${DAYS[k].title}</b>`:`<span class="mut">${REST[i].title}</span>`}</td><td class="n">${k?mins(sessionSecs(k,cur,extraOK())):''}</td></tr>`}).join('')}</table><p class="mut sm">Times include warm-up, lighter sets, setup, rest and stretches. They fit well inside 90–120 minutes, so a busy gym won’t ruin the plan.</p></section>
  <section class="card"><h2>Workouts</h2>${Object.keys(DAYS).map(k=>`<details data-day="${k}"><summary>${DAYS[k].name}: ${DAYS[k].title}</summary><div><div class="scroll"><table><tr><th>Exercise</th><th class="n">Work</th><th class="n">Rest</th><th class="n">Total</th></tr>${DAYS[k].ex.map(id=>{const s=target(id,cur),t=timing(id,s);return `<tr><td><b>${EX[id].name}</b><br><span class="mut sm">${s} × ${EX[id].reps.join('–')}${EX[id].sides>1?' each side':''}, tempo ${EX[id].tempo.join('-')}</span></td><td class="n">${mmss(t.work)}</td><td class="n">${mmss(t.rest)}</td><td class="n">${mmss(t.all)}</td></tr>`}).join('')}</table></div><p class="mut sm">Work uses the highest number of reps. Total adds setup and lighter warm-up sets.</p><button class="btn full" data-start="${k}">Start this workout now</button></div></details>`).join('')}</section>
  <section class="card"><h2>Five phases</h2>${PHASES.map(p=>`<details ${p===cur?'open':''}><summary><span>${p.n}. ${p.name}<span class="mut sm" style="display:block;font-weight:400">Days ${p.from}–${p.to}, ${nice(dateOf(p.from),{day:'numeric',month:'short'})} to ${nice(dateOf(p.to),{day:'numeric',month:'short'})}${p===cur?'. You are here':''}</span></span></summary><div><p>${p.goal}</p><table><tr><th>Effort</th><td>${p.load}</td></tr><tr><th>Sets</th><td>${Object.keys(DAYS).reduce((a,k)=>a+DAYS[k].ex.reduce((b,id)=>b+setsFor(id,p,true),0),0)} a week</td></tr><tr><th>Expect</th><td>${p.expect}</td></tr><tr><th>Watch</th><td>${p.watch}</td></tr></table></div></details>`).join('')}</section>
  <section class="card"><h2>Weekly sets per muscle</h2><p class="mut sm">Solid: sets that train the muscle directly. Faded: sets where it only helps, counted as half.</p>${volume(cur,extraOK()).map(v=>`<div class="vol"><span>${v.pri?`<b>${v.m}</b>`:v.m}</span><span class="t"><i style="width:${v.direct/18*100}%"></i><i style="width:${v.help/2/18*100}%"></i></span><span>${v.direct}${v.help?` <span class="mut">+${v.help}</span>`:''}</span></div>`).join('')}<p class="mut sm">Your priorities are in bold. Football is not counted as leg training, and Friday stays at a moderate volume because of it.</p></section>
  <section class="card"><h2>When to change something</h2><table><tr><th>Add weight</th><td>All sets reach the top of the rep range with clean technique. Go up one small step.</td></tr><tr><th>Stay</th><td>Some sets are still below the top. Add a rep before you add weight.</td></tr><tr><th>Drop 10%</th><td>Most sets fall under the range two workouts in a row.</td></tr><tr><th>Add sets</th><td>Only in phase 4, one set, and only while you recover well.</td></tr><tr><th>Cut sets</th><td>Two “very tired” ratings in your last four workouts. The app removes the extra sets.</td></tr><tr><th>Easy week early</th><td>Your lifts drop for a week, you sleep badly and your joints ache at the same time.</td></tr></table></section>
  <section class="card"><h2>Tempo and effort</h2><p>Tempo 3-1-1-0 means: lower for 3 seconds, pause 1 second at the stretch, lift for 1 second, no pause at the top.</p><p>“2 left” means you could have done 2 more clean reps. You don’t need to train to failure.</p></section>
  <section class="card"><h2>Stay safe</h2><ul><li>Stop if you feel sharp pain, chest pain, dizziness or numbness.</li><li>Use safety bars or a spotter for the bench press.</li><li>Football on Tuesday: warm up properly. If a leg is strained, skip Friday’s leg work and let it heal.</li><li>If you miss a workout, do it on a free day that week or move on. Don’t double up.</li></ul></section></div>`}

function pgMoves(){return `<div class="stack"><h1>Exercises</h1>${Object.keys(DAYS).map(k=>`<section class="card" data-day="${k}"><h2>${DAYS[k].title}</h2><ul class="list">${DAYS[k].ex.map(id=>`<li><button class="item" data-move="${id}"><span><b>${EX[id].name}</b><span class="mut sm">${EX[id].equip}</span></span><span class="r">${cap(musName(EX[id].p))}</span></button></li>`).join('')}</ul></section>`).join('')}<section class="card"><h2>Know your muscles</h2><p class="mut sm">Exercises can favour one part of a muscle, but never isolate it completely.</p>${ANATOMY.map(([n,l])=>`<details><summary>${n}</summary><div><table>${l.map(([a,b])=>`<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table></div></details>`).join('')}</section></div>`}
const MN={lowerBack:'lower back',back:'back',biceps:'biceps',triceps:'triceps',forearms:'forearms',shoulders:'shoulders',chest:'chest',abs:'abs',obliques:'obliques',quads:'quads',hamstrings:'hamstrings',glutes:'glutes',calves:'calves'};
const musName=a=>a.map(k=>MN[k]).join(', '),cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
let sheetFig=null,lastFocus=null;
function openSheet(html,day){closeSheet();lastFocus=document.activeElement;const s=$('#sheet');s.dataset.day=day||'';s.innerHTML=`<div tabindex="-1">${html}</div>`;s.hidden=false;s.firstChild.focus()}
function closeSheet(){if(sheetFig){sheetFig.active=false;FIGS.delete(sheetFig);sheetFig=null}const s=$('#sheet');if(!s.hidden){s.hidden=true;s.innerHTML='';if(lastFocus&&lastFocus.isConnected)lastFocus.focus()}}
function tempoTable(e){return `<table><tr><th>Part</th><th class="n">Seconds</th><th style="padding-left:14px">What you do</th></tr>${[['Lowering',0],['Stretch',1],['Lifting',2],['Top',3]].map(([n,i])=>`<tr><td>${n}</td><td class="n">${e.tempo[i]}</td><td style="padding-left:14px">${e.tempo[i]?e.l[i]:'No pause'}</td></tr>`).join('')}</table>`}
function openMove(id){const e=EX[id],ph=phaseOn(iso()),n=target(id,ph),t=timing(id,n),b=bestSet(id);
  openSheet(`<div class="row sp"><h2>${e.name}</h2><button class="btn" data-close>Close</button></div><canvas class="demo" aria-label="Animated demo of the ${e.name}"></canvas>
  <p><b>Works:</b> ${musName(e.p)}${e.s.length?`. <span class="mut">Helped by ${musName(e.s)}</span>`:''}</p><ol>${e.cues.map(c=>`<li>${c}</li>`).join('')}</ol><p><b>Avoid:</b> ${e.mistake}</p>${e.safe?`<p><b>Safety:</b> ${e.safe}</p>`:''}<p><b>Machine busy?</b> ${e.busy}</p>
  <a class="btn full" style="text-decoration:none;color:var(--text)" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${e.yt[0]}">Watch the video by ${e.yt[1]}</a>
  ${b?`<p><b>Your best set:</b> ${b.kg} kg × ${b.reps}, ${nice(b.date)}</p>`:''}
  <details><summary>Why it’s in the plan</summary><div><p>${e.covers}</p><p>${e.overlap}</p></div></details>
  <details><summary>Exact timing</summary><div>${tempoTable(e)}<table><tr><td>One rep</td><td class="n">${e.tempo.join(' + ')} = ${t.rep} s</td></tr><tr><td>One set</td><td class="n">${t.reps} × ${t.rep}${e.sides>1?' × 2 sides':''} = ${t.set} s</td></tr><tr><td>Work, ${n} sets</td><td class="n">${n} × ${t.set} = ${t.work} s</td></tr><tr><td>Rest</td><td class="n">${n-1} × ${e.rest} = ${t.rest} s</td></tr><tr><td>Work and rest</td><td class="n">${mmss(t.total)}</td></tr><tr><td>Setup</td><td class="n">${mmss(t.setup)}</td></tr>${e.warm?`<tr><td>${e.warm} lighter set${e.warm>1?'s':''}</td><td class="n">${mmss(t.warm)}</td></tr>`:''}<tr><td><b>Everything</b></td><td class="n"><b>${mmss(t.all)}</b></td></tr></table></div></details>`,Object.keys(DAYS).find(k=>DAYS[k].ex.includes(id)));
  if(E3)sheetFig=new View3D($('#sheet canvas'),id)}
function openDay(k){openSheet(`<div class="row sp"><h2>${DAYS[k].title}</h2><button class="btn" data-close>Close</button></div><ul class="list">${exRows(k,phaseOn(nextGym(iso())))}</ul><button class="btn full" data-start="${k}">Start this workout now</button>`,k)}

function line(pts,unit){if(pts.length<2)return '';const v=pts.map(p=>p.v),lo=Math.min(...v),hi=Math.max(...v),r=hi-lo||1,x=i=>i/(pts.length-1)*300,y=n=>92-(n-lo)/r*76;
  return `<svg class="line" viewBox="-4 0 308 110" preserveAspectRatio="none" role="img" aria-label="From ${r1(v[0])} to ${r1(v[v.length-1])} ${unit}"><polyline fill="none" stroke="var(--mon)" stroke-width="3" vector-effect="non-scaling-stroke" points="${pts.map((p,i)=>x(i)+','+y(p.v)).join(' ')}"/></svg><div class="row sp sm mut"><span>${nice(pts[0].d,{day:'numeric',month:'short'})}: ${r1(v[0])} ${unit}</span><span>${nice(pts[pts.length-1].d,{day:'numeric',month:'short'})}: ${r1(v[v.length-1])} ${unit}</span></div>`}
let lift='benchPress';
function pgProgress(){
  const pl=planned(),dn=pl.filter(d=>doneKey(d,keyOn(d))).length,due=pl.filter(d=>d<iso()||doneKey(d,keyOn(d))).length,h=history(lift),w=[...S.weights].sort((a,b)=>a.date<b.date?-1:1);
  const ups=Object.keys(EX).map(id=>{const x=history(id).filter(l=>best(l,id));return x.length>1?{id,g:(best(x[x.length-1],id)/best(x[0],id)-1)*100}:null}).filter(Boolean),improved=ups.filter(u=>u.g>0).length;
  return `<div class="stack"><h1>Progress</h1><section class="card"><h2>${due?`${dn} of ${due} workouts done`:'No workouts due yet'}</h2>${due?`<div class="bar"><i style="width:${dn/due*100}%"></i></div>`:''}<p class="mut">${ups.length?`${improved} of ${ups.length} exercises are stronger than your first time.`:'After you’ve done an exercise twice, your strength changes show here.'}</p></section>
  <section class="card"><h2>Strength</h2><label class="field">Exercise<select id="lift">${Object.keys(DAYS).map(k=>`<optgroup label="${DAYS[k].title}">${DAYS[k].ex.filter((id,i,a)=>k!=='thu'||id!=='latRaise').map(id=>`<option value="${id}" ${id===lift?'selected':''}>${EX[id].name}</option>`).join('')}</optgroup>`).join('')}</select></label>${h.length>1?line(h.filter(l=>best(l,lift)).map(l=>({d:l.date,v:best(l,lift)})),'kg')+'<p class="mut sm">Estimated one-rep max, worked out from your best set. You never need to test it.</p>':''}${h.length?`<table><tr><th>Date</th><th>Sets (kg × reps)</th></tr>${h.slice(-6).reverse().map(l=>`<tr><td>${nice(l.date,{day:'numeric',month:'short'})}</td><td>${setsOf(l,lift).map(s=>`${s.kg||'–'} × ${s.reps}`).join(', ')}</td></tr>`).join('')}</table>`:'<p class="mut">No sets yet.</p>'}</section>
  <section class="card"><h2>Bodyweight</h2>${line(w.map(x=>({d:x.date,v:x.kg})),'kg')}<form class="row" id="wform"><input aria-label="Weight in kg" class="chip" style="flex:1;text-align:left;min-width:0" type="number" inputmode="decimal" step="0.1" min="35" max="250" placeholder="${w.length?w[w.length-1].kg:'Weight'} kg" required><button class="btn">Save today</button></form><p class="mut">${trend(w)}</p></section>
  <section class="card"><h2>Measurements</h2><div class="scroll"><table><tr><th></th>${CHECKS.map(c=>`<th class="n">Day ${c}</th>`).join('')}</tr>${MEASURES.map(([k,n,u])=>`<tr><td>${n}</td>${CHECKS.map(c=>`<td class="n">${S.body[c]&&S.body[c][k]||'–'}</td>`).join('')}</tr>`).join('')}</table></div><div class="chips">${CHECKS.map(c=>`<button class="chip" data-check="${c}">Day ${c}</button>`).join('')}</div></section>
  <section class="card"><h2>Photos</h2><p class="mut sm">Same light, distance and time of day. Photos stay on this phone and are not in the backup file.</p>${CHECKS.map(c=>`<details ${c===1?'open':''}><summary>Day ${c}</summary><div class="photos">${['Front','Side','Back'].map(p=>`<label>${p}<input type="file" accept="image/*" data-photo="${c}-${p}"></label>`).join('')}</div></details>`).join('')}</section>
  <section class="card"><h2>Judge yourself on this</h2><table><tr><th>Day 30</th><td>At least ${Math.round(plannedTo(30)*.85)} of ${plannedTo(30)} workouts done. More weight or reps than your first week on most exercises.</td></tr><tr><th>Day 60</th><td>Your deload done, and most lifts above your day 30 numbers.</td></tr><tr><th>Day 90</th><td>At least ${Math.round(plannedTo(90)*.85)} of ${plannedTo(90)} workouts done. Compare your best sets, tape measurements and photos.</td></tr></table><p class="mut sm">Nobody can promise you a number of centimetres. Training, protein and sleep are what you control.</p></section>
  <section class="card"><h2>Workout history</h2>${S.log.length?`<ul class="list">${[...S.log].reverse().slice(0,40).map(l=>`<li><button class="item" data-log="${l.id}"><span><b>${DAYS[l.day].title}</b><span class="mut sm">${summary(l)}</span></span><span class="r">${nice(l.date)}</span></button></li>`).join('')}</ul>`:'<p class="mut">Your workouts will be listed here.</p>'}</section>
  <section class="card"><h2>Settings and backup</h2><div class="grid2"><label class="field">Start date<input type="date" data-set="start" value="${S.start}"></label><label class="field">Training time<input type="time" data-set="time" value="${S.time}"></label></div><p class="mut sm">Your data is only on this phone. Save a backup every few weeks, and before you change phones.</p><button class="btn full" data-act="backup">Save a backup file</button><label class="btn full" style="display:block">Restore a backup<input type="file" accept=".json,application/json" data-restore hidden></label></section></div>`}
function trend(w){if(w.length<2)return 'Weigh yourself 2–3 mornings a week. For building muscle, aim to gain about 0.2–0.35 kg a week.';const l=w[w.length-1],a=w.find(x=>between(x.date,l.date)<=28),d=between(a.date,l.date);if(d<13)return 'Keep logging. After two weeks the app can tell you if you’re eating enough.';
  const g=(l.kg-a.kg)/d*7;return `You’re ${g>=0?'gaining':'losing'} ${Math.abs(g).toFixed(2)} kg a week. ${g<.1?'Eat about 150–200 kcal more each day.':g>.45?'That’s faster than muscle grows. Eat about 150 kcal less each day.':'That’s a good pace for building muscle.'}`}

function pgFood(){const w=[...S.weights].sort((a,b)=>a.date<b.date?-1:1),kg=w.length?w[w.length-1].kg:+S.kg||70,lo=Math.round(kg*1.6/5)*5,hi=Math.round(kg*2/5)*5,k=Math.round(kg*33/50)*50;
  const [H,M]=S.time.split(':').map(Number),sh=m=>{const x=(H*60+M+m+1440)%1440;return clock(pad2(Math.floor(x/60))+':'+pad2(x%60))};
  return `<div class="stack"><h1>Food and sleep</h1><section class="card"><h2>${lo}–${hi} g of protein a day</h2><p>That’s 1.6–2 g for each of your ${kg} kg. Split it over 4 meals of about ${Math.round(lo/4/5)*5}–${Math.round(hi/4/5)*5} g.</p><p>Start at about <b>${k+200}–${k+300} kcal</b> a day. That is a rough estimate with a small extra for growth. Your weight trend in Progress tells you if it’s right.</p></section>
  <section class="card"><h2>A training day</h2><table><tr><th>Breakfast</th><td>3 eggs, 2 slices of bread, a glass of milk or yogurt and fruit</td></tr><tr><th>Lunch</th><td>Injera or rice with chicken or lean beef and vegetables, or a big portion of shiro or misir with ayib</td></tr><tr><th>${sh(-90)}</th><td>Snack before training: a banana with bread and peanut butter, or beso</td></tr><tr><th>${sh(0)}</th><td>Train. Sip about half a litre of water</td></tr><tr><th>${sh(105)}</th><td>Dinner: fish, chicken, beef or eggs with potatoes, rice or injera, and salad</td></tr><tr><th>Before bed</th><td>Yogurt, milk or a protein shake if you’re short on protein</td></tr></table></section>
  <section class="card"><h2>Protein per portion</h2><table>${[['Chicken breast, 150 g cooked','45 g'],['Lean beef, 150 g cooked','40 g'],['Tuna, 1 tin drained','25 g'],['3 eggs','19 g'],['Greek yogurt, 200 g','18 g'],['Milk, 500 ml','17 g'],['Soya chunks, 50 g dry','25 g'],['Lentils or beans, 250 g cooked','20 g'],['Tofu, 150 g','18 g'],['Peanuts, 40 g','10 g'],['Protein powder, 1 scoop','20–25 g']].map(([a,b])=>`<tr><td>${a}</td><td class="n">${b}</td></tr>`).join('')}</table><p class="mut sm">Rounded averages. For a plant-based day, combine lentils, beans or soya with injera, rice or bread, and use the higher end of your protein range.</p></section>
  <section class="card"><h2>Water and sleep</h2><ul><li>Drink enough that your urine stays pale yellow, usually 2–3 litres a day. Drink more on football days.</li><li>Sleep 7–9 hours. You train in the evening, so finish coffee by about 2 PM.</li><li>Creatine, 3–5 g a day, is optional. Ask a doctor first if you have kidney problems.</li></ul></section>
  <section class="card"><h2>The research behind the plan</h2><p class="mut sm">Rep ranges, sets and tempo are a coach’s starting point based on these studies, not exact prescriptions.</p>${SOURCES.map(([a,b,c])=>`<details><summary style="font-weight:500">${a}</summary><div><p>${b}</p><a target="_blank" rel="noopener" href="https://pubmed.ncbi.nlm.nih.gov/${c}/">Read the summary on PubMed</a></div></details>`).join('')}</section></div>`}

/* ---------- photos: kept in the phone's own database ---------- */
const idb=(mode,fn)=>new Promise((ok,no)=>{const r=indexedDB.open('ninety',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onerror=()=>no(r.error);r.onsuccess=()=>{const t=r.result.transaction('photos',mode),q=fn(t.objectStore('photos'));t.oncomplete=()=>{ok(q.result);r.result.close()};t.onerror=()=>no(t.error)}});
async function loadPhotos(){for(const i of $$('[data-photo]')){try{const b=await idb('readonly',s=>s.get(i.dataset.photo));if(b)showPhoto(i,b)}catch(e){return}}}
function showPhoto(i,b){const l=i.parentNode;$('img',l)?.remove();const m=new Image();m.alt=i.dataset.photo.replace('-',', ');m.onload=()=>URL.revokeObjectURL(m.src);m.src=URL.createObjectURL(b);l.insertBefore(m,i)}
async function addPhoto(i){const f=i.files[0];if(!f)return;try{const b=await createImageBitmap(f),k=Math.min(1,1200/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));await idb('readwrite',s=>s.put(o,i.dataset.photo));showPhoto(i,o);toast('Photo saved')}catch(e){toast('That photo could not be opened. Try a JPG.')}}

/* ---------- sound ---------- */
let AC=null,lock=null;
function wake(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}loadVoice()}
function beep(f,d=.12,v=.25){if(!S.sound||!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}
// the recorded coach (voice.json, one MP3 per line). If a line or the file is missing, the phone's own voice says it
const VO={map:null,load:null,buf:{},src:[],gen:0};
const vkey=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function loadVoice(){return VO.load=VO.load||fetch('voice.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(m=>{VO.map=m}).catch(()=>{VO.load=null})}
function clip(k){return VO.buf[k]=VO.buf[k]||new Promise((ok,no)=>{const b=atob(VO.map[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);AC.decodeAudioData(u.buffer,ok,no)})}
function hush(){VO.gen++;VO.src.forEach(x=>{try{x.stop()}catch(e){}});VO.src=[];try{speechSynthesis.cancel()}catch(e){}}
function deviceSay(t){try{const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}
async function say(...parts){if(!S.voice)return;hush();const g=VO.gen,text=parts.join('. '),keys=parts.map(vkey);
  if(!VO.map){await Promise.race([loadVoice(),new Promise(k=>setTimeout(k,1500))]);if(g!==VO.gen)return}
  if(!AC||!VO.map||!keys.every(k=>VO.map[k]))return deviceSay(text);
  try{const bufs=await Promise.all(keys.map(clip));if(g!==VO.gen)return;let t=AC.currentTime+.02;
    for(const b of bufs){const n=AC.createBufferSource();n.buffer=b;n.connect(AC.destination);n.start(t);VO.src.push(n);t+=b.duration+.05}}catch(e){if(g===VO.gen)deviceSay(text)}}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
async function keepOn(){try{lock=await navigator.wakeLock.request('screen')}catch(e){}}

/* ---------- workout ---------- */
// L = S.live: {day,date,phase,began,order,i,mode,sets,kg,restEnd,restFor,runAt}. Modes: warm, ready, run, rest, end
let L=null,pf=null,tick=0,last={};
const cur=()=>L.order[L.i],need=id=>L.need[id],doneSets=id=>(L.sets[id]||[]).length;
function startDay(k){if(S.live&&S.live.day!==k&&!confirm('You have a workout in progress. Replace it? Its sets will be lost.'))return;closeSheet();
  if(!S.live||S.live.day!==k){const t=iso(),ph=phaseOn(t<S.start?S.start:t),nd={},kg={};DAYS[k].ex.forEach(id=>{nd[id]=target(id,ph);kg[id]=advise(id,ph).kg});S.live={day:k,date:t,phase:ph.n,began:Date.now(),order:[...DAYS[k].ex],i:0,mode:'warm',sets:{},kg,need:nd};save()}
  resume();if(L.mode==='warm')say('Warm up')}
function resume(){L=S.live;if(!L)return;if(L.mode==='run')L.mode='ready';wake();keepOn();const p=$('#player');p.dataset.day=L.day;p.hidden=false;document.body.style.overflow='hidden';clearFigs();
  p.innerHTML='<div class="in"><div class="ptop"><button class="btn" data-p="exit">Leave</button><div class="mid" id="pMid"></div><button class="btn" data-p="list">List</button></div><div class="stage"><canvas id="pCv"></canvas><div class="count num" id="pCount"></div><div class="cue" id="pCue"></div></div><div class="pbody" id="pBody"></div></div>';
  if(!window.history.state?.p)window.history.pushState({p:1},'');paint();clearInterval(tick);tick=setInterval(beat,100)}
function hidePlayer(){clearInterval(tick);if(pf){pf.active=false;FIGS.delete(pf);pf=null}$('#player').hidden=true;$('#player').innerHTML='';document.body.style.overflow='';try{lock&&lock.release()}catch(e){}lock=null;hush();L=null}
let backing=0;
function leave(){hidePlayer();if(window.history.state?.p&&!backing){backing=1;window.history.back()}go('today')}
addEventListener('popstate',()=>{if(backing){backing=0;if(L)window.history.pushState({p:1},'');return}if(L){hidePlayer();go('today')}});
const stepper=(id,label,v,step,min)=>`<div class="step"><button data-step="${id}" data-by="${-step}" aria-label="Less ${label}">−</button><div><input id="${id}" type="number" inputmode="decimal" min="${min}" step="any" value="${v==null?'':v}" placeholder="–" aria-label="${label}"><span>${label}</span></div><button data-step="${id}" data-by="${step}" aria-label="More ${label}">+</button></div>`;
const kgLabel=e=>e.load==='db'||e.id==='cableFly'?'kg each':'kg';
const dots=id=>`<div class="dots" role="img" aria-label="Set ${Math.min(doneSets(id)+1,need(id))} of ${need(id)}">${[...Array(Math.max(need(id),doneSets(id)))].map((_,i)=>`<i class="${i<doneSets(id)?'d':i===doneSets(id)?'c':''}"></i>`).join('')}</div>`;
function paint(){
  const b=$('#pBody'),id=cur(),e=EX[id],ph=PHASES[L.phase-1];last={};
  $('#pCue').innerHTML='';$('#pCount').innerHTML='';
  if(E3){if(!pf)pf=new View3D($('#pCv'),L.mode==='rest'&&L.next?L.next:id);else pf.set(L.mode==='rest'&&L.next?L.next:id);if(pf.t0>performance.now())pf.t0=performance.now()}
  if(L.mode==='warm'){b.innerHTML=`<h2>Warm up first, about 8 minutes</h2><ol>${DAYS[L.day].warm.map(x=>`<li>${x}</li>`).join('')}</ol><button class="btn go full" data-p="ready">I’m warm</button>`}
  else if(L.mode==='ready'){const n=doneSets(id),a=advise(id,ph);
    b.innerHTML=`<div><h2>${e.name}</h2><p class="mut">Set ${n+1} of ${need(id)}: ${e.reps.join('–')} reps${e.sides>1?' each side':''}, stop with ${ph.rir} left</p></div>${dots(id)}${n?'':`<p class="sm">${a.why}${e.warm?` First do ${e.warm} lighter set${e.warm>1?'s':''}: ${['50% × 8','70% × 5','85% × 3'].slice(0,e.warm).join(', ')}.`:''}</p>`}
    ${stepper('kg',kgLabel(e),L.kg[id],e.step,0)}<button class="btn go full" data-p="run">Start set ${n+1}</button><div class="row sp"><button class="btn text" data-p="how">How to do it</button><button class="btn text" data-p="skipset">Log without pacing</button><button class="btn text" data-p="later">Do it later</button></div>`}
  else if(L.mode==='run'){b.innerHTML=`<div><h2>${e.name}</h2><p class="mut">${L.kg[id]?L.kg[id]+' '+kgLabel(e)+', ':''}${e.reps.join('–')} reps${e.sides>1?' each side':''}. Follow the pace and stop with ${ph.rir} left.</p></div><button class="btn go full" data-p="done">Set finished</button>`}
  else if(L.mode==='rest'){const s=lastSet();const nx=L.next?EX[L.next]:null;
    b.innerHTML=`<div class="rest"><div><p class="mut">${nx?'Next: '+nx.name:`Rest, then set ${doneSets(id)+1} of ${need(id)}`}</p><div class="num" id="rT" role="timer"></div></div><div class="row"><button class="btn" data-p="plus">+30 s</button><button class="btn go" data-p="skip">Go</button></div></div>
    <p class="mut sm">Set ${L.lastN} of ${EX[L.lastId].name}. Correct it if needed, it saves by itself.</p><div class="grid2">${stepper('sKg',kgLabel(EX[L.lastId]),s.kg,EX[L.lastId].step,0)}${stepper('sReps',EX[L.lastId].sides>1?'reps each side':'reps',s.reps,1,0)}</div><div><p class="sm mut" style="margin-bottom:6px">How many more could you have done?</p><div class="rirs">${[0,1,2,3,4].map(r=>`<button class="chip" data-rir="${r}" aria-pressed="${s.rir===r}">${r===4?'4+':r}</button>`).join('')}</div></div>`}
  else if(L.mode==='end'){if(pf){pf.active=false}const recs=DAYS[L.day].ex.filter(x=>{const o=bestSet(x),m=Math.max(0,...(L.sets[x]||[]).filter(s=>s.kg>0&&s.reps>0).map(e1rm));return o&&m>e1rm(o)+.01});
    b.style.maxHeight='none';b.innerHTML=`<h1>Workout done</h1><p>${summary({sets:L.sets,secs:L.endSecs})}</p>${recs.length?`<p><b>Stronger than ever on:</b> ${recs.map(x=>EX[x].name.toLowerCase()).join(', ')}.</p>`:''}<div><h3>Stretch for 3 minutes</h3><ul>${DAYS[L.day].cool.map(x=>`<li>${x}</li>`).join('')}</ul></div><div><p style="margin-bottom:6px">How recovered did you feel today?</p><div class="chips">${[['good','Good'],['ok','A bit tired'],['bad','Very tired']].map(([k,n])=>`<button class="chip" data-feel="${k}" aria-pressed="${L.feel===k}">${n}</button>`).join('')}</div></div><label class="field">Notes<textarea id="pNote" rows="2">${esc(L.note)}</textarea></label><button class="btn go full" data-p="save">Save workout</button>`}
  if(L.mode!=='end'&&pf)pf.active=true;$('.stage').hidden=L.mode==='end';b.scrollTop=0;beat()}
const lastSet=()=>L.sets[L.lastId][L.lastN-1];
function finishSet(reps){const id=cur(),e=EX[id],ph=PHASES[L.phase-1];(L.sets[id]=L.sets[id]||[]).push({kg:L.kg[id]||null,reps:Math.max(0,reps),rir:ph.rir});L.lastId=id;L.lastN=doneSets(id);
  const more=doneSets(id)<need(id);L.next=null;let rest=e.rest;
  if(!more){const j=nextIndex();if(j<0){L.next=null;L.mode='rest';L.finalSet=true;L.restEnd=Date.now()+20000;save();paint();return}L.next=L.order[j];L.nextI=j;rest=Math.max(75,Math.min(120,e.rest))}
  L.finalSet=false;L.mode='rest';L.restEnd=Date.now()+rest*1000;buzz(80);save();paint();say('Rest')}
function nextIndex(){for(let s=1;s<=L.order.length;s++){const j=(L.i+s)%L.order.length;if(doneSets(L.order[j])<need(L.order[j]))return j}return -1}
function endRest(){if(L.finalSet){return finishAll()}if(L.next){L.i=L.nextI;L.next=null}L.mode='ready';save();paint()}
function finishAll(){say('Workout done');L.mode='end';L.endSecs=Math.min(4*3600,(Date.now()-L.began)/1000);save();paint()}
// what the runner sees and hears every tenth of a second
function beat(){
  if(!L)return;const now=Date.now(),done=L.order.reduce((a,id)=>a+Math.min(doneSets(id),need(id)),0),all=L.order.reduce((a,id)=>a+need(id),0);
  const mid=$('#pMid');if(mid)mid.textContent=L.mode==='end'?'Finished':`${done} of ${all} sets, ${Math.floor((now-L.began)/60000)} min`;
  if(L.mode==='run'){const id=cur(),e=EX[id],t=(performance.now()-L.runAt)/1000;
    if(t<0){const c=Math.ceil(-t);if(last.c!==c){last.c=c;$('#pCount').innerHTML=c+'<small>get ready</small>';if(c<=3)beep(520)}return}
    const a=View3D.prototype.at.call({ex:e,t0:L.runAt},performance.now()),lab=e.l[a.part],s=Math.ceil(a.left-.001);
    if(last.part!==a.part||last.rep!==a.rep){if(last.part!==a.part)beep(a.part===2?780:a.part===0?390:560,.1,.2);last.part=a.part}
    if(last.rep!==a.rep){last.rep=a.rep;$('#pCount').innerHTML=(a.rep+1)+`<small>${a.rep+1>e.reps[1]?'past the target':'rep'}</small>`;if(a.rep)say(a.rep===e.reps[1]&&e.sides>1?'Other side next':String(a.rep))}
    if(last.lab!==lab+s){last.lab=lab+s;$('#pCue').innerHTML=lab?`<b>${lab} ${s}</b>`:''}}
  if(L.mode==='rest'){const left=(L.restEnd-now)/1000,s=Math.ceil(left),r=$('#rT');if(r&&last.r!==s){last.r=s;r.textContent=mmss(left);if(s===10&&!L.finalSet)L.next?say('10 seconds','Next',EX[L.next].name):doneSets(cur())===need(cur())-1?say('10 seconds','Last set'):say('10 seconds');if(s<=3&&s>0)beep(520);if(left<=0&&!last.over){last.over=1;beep(880,.4);buzz([200,100,200]);if(!document.activeElement||!/^s(Kg|Reps)$/.test(document.activeElement.id))endRest()}}}
}
function keepSet(){const s=lastSet(),k=parseFloat($('#sKg').value),r=parseInt($('#sReps').value,10);if(k>=0&&k<=600){s.kg=k||null;L.kg[L.lastId]=k||null}if(r>=0&&r<=60)s.reps=r;else if(r>60)$('#sReps').value=s.reps;save()}
const P={exit(){save();leave();toast('Your sets are saved')},ready(){L.mode='ready';L.began=L.began||Date.now();save();paint()},
  run(){const id=cur();takeKg();wake();L.mode='run';L.runAt=performance.now()+5000;paint();if(pf)pf.t0=L.runAt;save();doneSets(id)?say('Get ready'):say(EX[id].name,'Get ready')},
  done(){const e=EX[cur()],t=performance.now()-L.runAt,rep=e.tempo.reduce((a,b)=>a+b,0)*1000;let n=t<0?0:Math.round(t/rep);if(e.sides>1)n=Math.round(n/2);if(!n){L.mode='ready';return paint()}finishSet(Math.min(n,60))},
  skipset(){takeKg();finishSet(EX[cur()].reps[0])},skip(){endRest()},plus(){L.restEnd=Math.max(Date.now(),L.restEnd)+30000;last.over=0;save();beat()},
  later(){const j=nextIndex();if(j<0||j===L.i)return toast('This is the last exercise');const id=L.order.splice(L.i,1)[0];L.order.push(id);if(L.i>=L.order.length)L.i=0;while(doneSets(cur())>=need(cur()))L.i=(L.i+1)%L.order.length;save();paint();toast(EX[id].name+' moved to the end')},
  how(){openMove(cur())},
  list(){openSheet(`<div class="row sp"><h2>${DAYS[L.day].title}</h2><button class="btn" data-close>Close</button></div><ul class="list">${L.order.map((id,i)=>`<li><button class="item" data-jump="${i}"><span><b>${EX[id].name}</b></span><span class="r">${doneSets(id)} of ${need(id)} sets</span></button></li>`).join('')}</ul><div class="chips"><button class="chip" data-tog="sound" aria-pressed="${S.sound}">Beeps</button><button class="chip" data-tog="voice" aria-pressed="${S.voice}">Voice</button></div><button class="btn full" data-p="stop">Finish the workout now</button>`,L.day)},
  stop(){closeSheet();if(!Object.values(L.sets).flat().length){S.live=null;save();leave();return}finishAll()},
  save(){L.note=$('#pNote').value.trim();S.log.push({id:Date.now(),date:L.date,day:L.day,phase:L.phase,secs:Math.round(L.endSecs),sets:L.sets,feel:L.feel||'ok',note:L.note});S.live=null;save();leave();toast('Workout saved')}};
function takeKg(){const i=$('#kg');if(i){const v=parseFloat(i.value);L.kg[cur()]=v>0&&v<=600?v:null}}

/* ---------- forms and clicks ---------- */
function openCheck(c){const b=S.body[c]||{};openSheet(`<form id="cform" data-c="${c}" class="stack"><div class="row sp"><h2>Day ${c} check-in</h2><button type="button" class="btn" data-close>Close</button></div><div class="grid2">${MEASURES.map(([k,n,u])=>`<label class="field">${n} (${u})<input type="number" inputmode="decimal" step="0.1" min="10" max="250" name="${k}" value="${b[k]||''}"></label>`).join('')}</div>${c>1?reviewText(c):''}<button class="btn go full">Save</button></form>`)}
function reviewText(c){const e=dateOf(c),p=planned().filter(d=>d<=e),d=p.filter(x=>doneKey(x,keyOn(x))).length,f=S.log.filter(l=>l.date<=e).slice(-12),bad=f.filter(l=>l.feel==='bad').length;return `<div><p><b>Consistency:</b> ${d} of ${p.length} workouts.</p><p><b>Recovery:</b> ${bad} of your last ${f.length} workouts felt very tired.</p><label class="field">Food: how many days a week did you reach your protein?<select name="protein">${['0–2','3–4','5–6','7'].map(x=>`<option ${S.body[c]&&S.body[c].protein===x?'selected':''}>${x}</option>`).join('')}</select></label></div>`}
function openLog(id){const l=S.log.find(x=>x.id===id);openSheet(`<div class="row sp"><h2>${DAYS[l.day].title}</h2><button class="btn" data-close>Close</button></div><p class="mut">${nice(l.date)}. ${summary(l)}</p><table>${Object.keys(l.sets).map(x=>`<tr><td>${EX[x].name}</td><td>${l.sets[x].map((s,i)=>`<button class="chip" style="margin:2px" data-fix="${id}|${x}|${i}">${s.kg||'–'} × ${s.reps}</button>`).join('')}</td></tr>`).join('')}</table><p class="mut sm">Tap a set to correct it.</p>${l.note?`<p>${esc(l.note)}</p>`:''}<button class="btn text" data-del="${id}">Delete this workout</button>`,l.day)}
function addWeight(d,kg){S.weights=S.weights.filter(w=>w.date!==d);S.weights.push({date:d,kg})}
document.addEventListener('submit',ev=>{ev.preventDefault();const f=ev.target,v=Object.fromEntries(new FormData(f));
  if(f.id==='setup'){Object.assign(S,{start:v.start,time:v.time,height:+v.height||'',kg:+v.kg});addWeight(iso()<v.start?iso():v.start,+v.kg);save();navigator.storage?.persist?.();go('today')}
  if(f.id==='wform'){addWeight(iso(),+$('input',f).value);save();go('progress',true);toast('Weight saved')}
  if(f.id==='cform'){const c=f.dataset.c,o={};for(const k in v)if(v[k])o[k]=k==='protein'?v[k]:+v[k];S.body[c]=o;if(o.kg)addWeight(dayNo()<1?iso():c==1?S.start:iso()<dateOf(+c)?iso():dateOf(+c),o.kg);save();closeSheet();go(tab,true);toast('Check-in saved')}
  if(f.id==='fform'){const [id,x,i]=f.dataset.k.split('|'),s=S.log.find(l=>l.id==id).sets[x][i];s.kg=+v.kg||null;s.reps=+v.reps;save();openLog(+id)}});
document.addEventListener('click',ev=>{const t=ev.target.closest('button,[data-close]');if(ev.target.id==='sheet')return closeSheet();if(!t)return;const d=t.dataset;
  if(d.tab)go(d.tab);else if('close' in d)closeSheet();else if(d.move)openMove(d.move);else if(d.start)startDay(d.start);else if(d.dayOpen)openDay(d.dayOpen);else if(d.check)openCheck(+d.check);else if(d.log)openLog(+d.log);
  else if(d.fix){const [id,x,i]=d.fix.split('|'),s=S.log.find(l=>l.id==id).sets[x][i];openSheet(`<form id="fform" data-k="${d.fix}" class="stack"><h2>${EX[x].name}, set ${+i+1}</h2><div class="grid2"><label class="field">kg<input type="number" name="kg" step="any" min="0" max="600" inputmode="decimal" value="${s.kg||''}"></label><label class="field">Reps<input type="number" name="reps" min="0" max="60" inputmode="numeric" value="${s.reps}" required></label></div><button class="btn go full">Save</button></form>`)}
  else if(d.del){if(confirm('Delete this workout? You can’t undo this.')){S.log=S.log.filter(l=>l.id!=d.del);save();closeSheet();go('progress',true)}}
  else if(d.act==='resume')resume();else if(d.act==='again'){if(confirm('Start a new 90 days today? Your history stays.')){S.start=iso();S.body={};save();go('today')}}
  else if(d.act==='backup'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='ninety-backup-'+iso()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}
  else if(d.tog){S[d.tog]=!S[d.tog];t.setAttribute('aria-pressed',S[d.tog]);save();if(d.tog==='voice')S.voice?say('Voice on'):hush()}
  else if(d.p&&L)P[d.p]();
  else if(d.jump&&L){const i=+d.jump;closeSheet();if(L.mode==='rest'&&$('#sKg'))keepSet();if(doneSets(L.order[i])>=need(L.order[i]))L.need[L.order[i]]++;L.i=i;L.next=null;L.finalSet=false;L.mode='ready';save();paint()}
  else if(d.rir&&L){lastSet().rir=+d.rir;save();$$('.rirs .chip').forEach(c=>c.setAttribute('aria-pressed',c===t))}
  else if(d.feel&&L){L.feel=d.feel;save();$$('[data-feel]').forEach(c=>c.setAttribute('aria-pressed',c===t))}
  else if(d.step){const i=$('#'+d.step),b=+d.by,v=parseFloat(i.value);i.value=Math.max(0,r1((isNaN(v)?0:v)+b));i.dispatchEvent(new Event('input',{bubbles:true}))}});
document.addEventListener('input',ev=>{const i=ev.target;if(!L)return;if(i.id==='kg'){takeKg();save()}if(i.id==='sKg'||i.id==='sReps')keepSet()});
document.addEventListener('focusout',ev=>{if(L&&L.mode==='rest'&&/^s(Kg|Reps)$/.test(ev.target.id)&&last.over)setTimeout(()=>{if(L&&L.mode==='rest'&&!/^s(Kg|Reps)$/.test(document.activeElement.id))endRest()},400)});
document.addEventListener('change',async ev=>{const i=ev.target;if(i.id==='lift'){lift=i.value;go('progress',true)}if(i.dataset.photo)addPhoto(i);if(i.dataset.set&&i.value){S[i.dataset.set]=i.value;save();toast('Saved')}
  if('restore' in i.dataset&&i.files[0]){try{const o=JSON.parse(await i.files[0].text());if(!o||o.v!==1||!Array.isArray(o.log)||!/^\d{4}-\d\d-\d\d$/.test(o.start)||!Array.isArray(o.weights))throw 0;if(!S.log.length||confirm('Replace everything on this phone with the backup?')){S={...DEF,...o};save();go('today');toast('Backup restored')}}catch(e){toast('That file is not a backup from this app')}i.value=''}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')closeSheet()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(L){keepOn();wake()}else if($('#sheet').hidden&&shown!==iso()){shown=iso();go(tab)}});
let shown=iso();
go('today');if(S.voice)loadVoice();if(!E3)document.body.classList.add('no3d');
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.search==='?sw'))navigator.serviceWorker.register('sw.js');
// with the keyboard open, the first tap on a button would only close the keyboard: let the tap count
for(const t of ['pointerdown','mousedown'])document.addEventListener(t,e=>{if(e.target.closest('#player button')&&document.activeElement?.matches('#player input,#player textarea'))e.preventDefault()});
