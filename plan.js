// The 90-day program: week, phases, sets, timing and progression rules.
const DAYS={
  sun:{key:'sun',dow:0,name:'Sunday',title:'Push + calves',ex:['benchPress','inclinePress','cableFly','latRaise','ropeDown','standCalf'],
    warm:['5 minutes on the bike or rower','10 arm circles each way','10 slow push-ups','15 bodyweight calf raises'],cool:['Doorway chest stretch, 30 seconds each side','Calf stretch on a step, 30 seconds each leg']},
  mon:{key:'mon',dow:1,name:'Monday',title:'Pull + biceps',ex:['pulldown','chestRow','cableRow','inclineCurl','preacherCurl','hammerCurl'],
    warm:['5 minutes on the rower','10 arm circles each way','10 shoulder blade squeezes hanging from a bar','10 very light curls'],cool:['Lat stretch holding a rack, 30 seconds each side','Biceps stretch on a wall, 30 seconds each arm']},
  thu:{key:'thu',dow:4,name:'Thursday',title:'Shoulders + arms',ex:['shoulderPress','latRaise','barCurl','overheadExt','rearDelt','reverseGrip'],
    warm:['5 minutes on the bike or rower','10 arm circles each way','15 light band or cable pull-aparts','10 wall slides'],cool:['Cross-body shoulder stretch, 30 seconds each arm','Overhead triceps stretch, 30 seconds each arm']},
  fri:{key:'fri',dow:5,name:'Friday',title:'Legs + calves + core',ex:['legPress','romanian','legCurl','legExt','seatedCalf','cableCrunch','sideHold'],
    warm:['5 minutes on the bike','10 bodyweight squats','10 hip hinges with your hands on your hips','10 leg swings each side'],cool:['Hamstring stretch, 30 seconds each leg','Hip-flexor stretch, 30 seconds each side']}
};
const REST={
  2:{title:'Football',text:'30–60 minutes of casual football. Warm up for 5–10 minutes, and drink water before and after. It’s good for your heart, but it doesn’t replace leg training.'},
  3:{title:'Recovery',text:'No gym today. Walk 20–30 minutes if your legs feel heavy after football, and eat your full protein.'},
  6:{title:'Complete rest',text:'No training. Sleep and food are what turn this week’s work into muscle.'}
};
const PHASES=[
  {n:1,from:1,to:14,name:'Re-entry',rir:3,goal:'Learn the movements and let your joints and muscles get used to lifting again.',load:'Light to moderate. Finish each set with about 3 good reps left.',watch:'Soreness that lasts more than 3 days, and joints that ache.',expect:'Weights climb quickly now, because you’re regaining old strength and skill.'},
  {n:2,from:15,to:42,name:'Build',rir:2,goal:'Full training volume. Add reps first, then weight.',load:'Moderate to hard. About 2 reps left on most sets.',watch:'Your reps from week to week, your sleep, and how your legs feel after football.',expect:'A rep or a small weight increase on most exercises every 1–2 weeks.'},
  {n:3,from:43,to:49,name:'Deload',rir:4,goal:'One easy week so tired joints and muscles can recover.',load:'Half the sets at about 85% of your weight. Every set should feel easy.',watch:'You should finish the week wanting to train harder.',expect:'No records. Studies suggest you won’t lose muscle from an easy week.'},
  {n:4,from:50,to:77,name:'Grow',rir:2,goal:'One extra set for biceps, side delts and calves, but only if you’re recovering well.',load:'Hard. 1–2 reps left. The last set of an isolation exercise can go a little closer.',watch:'Your recovery rating after each workout. Two bad ratings out of four removes the extra sets.',expect:'Slower, steady progress. This is the hardest block.'},
  {n:5,from:78,to:90,name:'Finish',rir:1,goal:'Hold your gains and see what changed.',load:'Hard, with 1–2 reps left and normal volume. No all-out max attempts.',watch:'Clean technique when you compare against your first weeks.',expect:'Compare your best sets, measurements and photos with day 1.'}
];
const BASE={benchPress:3,inclinePress:3,cableFly:2,latRaise:3,ropeDown:2,standCalf:4,pulldown:3,chestRow:3,cableRow:2,inclineCurl:3,preacherCurl:3,hammerCurl:2,shoulderPress:3,barCurl:3,overheadExt:3,rearDelt:3,reverseGrip:2,legPress:3,romanian:3,legCurl:3,legExt:2,seatedCalf:4,cableCrunch:3,sideHold:2};
const START={standCalf:3,seatedCalf:3};
const EXTRA=['latRaise','barCurl','inclineCurl','standCalf','seatedCalf'];
const phaseAt=d=>PHASES.find(p=>d<=p.to)||PHASES[4];
function setsFor(id,ph,extra=true){const b=BASE[id];return ph.n===1?Math.min(b,START[id]||2):ph.n===3?Math.ceil(b/2):ph.n===4&&extra&&EXTRA.includes(id)?b+1:b}
const WARM_SET=75;                                   // seconds: one lighter set plus a short pause
function timing(id,sets){
  const e=EX[id],rep=e.tempo.reduce((a,b)=>a+b,0),reps=e.reps[1],set=rep*reps*e.sides,work=set*sets,rest=e.rest*(sets-1),warm=e.warm*WARM_SET;
  return {rep,reps,set,work,rest,setup:e.setup,warm,total:work+rest,all:work+rest+e.setup+warm};
}
const WARMUP=8*60,COOL=3*60;
const sessionSecs=(day,ph,extra)=>WARMUP+COOL+DAYS[day].ex.reduce((a,id)=>a+timing(id,setsFor(id,ph,extra)).all,0);
// weekly sets per muscle: direct work, and work where the muscle only helps
const VOLUME=[
  ['Biceps','inclineCurl preacherCurl barCurl hammerCurl','pulldown chestRow cableRow',1],['Side delts','latRaise latRaise','shoulderPress',1],['Rear delts','rearDelt','chestRow cableRow',1],['Front delts','shoulderPress','benchPress inclinePress',1],['Calves','standCalf seatedCalf','',1],
  ['Chest','benchPress inclinePress cableFly',''],['Back','pulldown chestRow cableRow',''],['Triceps','ropeDown overheadExt','benchPress inclinePress shoulderPress'],['Quads','legPress legExt',''],['Hamstrings','romanian legCurl',''],['Glutes','romanian legPress',''],['Forearms','reverseGrip hammerCurl','romanian barCurl pulldown'],['Abs and obliques','cableCrunch sideHold','']
];
const volume=(ph,extra)=>VOLUME.map(([m,d,i,pri])=>{const n=s=>s?s.split(' ').reduce((a,id)=>a+setsFor(id,ph,extra),0):0;return {m,direct:n(d),help:n(i),pri:!!pri}});
const ANATOMY=[
  ['Biceps and elbow flexors',[['Biceps, long head','Outer part, forms most of the peak. Stretched when your arm is behind your body, as in the incline curl.'],['Biceps, short head','Inner part, adds width. Works in every curl with palms up.'],['Brachialis','Lies under the biceps and pushes it up. Works in every curl, and more than the biceps in the preacher curl.'],['Brachioradialis','Top of the forearm. Works most with a neutral or overhand grip.']]],
  ['Shoulders',[['Front delt','Lifts your arm forward. Already busy in every press.'],['Side delt','Lifts your arm out to the side. The key to looking wider.'],['Rear delt','Pulls your arm back. Makes the shoulder round from the side.']]],
  ['Calves',[['Gastrocnemius','The visible two-headed muscle. It crosses the knee, so it needs straight-knee raises.'],['Soleus','A wide muscle underneath. Does most of the work when your knees are bent.']]],
  ['Chest',[['Upper (clavicular)','Works more when you press at an incline.'],['Middle (sternocostal)','The largest part. Flat presses and flys.'],['Lower (costal)','Works more when your arms move down and in, as in the high-to-low fly.']]],
  ['Back',[['Lats','Pull your upper arm down and back. Give width.'],['Teres major','Helps the lats from the outer edge of the shoulder blade.'],['Traps','Upper lifts, middle pulls back and lower pulls down the shoulder blade.'],['Rhomboids','Pull the shoulder blades together in rows.'],['Spinal erectors','Keep your back straight in deadlifts and rows.']]],
  ['Triceps',[['Long head','Largest part. Crosses the shoulder, so it’s stretched with your arms overhead.'],['Lateral head','The outer horseshoe. Works in all pressing and pushdowns.'],['Medial head','Lies deep, near the elbow. Works in every extension.']]],
  ['Legs',[['Quads','Three vastus muscles straighten the knee. The rectus femoris also crosses the hip, so the leg extension adds what the leg press misses.'],['Hamstrings','Bend the knee and extend the hip, so they need both a curl and a hinge.'],['Glutes','Gluteus maximus drives the hips. Medius and minimus keep the pelvis level and move the leg outward.'],['Adductors','Inner thigh. Help in a deep leg press.'],['Abductors','Outer hip. They steady you in football and while standing.']]],
  ['Forearms',[['Wrist flexors and grip','Worked by holding dumbbells, cables and bars.'],['Wrist extensors','Worked by the reverse curl.']]],
  ['Core',[['Rectus abdominis','Curls the ribs towards the hips.'],['Obliques','Turn the trunk and stop it turning.'],['Transverse abdominis','A deep belt that braces your trunk.']]]
];
const SOURCES=[
  ['American College of Sports Medicine position stand on resistance training (2026)','137 reviews. Supports 10 or more weekly sets for growth. Training to failure and time under tension didn’t reliably change results.','41843416'],
  ['Pelland and colleagues, training dose-response (2026)','67 studies. More weekly sets grew more muscle, with smaller gains from each extra set. Counting helping sets as half fitted the data best.','41343037'],
  ['Refalo and colleagues, how close to failure (2023)','Review of studies comparing sets taken to failure with sets stopped earlier.','36334240'],
  ['Singer and colleagues, rest between sets (2024)','9 studies. A small benefit from resting more than 60 seconds, with no clear extra gain beyond 90.','39205815'],
  ['Schoenfeld and colleagues, rep speed (2015)','Review of how long each rep lasts and muscle growth.','25601394'],
  ['Kobayashi and colleagues, incline or preacher curls (2026)','12 weeks. Incline curls grew the biceps slightly more, and preacher curls grew the brachialis and brachioradialis more.','42829982'],
  ['Kinoshita and colleagues, standing or seated calf raises (2023)','12 weeks. Standing raises grew the gastrocnemius far more. The soleus grew about the same.','38156065'],
  ['Maeo and colleagues, overhead triceps work (2023)','Overhead extensions grew the triceps more than extensions with the arms down.','35819335'],
  ['Maeo and colleagues, seated or lying leg curls (2021)','Seated curls, at a longer muscle length, grew the hamstrings more.','33009197'],
  ['Coleman and colleagues, one-week break (2024)','9 weeks. A week off in the middle didn’t reduce muscle growth, but strength gains were smaller.','38274324'],
  ['Morton and colleagues, protein (2018)','Meta-analysis. The benefit of extra protein levelled off at about 1.6 g per kg a day, possibly up to 2.2.','28698222']
];
