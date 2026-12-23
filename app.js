const $ = (id) => document.getElementById(id);
$('year').textContent = new Date().getFullYear();

// Mobile navigation
const nav = document.querySelector('.main-nav');
$('menuToggle').addEventListener('click', () => nav.classList.toggle('open'));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => nav.classList.remove('open')));

// Motion experiment
const velocity = $('velocity');
const acceleration = $('acceleration');
let motionTimer;
function updateMotionLabels() {
  $('velocityOut').textContent = velocity.value + ' m/s';
  $('accelOut').textContent = acceleration.value + ' m/s²';
}
function resetMotion() {
  clearTimeout(motionTimer);
  $('movingBall').style.left = '0%';
  $('positionLabel').textContent = '0.0 m';
}
velocity.addEventListener('input', updateMotionLabels);
acceleration.addEventListener('input', updateMotionLabels);
$('runMotion').addEventListener('click', () => {
  resetMotion();
  const u = Number(velocity.value), a = Number(acceleration.value), t = 4;
  const s = Math.max(0, u * t + .5 * a * t * t);
  const position = Math.min(40, s);
  requestAnimationFrame(() => {
    $('movingBall').style.left = (position / 40 * 100) + '%';
    $('positionLabel').textContent = s.toFixed(2) + ' m';
  });
});
$('resetMotion').addEventListener('click', resetMotion);

// Lab tabs
const tabConfig = {
  motion: {title:'Uniform acceleration',stage:'motionStage',controls:'motionControls',number:'01'},
  ohm: {title:"Ohm's law circuit",stage:'ohmStage',controls:'ohmControls',number:'02'},
  resistor: {title:'Decode a resistor',stage:'resistorStage',controls:'resistorControls',number:'03'}
};
document.querySelectorAll('.lab-tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.lab-tab').forEach(item => item.classList.toggle('active', item === tab));
  const config = tabConfig[tab.dataset.tab];
  $('experimentTitle').textContent = config.title;
  Object.values(tabConfig).forEach(item => {
    $(item.stage).classList.add('hidden');
    $(item.controls).classList.add('hidden');
  });
  $(config.stage).classList.remove('hidden');
  $(config.controls).classList.remove('hidden');
  $('experimentTitle').parentElement.querySelector('.workspace-kicker').textContent = 'EXPERIMENT ' + config.number;
}));

// Ohm's law live model
function updateCircuit() {
  const v = Number($('voltage').value), r = Number($('resistance').value);
  const current = v / r;
  $('voltageOut').textContent = v + ' V';
  $('resistanceOut').textContent = r + ' Ω';
  $('currentLabel').textContent = current.toFixed(2) + ' A';
  $('ohmResult').textContent = current.toFixed(3) + ' A';
  $('lamp').classList.toggle('on', current >= .25);
}
$('voltage').addEventListener('input', updateCircuit);
$('resistance').addEventListener('input', updateCircuit);
updateCircuit();

// Interactive resistor builder — 4-band and 5-band IEC 60062 decoding.
const resistorColors=[
{id:'black',name:'Black',digit:0,hex:'#25282d',mult:1,tolerance:null},{id:'brown',name:'Brown',digit:1,hex:'#87502d',mult:10,tolerance:1},{id:'red',name:'Red',digit:2,hex:'#d94b43',mult:100,tolerance:2},{id:'orange',name:'Orange',digit:3,hex:'#e98b35',mult:1000,tolerance:null},{id:'yellow',name:'Yellow',digit:4,hex:'#e8ca43',mult:10000,tolerance:null},{id:'green',name:'Green',digit:5,hex:'#4b9b65',mult:100000,tolerance:.5},{id:'blue',name:'Blue',digit:6,hex:'#477fc3',mult:1000000,tolerance:.25},{id:'violet',name:'Violet',digit:7,hex:'#8c64b4',mult:10000000,tolerance:.1},{id:'grey',name:'Grey',digit:8,hex:'#9299a2',mult:100000000,tolerance:.05},{id:'white',name:'White',digit:9,hex:'#f4f1e8',mult:1000000000,tolerance:null},{id:'gold',name:'Gold',digit:null,hex:'#c5a348',mult:.1,tolerance:5},{id:'silver',name:'Silver',digit:null,hex:'#b6bdc6',mult:.01,tolerance:10}
];
const resistorDefaults={4:['brown','black','red','gold'],5:['brown','black','black','red','brown']};
const resistorState={count:4,selected:0,bands:[...resistorDefaults[4]]};
const resistorRoles=()=>resistorState.count===4?['1st digit','2nd digit','Multiplier','Tolerance']:['1st digit','2nd digit','3rd digit','Multiplier','Tolerance'];
const colorById=id=>resistorColors.find(color=>color.id===id)||null;
function resistorAllowedColors(index){if(index<resistorState.count-2)return resistorColors.filter(color=>color.digit!==null&&(index!==0||color.id!=='black'));if(index===resistorState.count-2)return resistorColors;return resistorColors.filter(color=>color.tolerance!==null);}
function resistorFormat(value){
 if(!Number.isFinite(value))return '—';if(value===0)return '0 Ω';
 const units=[{limit:1e9,scale:1e9,suffix:' GΩ'},{limit:1e6,scale:1e6,suffix:' MΩ'},{limit:1e3,scale:1e3,suffix:' kΩ'}];
 const unit=units.find(item=>value>=item.limit);if(unit)return Number((value/unit.scale).toPrecision(4)).toString()+unit.suffix;
 if(value<1)return Number((value*1000).toPrecision(4)).toString()+' mΩ';return Number(value.toPrecision(4)).toLocaleString()+' Ω';
}
function calculateResistor(){
 const colors=resistorState.bands.map(colorById);if(colors.some(color=>!color))return null;
 const digits=colors.slice(0,resistorState.count-2);if(digits.some(color=>color.digit===null))return null;
 const multiplier=colors[resistorState.count-2],tolerance=colors[resistorState.count-1];
 if(multiplier.mult===undefined||tolerance.tolerance===null)return null;
 return {ohms:Number(digits.map(color=>color.digit).join(''))*multiplier.mult,tolerance:tolerance.tolerance};
}
function renderResistorBuilder(){
 const roles=resistorRoles(),body=$('resistorBody');body.replaceChildren();
 resistorState.bands.forEach((id,index)=>{
  const color=colorById(id),band=document.createElement('button');band.type='button';
  band.className='resistor-band'+(index===resistorState.selected?' selected':'')+(!color?' empty':'');
  band.style.background=color?color.hex:'transparent';band.title=(color?color.name:'Empty')+' — '+roles[index];
  band.setAttribute('aria-label','Select '+roles[index]+', '+(color?color.name:'empty'));band.setAttribute('aria-pressed',String(index===resistorState.selected));
  band.addEventListener('click',()=>{resistorState.selected=index;renderResistorBuilder();});body.appendChild(band);
 });
 $('bandCountLabel').textContent=resistorState.count+' BAND';$('bandSlots').replaceChildren();
 roles.forEach((role,index)=>{
  const color=colorById(resistorState.bands[index]),slot=document.createElement('button');slot.type='button';slot.className='band-slot'+(index===resistorState.selected?' active':'');
  slot.setAttribute('aria-pressed',String(index===resistorState.selected));
  const swatch=document.createElement('i');swatch.className='slot-swatch';swatch.style.background=color?color.hex:'repeating-linear-gradient(135deg,#8a7657 0 3px,#d5bd93 3px 6px)';
  const name=document.createElement('span');name.className='slot-name';name.textContent=color?color.name:'Empty';
  const label=document.createElement('span');label.className='slot-role';label.textContent=role;slot.append(swatch,name,label);
  slot.addEventListener('click',()=>{resistorState.selected=index;renderResistorBuilder();});$('bandSlots').appendChild(slot);
 });
 $('selectedBandLabel').textContent='EDITING '+roles[resistorState.selected].toUpperCase();$('colorPalette').replaceChildren();
 resistorAllowedColors(resistorState.selected).forEach(color=>{
  const choice=document.createElement('button');choice.type='button';choice.className='color-choice'+(resistorState.bands[resistorState.selected]===color.id?' current':'');
  const swatch=document.createElement('i');swatch.style.background=color.hex;const name=document.createElement('span');name.textContent=color.name;choice.append(swatch,name);
  choice.addEventListener('click',()=>{resistorState.bands[resistorState.selected]=color.id;renderResistorBuilder();});$('colorPalette').appendChild(choice);
 });
 const result=calculateResistor();
 if(result){const delta=result.ohms*result.tolerance/100;$('resistorResult').textContent=resistorFormat(result.ohms)+' ±'+result.tolerance+'%';$('resistorPreviewValue').textContent=resistorFormat(result.ohms);$('resistorRange').textContent=resistorFormat(result.ohms-delta)+' – '+resistorFormat(result.ohms+delta)+' · ±'+result.tolerance+'%';}
 else{$('resistorResult').textContent='Incomplete colour code';$('resistorPreviewValue').textContent='Incomplete';$('resistorRange').textContent='Choose a colour for each band';}
 const selected=colorById(resistorState.bands[resistorState.selected]);$('clearBand').disabled=!selected;
 $('builderHint').textContent='Selected: '+roles[resistorState.selected]+'. '+(selected?'Choose a new colour or remove this band.':'This band is empty — choose a colour below.');
}
function setResistorBandCount(count){resistorState.count=count;resistorState.selected=0;resistorState.bands=[...resistorDefaults[count]];document.querySelectorAll('.mode-btn').forEach(button=>button.classList.toggle('active',Number(button.dataset.mode)===count));renderResistorBuilder();}
document.querySelectorAll('.mode-btn').forEach(button=>button.addEventListener('click',()=>setResistorBandCount(Number(button.dataset.mode))));
$('clearBand').addEventListener('click',()=>{resistorState.bands[resistorState.selected]=null;renderResistorBuilder();});
$('resetResistor').addEventListener('click',()=>setResistorBandCount(resistorState.count));
renderResistorBuilder();

// Calculator helpers: exactly two non-negative finite values determine the third.
function readNumber(id) {
  const raw = $(id).value.trim();
  return raw === '' ? null : Number(raw);
}
function calculatePair(ids, formula, resultId, label) {
  const values = ids.map(readNumber);
  const known = values.filter(v => v !== null && Number.isFinite(v) && v >= 0);
  if (known.length !== 2) {
    $(resultId).textContent = 'Please enter exactly two valid non-negative values.';
    return;
  }
  if (known.some(v => v === 0) && formula === 'division') {
    $(resultId).textContent = 'The divisor cannot be zero.';
    return;
  }
  let result, output;
  if (formula === 'ohm') {
    const [v,i,r] = values;
    if (v === null) { if (i === 0) return $(resultId).textContent = 'Current must be greater than zero.'; result = i*r; output = 'Voltage = ' + result.toPrecision(5) + ' V'; }
    else if (i === null) { if (r === 0) return $(resultId).textContent = 'Resistance must be greater than zero.'; result = v/r; output = 'Current = ' + result.toPrecision(5) + ' A'; }
    else { result = v/i; output = 'Resistance = ' + result.toPrecision(5) + ' Ω'; }
  } else {
    const [d,t,s] = values;
    if (d === null) { result = s*t; output = 'Distance = ' + result.toPrecision(5) + ' m'; }
    else if (t === null) { if (s === 0) return $(resultId).textContent = 'Speed must be greater than zero.'; result = d/s; output = 'Time = ' + result.toPrecision(5) + ' s'; }
    else { if (t === 0) return $(resultId).textContent = 'Time must be greater than zero.'; result = d/t; output = 'Speed = ' + result.toPrecision(5) + ' m/s'; }
  }
  $(resultId).innerHTML = '<strong>' + output + '</strong>';
}
$('calculateOhm').addEventListener('click', () => calculatePair(['calcV','calcI','calcR'],'ohm','ohmCalcResult'));
$('calculateSpeed').addEventListener('click', () => calculatePair(['calcD','calcT','calcS'],'speed','speedCalcResult'));

// Three-question knowledge check
const quiz = [
  {q:'What is the SI unit of electrical resistance?',a:['Volt','Ohm','Ampere','Watt'],correct:1,explain:'Resistance is measured in ohms (Ω). Voltage is measured in volts, current in amperes and power in watts.'},
  {q:'An object travels 100 metres in 20 seconds. What is its average speed?',a:['2 m/s','4 m/s','5 m/s','20 m/s'],correct:2,explain:'Average speed = distance ÷ time = 100 ÷ 20 = 5 m/s.'},
  {q:'Which quantity is measured in newtons (N)?',a:['Mass','Energy','Force','Power'],correct:2,explain:'The newton is the SI unit of force. One newton is one kilogram metre per second squared.'}
];
let quizIndex = 0, quizAnswered = false;
function renderQuiz() {
  const q = quiz[quizIndex];
  quizAnswered = false;
  $('quizQuestion').textContent = q.q;
  $('quizCount').textContent = 'QUESTION 0' + (quizIndex+1) + ' / 03';
  $('quizProgress').style.width = ((quizIndex+1)/quiz.length*100) + '%';
  $('quizFeedback').textContent = '';
  $('quizNext').disabled = true;
  $('quizNext').innerHTML = quizIndex === quiz.length-1 ? 'Restart quiz <span>↻</span>' : 'Next question <span>→</span>';
  $('quizOptions').innerHTML = q.a.map((answer,i) => '<button type="button" data-index="' + i + '">' + answer + '</button>').join('');
  $('quizOptions').querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    if (quizAnswered) return;
    quizAnswered = true;
    const selected = Number(button.dataset.index);
    $('quizOptions').querySelectorAll('button').forEach((option,i) => {
      option.disabled = true;
      if (i === q.correct) option.classList.add('correct');
      if (i === selected && selected !== q.correct) option.classList.add('wrong');
    });
    $('quizFeedback').textContent = (selected === q.correct ? 'Correct! ' : 'Not quite. ') + q.explain;
    $('quizNext').disabled = false;
  }));
}
$('quizNext').addEventListener('click', () => {
  if (!quizAnswered) return;
  quizIndex = (quizIndex + 1) % quiz.length;
  renderQuiz();
});
renderQuiz();


 
// Course-based visualizations from Notion / Phy PDFs (Topics 17, 18, 21, 27).
(() => {
 const visual=$('courseVisual'), controls=$('courseControls'), readout=$('courseReadout');
 if(!visual||!controls||!readout)return;
 const $c=id=>document.getElementById(id);
 const setText=(id,value)=>{const el=$c(id);if(el)el.textContent=value;};
 const fmt=(n,d=2)=>Number(n).toFixed(d);
 const range=(id,label,min,max,value,step)=>'<label class="course-range"><span>'+label+' <output id="'+id+'Out">'+value+'</output></span><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 const tabs=[...document.querySelectorAll('.course-tab')];
 let current='ohm';
 function svgGraph(path,extra='',labels=''){
  return '<svg class="course-graph" viewBox="0 0 640 280" role="img" aria-label="Interactive physics graph"><defs><pattern id="cgrid" width="32" height="28" patternUnits="userSpaceOnUse"><path d="M32 0H0V28" fill="none" stroke="#344351" stroke-width="1"/></pattern></defs><rect x="42" y="15" width="570" height="220" fill="url(#cgrid)"/><path d="M42 15V235H612" fill="none" stroke="#8294a5" stroke-width="1.5"/>'+path+extra+'<g fill="#8fa0b1" font-size="11" font-family="monospace"><text x="46" y="258">0</text><text x="580" y="258">'+labels+'</text></g></svg>';
 }
 function setReadout(items){readout.innerHTML=items.map(x=>'<div><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join('');}
 function renderOhm(){
  setText('courseChapter','TOPIC 17 · CURRENT, VOLTAGE & RESISTANCE');
  setText('courseTitle','DC measurement bench · Ohm’s law');
  setText('courseDescription','Build and measure a simple DC circuit. The ammeter must be connected in series; the voltmeter must be connected in parallel across the component.');
  controls.innerHTML=
   '<div class="bench-toolbar"><span class="bench-live"><i></i> VIRTUAL BENCH · IDEAL METERS</span><button type="button" class="bench-switch on" id="benchPower">POWER ON</button></div>'+
   range('cVoltage','DC supply voltage',0,24,12,0.5)+
   '<label class="course-range"><span>Load model</span><select id="loadModel" class="bench-select"><option value="fixed">Fixed resistor</option><option value="wire">Conductor · resistivity model</option></select></label>'+
   range('cResistance','Fixed load resistance',10,1000,100,10)+
   '<div class="wire-controls" id="wireControls">'+
   '<label class="course-range"><span>Conductor material</span><select id="wireMaterial" class="bench-select"><option value="copper">Copper · Cu</option><option value="aluminium">Aluminium · Al</option><option value="nichrome">Nichrome</option></select></label>'+
   range('wireLength','Wire length (m)',1,100,10,1)+range('wireArea','Cross-sectional area (mm²)',0.1,10,1,0.1)+
   range('wireTemp','Wire temperature (°C)',0,200,20,5)+'</div>'+
   range('energyTime','Operating time (min)',1,60,10,1)+
   '<label class="course-range"><span>Meter function</span><select id="meterMode" class="bench-select"><option value="voltage">DC voltage · V</option><option value="current">DC current · A</option><option value="resistance">Resistance · Ω</option><option value="power">Power · W</option></select></label>'+
   '<label class="course-range"><span>Meter range</span><select id="meterRange" class="bench-select"><option value="auto">Auto range</option><option value="2">2 V / 2 A</option><option value="20">20 V / 20 A</option><option value="200">200 V / 200 A</option></select></label>';
  let powered=true;
  const update=()=>{
   const v=+$c('cVoltage').value,model=$c('loadModel').value,material=$c('wireMaterial').value;
   const materialData={copper:{rho:.017,alpha:.0039},aluminium:{rho:.028,alpha:.0039},nichrome:{rho:1.10,alpha:.0004}}[material];
   const wireL=+$c('wireLength').value,wireA=+$c('wireArea').value,wireT=+$c('wireTemp').value;
   const r0=model==='wire'?materialData.rho*wireL/wireA:+$c('cResistance').value;
   const r=model==='wire'?r0*(1+materialData.alpha*(wireT-20)):r0;
   const i=r>0?v/r:0,p=v*i,minutes=+$c('energyTime').value,energyJ=p*minutes*60,energyWh=energyJ/3600;
   $c('wireControls').style.display=model==='wire'?'grid':'none';$c('cResistance').parentElement.style.display=model==='fixed'?'grid':'none';
   setText('wireLengthOut',wireL+' m');setText('wireAreaOut',fmt(wireA,1)+' mm²');setText('wireTempOut',wireT+' °C');setText('energyTimeOut',minutes+' min');
   const mode=$c('meterMode').value,rangeValue=$c('meterRange').value;
   setText('cVoltageOut',fmt(v,1)+' V');setText('cResistanceOut',fmt(r,3)+' Ω');
   const reading=mode==='voltage'?v:mode==='current'?i:mode==='resistance'?r:p;
   const unit={voltage:'V',current:'A',resistance:'Ω',power:'W'}[mode];
   const resistanceBlocked=mode==='resistance'&&powered;
   const measured=mode==='resistance'?r:(powered?(mode==='current'?i:mode==='power'?p:v):0);
   const overloaded=powered&&mode!=='resistance'&&rangeValue!=='auto'&&Math.abs(measured)>Number(rangeValue);
   const display=resistanceBlocked?'LIVE':(powered||mode==='resistance'?(overloaded?'OL':fmt(measured,mode==='resistance'?1:3)):'----');
   const meterTitle={voltage:'DC VOLTMETER',current:'DC AMMETER',resistance:'OHMMETER',power:'POWER METER'}[mode];
   const formula={voltage:'V = I × R',current:'I = V / R',resistance:'R = V / I',power:'P = V × I'}[mode];
   const readout=resistanceBlocked?'Disconnect the power before measuring resistance':(overloaded?'Over range · increase meter range':(powered||mode==='resistance'?fmt(measured,mode==='resistance'?1:3)+' '+unit:'Circuit switched off'));
   visual.innerHTML=
    '<div class="bench-topline"><span>EXPERIMENT 01 / DC SERIES CIRCUIT</span><span class="bench-status '+(powered?'is-on':'is-off')+'">'+(powered?'● CIRCUIT ENERGISED':'○ CIRCUIT ISOLATED')+'</span></div>'+
    '<div class="bench-instruments">'+
     '<div class="bench-meter"><div class="meter-brand">STELLAR <b>DMM-01</b><small>TRUE RMS · DIGITAL MULTIMETER</small></div><div class="meter-screen"><small>'+meterTitle+'</small><strong class="'+(overloaded?'overload':'')+'">'+display+'</strong><em>'+(powered?unit:'STANDBY')+'</em></div><div class="meter-dial"><span>V</span><span>Ω</span><span>A</span><span>W</span><i></i></div><div class="meter-jacks"><span>COM</span><span>VΩ</span><span>mA</span></div><div class="meter-leads"><i></i><i></i></div></div>'+
     '<div class="bench-diagram"><div class="diagram-caption">LIVE CIRCUIT DIAGRAM <span>SCHEMATIC · NOT TO SCALE</span></div>'+
      '<svg viewBox="0 0 720 330" role="img" aria-label="DC circuit with battery, ammeter in series, resistor and voltmeter in parallel">'+
       '<defs><marker id="benchArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="#c9f58b"/></marker></defs>'+
       '<path d="M100 70H260 M340 70H570V110 M570 215V260H100V185 M100 130V70" fill="none" stroke="#8ba2b8" stroke-width="5" stroke-linejoin="round"/>'+
       '<path d="M100 70V130 M100 185V260" stroke="#8ba2b8" stroke-width="5"/><path d="M77 130H123 M88 185H112" stroke="#c9f58b" stroke-width="5"/>'+
       '<circle cx="300" cy="70" r="39" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="300" y="79" fill="#eaf3fc" font-size="28" text-anchor="middle">A</text>'+
       '<path d="M300 109V145H570V70" fill="none" stroke="#8ba2b8" stroke-width="4" opacity=".0"/>'+
       '<path d="M570 70V110 M570 215V260" fill="none" stroke="#8ba2b8" stroke-width="5"/>'+
       '<path d="M570 110l-15 15 30 15 -30 15 30 15 -30 15 15 15V215" fill="none" stroke="#d5bc7d" stroke-width="5" stroke-linejoin="round"/>'+
       '<path d="M570 110H460V160" fill="none" stroke="#8fc1ff" stroke-width="3" stroke-dasharray="6 5"/><path d="M570 215H460V185" fill="none" stroke="#8fc1ff" stroke-width="3" stroke-dasharray="6 5"/>'+
       '<circle cx="460" cy="172" r="28" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="460" y="181" fill="#eaf3fc" font-size="25" text-anchor="middle">V</text>'+
       '<g fill="#dce8f2" font-family="monospace" font-size="15"><text x="45" y="105">DC</text><text x="45" y="122">'+fmt(v,1)+' V</text><text x="260" y="23">A · SERIES</text><text x="525" y="91">R LOAD</text><text x="525" y="242">'+fmt(r,0)+' Ω</text><text x="395" y="150">V · PARALLEL</text></g>'+
       (powered?'<path d="M155 70H240 M355 70H520" stroke="#c9f58b" stroke-width="2" stroke-dasharray="7 8"><animate attributeName="stroke-dashoffset" from="30" to="0" dur="1s" repeatCount="indefinite"/></path>':'')+
       '<g fill="#93a6b8" font-size="12" font-family="monospace"><text x="130" y="294">SOURCE</text><text x="260" y="294">AMMETER</text><text x="430" y="294">VOLTMETER</text><text x="550" y="294">LOAD</text></g>'+
      '</svg><div class="bench-legend"><span><i class="legend-series"></i> Main current path</span><span><i class="legend-parallel"></i> Voltage measurement branch</span></div></div></div>'+
    '<div class="bench-instruction"><b>HOW TO MEASURE</b><span>Current: break the main path and insert the ammeter in series. Voltage: connect the voltmeter probes across the load in parallel. Never connect an ammeter directly across a voltage source.</span></div>';
   setReadout([['Meter reading',readout],['Circuit current',powered?fmt(i,4)+' A':'0 A'],['Load resistance',fmt(r,4)+' Ω'],['Load power',powered?fmt(p,3)+' W':'0 W'],['Energy used',powered?fmt(energyJ,1)+' J · '+fmt(energyWh,3)+' Wh':'0 J']]);
   setText('courseNote',model==='wire'?'Conductor model based on Notion · Phy · Chapter 17 (Part 2): R₀ = ρL/A and R = R₀[1 + α(T − T₀)]. Material ρ and α are approximate reference values; T₀ = 20°C. Also: P = IΔV; E = Pt.':'Source: Notion · Phy · Chapter 17 (Part 2). ΔV = IR; R = ρL/A; R = R₀[1 + α(T − T₀)]; P = IΔV = I²R = ΔV²/R; E = Pt. Meter loading and internal resistance are neglected. Isolate the source before using resistance mode.');
   const sw=$c('benchPower');sw.textContent=powered?'POWER ON':'POWER OFF';sw.classList.toggle('on',powered);sw.classList.toggle('off',!powered);
  };
  controls.querySelectorAll('input,select').forEach(el=>{el.addEventListener('input',update);el.addEventListener('change',update);});
  $c('benchPower').addEventListener('click',()=>{powered=!powered;update();});
  update();
 }
 function renderKirchhoff(){
  setText('courseChapter','TOPIC 18 · KIRCHHOFF’S RULES');
  setText('courseTitle','Two-loop DC network · Kirchhoff analysis');
  setText('courseDescription','Build a two-loop network with a shared resistor. Read each branch current and voltage drop, then verify both Kirchhoff laws in real time.');
  controls.innerHTML=
   '<div class="bench-toolbar"><span class="bench-live"><i></i> NETWORK SOLVER · IDEAL DC METERS</span><span class="bench-status is-on">● LIVE SOLVER</span></div>'+
   range('kE1','Left source electromotive force (V)',0,24,12,0.5)+
   range('kE2','Right source electromotive force (V)',0,24,9,0.5)+
   range('kR1','Left resistor R₁ (Ω)',1,100,10,1)+
   range('kR2','Right resistor R₂ (Ω)',1,100,15,1)+
   range('kR3','Shared resistor R₃ (Ω)',1,100,20,1)+
   '<label class="course-range"><span>Display measurement</span><select id="kMeterMode" class="bench-select"><option value="current">Branch current · A</option><option value="voltage">Resistor voltage · V</option><option value="power">Resistor power · W</option></select></label>'+
   '<div class="bench-instruction"><b>IDEAL METER CONNECTION</b><span>A₁ and A₂ are in series with their branches. A₃ measures the shared-branch current. Voltmeters are connected in parallel across each resistor. Source internal resistance is set to zero.</span></div>';
  const update=()=>{
   const e1=+$c('kE1').value,e2=+$c('kE2').value,r1=+$c('kR1').value,r2=+$c('kR2').value,r3=+$c('kR3').value;
   ['kE1','kE2','kR1','kR2','kR3'].forEach(id=>setText(id+'Out',fmt(+$c(id).value,1)+(id[1]==='E'?' V':' Ω')));
   const a=r1+r3,b=r2+r3,det=a*b-r3*r3;
   const i1=(e1*b+r3*e2)/det,i2=(a*e2+r3*e1)/det,i3=i1-i2;
   const v1=i1*r1,v2=i2*r2,v3=i3*r3,p1=i1*i1*r1,p2=i2*i2*r2,p3=i3*i3*r3;
   const leftResidual=e1-v1-v3,rightResidual=e2-v2+v3;
   const mode=$c('kMeterMode').value;
   const meter=(name,current,voltage,power)=>({name,value:mode==='current'?current:mode==='voltage'?voltage:power,unit:mode==='current'?'A':mode==='voltage'?'V':'W'});
   const meters=[meter('A₁ · R₁ branch',i1,v1,p1),meter('A₂ · R₂ branch',i2,v2,p2),meter('A₃ · shared branch',i3,v3,p3)];
   const m=meters.map(x=>'<div class="kir-meter"><span>'+x.name+'</span><strong>'+fmt(x.value,3)+'</strong><small>'+x.unit+'</small></div>').join('');
   visual.innerHTML=
    '<div class="bench-topline"><span>EXPERIMENT 03 / TWO-MESH RESISTIVE NETWORK</span><span class="bench-status is-on">● SOLUTION CONVERGED</span></div>'+
    '<div class="kirchhoff-instruments">'+m+'</div>'+
    '<div class="bench-diagram kirchhoff-diagram"><div class="diagram-caption">CIRCUIT SCHEMATIC <span>CLOCKWISE MESH CURRENTS · NOT TO SCALE</span></div>'+
    '<svg viewBox="0 0 720 380" role="img" aria-label="Two-loop circuit with two DC sources, two outer resistors and a shared central resistor">'+
     '<defs><marker id="kArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="#c9f58b"/></marker></defs>'+
     '<path d="M95 80H265 M345 80H625V300H95V80 M345 80H625" fill="none" stroke="#8ba2b8" stroke-width="4" stroke-linejoin="round"/>'+
     '<path d="M265 80l-12 -12 24 -12 -24 -12 24 -12 -12 -12 M345 80l-12 -12 24 -12 -24 -12 24 -12 -12 -12" fill="none" stroke="#d5bc7d" stroke-width="0" />'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12 M345 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M95 80V155 M95 225V300 M625 80V155 M625 225V300" fill="none" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M75 155H115 M84 225H106 M605 155H645 M614 225H636" stroke="#c9f58b" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12 M345 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="0"/>'+
     '<path d="M265 80H345" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M265 80l-12 12 24 12 -24 12 24 12 -12 12" fill="none" stroke="#d5bc7d" stroke-width="4"/>'+
     '<path d="M345 80V140 M345 240V300" fill="none" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M320 140H370 M330 240H360" stroke="#d5bc7d" stroke-width="4"/>'+
     '<path d="M95 155V184 M95 196V225 M625 155V184 M625 196V225" stroke="#8ba2b8" stroke-width="4"/>'+
     '<g fill="#dce8f2" font-family="monospace" font-size="15"><text x="135" y="52">R₁ = '+fmt(r1,0)+' Ω</text><text x="430" y="52">R₂ = '+fmt(r2,0)+' Ω</text><text x="365" y="194">R₃ = '+fmt(r3,0)+' Ω</text><text x="45" y="144">+ '+fmt(e1,1)+' V</text><text x="575" y="144">−</text><text x="575" y="247">+ '+fmt(e2,1)+' V</text><text x="140" y="170">I₁ = '+fmt(i1,3)+' A ↻</text><text x="425" y="170">I₂ = '+fmt(i2,3)+' A ↻</text><text x="360" y="265">I₃ = '+fmt(i3,3)+' A</text></g>'+
     '<path d="M150 110h70l-12 -9m12 9l-12 9" stroke="#c9f58b" stroke-width="3" fill="none" marker-end="url(#kArrow)"/><path d="M430 110h70l-12 -9m12 9l-12 9" stroke="#c9f58b" stroke-width="3" fill="none" marker-end="url(#kArrow)"/>'+
     '<g fill="#91a3b5" font-size="11" font-family="monospace"><text x="165" y="330">LEFT MESH</text><text x="445" y="330">RIGHT MESH</text><text x="295" y="355">COMMON BRANCH</text></g>'+
    '</svg></div>'+
    '<div class="kirchhoff-checks"><div><span>JUNCTION RULE</span><strong>I₁ − I₂ − I₃ = '+fmt(i1-i2-i3,6)+' A</strong><small>Σ I entering = Σ I leaving</small></div><div><span>LEFT LOOP RULE</span><strong>ε₁ − V₁ − V₃ = '+fmt(leftResidual,6)+' V</strong><small>Σ ΔV around closed loop = 0</small></div><div><span>RIGHT LOOP RULE</span><strong>ε₂ − V₂ + V₃ = '+fmt(rightResidual,6)+' V</strong><small>Σ ΔV around closed loop = 0</small></div></div>';
   setReadout([['Mesh current I₁',fmt(i1,4)+' A'],['Mesh current I₂',fmt(i2,4)+' A'],['Shared current I₃ = I₁ − I₂',fmt(i3,4)+' A'],['Voltage drops V₁ / V₂ / V₃',fmt(v1,3)+' / '+fmt(v2,3)+' / '+fmt(v3,3)+' V'],['Total resistor power',fmt(p1+p2+p3,3)+' W']]);
   setText('courseNote','Source: Notion · Phy · Chapter 18 (Part 2). Junction rule: ΣI = 0. Loop rule: ΣΔV = 0. Clockwise mesh currents are assumed; I₃ = I₁ − I₂. Ideal sources and meters; no internal resistance.');
  };
  controls.querySelectorAll('input,select').forEach(el=>{el.addEventListener('input',update);el.addEventListener('change',update);});
  update();
 }
 function renderAC(){
  setText('courseChapter','TOPIC 21 · ALTERNATING-CURRENT CIRCUITS');
  setText('courseTitle','AC measurement bench · R and C circuits');
  setText('courseDescription','Measure RMS voltage and current, inspect the sine-wave phase relationship, and observe how capacitive reactance changes with frequency and capacitance.');
  controls.innerHTML=range('cFrequency','Source frequency',1,100,60,1)+
   range('cCapacitance','Capacitance',1,50,8,1)+
   range('cVoltageAC','AC source voltage (RMS)',10,240,150,5)+
   '<label class="course-range"><span>Meter function</span><select id="acMeterMode" class="bench-select"><option value="voltage">AC voltage · V RMS</option><option value="current">AC current · A RMS</option></select></label>';
  const update=()=>{
   const f=+$c('cFrequency').value,c=+$c('cCapacitance').value*1e-6,vr=+$c('cVoltageAC').value;
   const xc=1/(2*Math.PI*f*c),ir=vr/xc,vm=vr*Math.sqrt(2),im=ir*Math.sqrt(2),period=1/f;
   setText('cFrequencyOut',f+' Hz');setText('cCapacitanceOut',(c*1e6)+' µF');setText('cVoltageACOut',vr+' V');
   const mode=$c('acMeterMode').value,reading=mode==='voltage'?vr:ir,unit=mode==='voltage'?'V':'A';
   let pv='',pi='';for(let x=0;x<=570;x+=3){const t=x/570*2*Math.PI*2,yv=125-75*Math.sin(t),yi=125-75*Math.sin(t+Math.PI/2);pv+=(x===0?'M':'L')+(42+x).toFixed(1)+' '+yv.toFixed(1)+' ';pi+=(x===0?'M':'L')+(42+x).toFixed(1)+' '+yi.toFixed(1)+' ';}
   visual.innerHTML='<div class="bench-topline"><span>EXPERIMENT 02 / SINGLE-ELEMENT AC CIRCUIT</span><span class="bench-status is-on">● SOURCE ACTIVE</span></div>'+
    '<div class="ac-meter-layout"><div class="bench-meter"><div class="meter-brand">STELLAR <b>ACM-02</b><small>AC TRUE RMS METER</small></div><div class="meter-screen"><small>'+(mode==='voltage'?'AC VOLTMETER · RMS':'AC AMMETER · RMS')+'</small><strong>'+fmt(reading,mode==='voltage'?2:4)+'</strong><em>'+unit+' RMS</em></div><div class="meter-dial"><span>V~</span><span>A~</span><span>Hz</span><i></i></div><div class="meter-jacks"><span>COM</span><span>VΩ</span><span>A</span></div></div>'+
    '<div class="bench-diagram"><div class="diagram-caption">CAPACITOR AC CIRCUIT <span>PURE C LOAD</span></div><svg viewBox="0 0 600 190" role="img" aria-label="AC source, series ammeter, capacitor and parallel voltmeter"><path d="M95 35H211 M259 35H285 M315 35H500V155H95V130 M95 60V35" fill="none" stroke="#8ba2b8" stroke-width="4"/><circle cx="95" cy="95" r="35" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="95" y="104" fill="#eaf3fc" text-anchor="middle" font-size="25">~</text><circle cx="235" cy="35" r="24" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="235" y="42" fill="#eaf3fc" font-size="19" text-anchor="middle">A</text><path d="M285 18V52 M315 18V52 M285 35V100H282 M318 100H315V35" fill="none" stroke="#c9f58b" stroke-width="4"/><circle cx="300" cy="100" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="300" y="107" fill="#eaf3fc" font-size="17" text-anchor="middle">V</text><g fill="#dce8f2" font-size="14" font-family="monospace"><text x="55" y="25">AC SOURCE</text><text x="340" y="83">C = '+fmt(c*1e6,1)+' µF</text><text x="340" y="105">Xc = '+fmt(xc,2)+' Ω</text><text x="340" y="127">f = '+fmt(f,1)+' Hz</text><text x="203" y="75" font-size="10">A SERIES</text><text x="320" y="155" font-size="10">V PARALLEL</text></g></svg></div></div>'+
    '<div class="ac-wave-panel"><div class="diagram-caption"><span>VOLTAGE & CURRENT · TWO CYCLES</span><span>TIME →</span></div>'+svgGraph('<path d="'+pv+'" fill="none" stroke="#8fc1ff" stroke-width="3"/><path d="'+pi+'" fill="none" stroke="#c9f58b" stroke-width="3"/>','<g fill="#dce8f2" font-size="12"><text x="470" y="34">Voltage V</text><text x="470" y="51">Current I</text></g><circle cx="458" cy="30" r="4" fill="#8fc1ff"/><circle cx="458" cy="47" r="4" fill="#c9f58b"/>','2 cycles')+'</div>';
   setReadout([['Period (T)',fmt(period,5)+' s'],['Capacitive reactance (Xc)',fmt(xc,2)+' Ω'],['RMS current',fmt(ir,4)+' A'],['Peak voltage / current',fmt(vm,2)+' V / '+fmt(im,4)+' A']]);
   setText('courseNote','Source: Notion · Phy · Chapter 21 (Part 1). f = 1/T; ω = 2πf; Xc = 1/(2πfC); Vrms = Vmax/√2; Irms = Imax/√2; Vrms = IrmsXc. In a pure capacitor, voltage lags current by 90°. Ideal source and meters are assumed.');
  };
  controls.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',update));update();
 }
 function renderQuantum(){
  setText('courseChapter','TOPIC 27 · QUANTUM PHYSICS');setText('courseTitle','Blackbody radiation & photoelectric effect');setText('courseDescription','Change blackbody temperature to see the peak shift, or switch to the photon model to explore the photoelectric threshold.');
  controls.innerHTML='<div class="course-mode"><button class="course-mode-btn active" data-qmode="blackbody">Blackbody spectrum</button><button class="course-mode-btn" data-qmode="photo">Photoelectric effect</button></div>'+range('cTemperature','Temperature (K)',1000,7000,3000,100);
  const draw=(mode)=>{const t=+$c('cTemperature').value;setText('cTemperatureOut',mode==='photo'?t+' THz':t+' K');
   if(mode==='blackbody'){const peak=2.898e-3/t;let path='';for(let x=0;x<=570;x+=4){const lam=.1+x/570*3.2,ratio=peak*1e6/lam,y=Math.exp(-Math.pow((Math.log(lam/Math.max(.1,peak*1e6)))/.65,2));const yy=228-y*190;path+=(x===0?'M':'L')+(42+x).toFixed(1)+' '+yy.toFixed(1)+' ';}visual.innerHTML=svgGraph('<path d="'+path+'" fill="none" stroke="#c9ef86" stroke-width="3"/>','<path d="M42 235H612" stroke="#8294a5"/><text x="400" y="35" fill="#dce8f2" font-size="13">Peak wavelength shifts left as T rises</text>','wavelength →');setReadout([['Temperature',t+' K'],['Wien peak wavelength',fmt(2.898e-3/t*1e9,1)+' nm'],['Stefan–Boltzmann trend','P ∝ T⁴']]);setText('courseNote','Source: Notion · Phy · Chapter 27 (Part 1) · λmaxT = 0.2898 × 10⁻² m·K; P = σAeT⁴. Curve is a qualitative schematic, not calibrated Planck-law data.');}
   else {const f=+$c('cTemperature').value*1e12,work=4.08,energy=4.135667696e-15*f,ke=Math.max(0,energy-work);visual.innerHTML='<div class="photoelectric-model"><div class="photo-metal"><span>METAL SURFACE</span><i class="photo-electron"></i></div><div class="photon-beam">h f → → →</div><div class="photo-electron-path">e⁻ <span>→</span></div><div class="photo-meter">Kinetic energy: '+fmt(ke,2)+' eV</div></div>';setReadout([['Photon energy (model)',fmt(energy,2)+' eV'],['Work function (Al)',work+' eV'],['Maximum kinetic energy',fmt(ke,2)+' eV'],['Emission',energy>=work?'Above threshold':'Below threshold']]);setText('courseNote','Source: Notion · Phy · Chapter 27 (Part 1) · KEmax = hf − φ. Aluminium work function φ = 4.08 eV (Table 27.1). Frequency control is interpreted as THz in this mode.');}
  };
  document.querySelectorAll('[data-qmode]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-qmode]').forEach(x=>x.classList.toggle('active',x===b));const slider=$c('cTemperature');const label=slider.parentElement.querySelector('span');if(b.dataset.qmode==='photo'){slider.min='100';slider.max='1500';slider.step='10';slider.value='500';label.firstChild.textContent='Frequency (THz) ';}else{slider.min='1000';slider.max='7000';slider.step='100';slider.value='3000';label.firstChild.textContent='Temperature (K) ';}draw(b.dataset.qmode);}));
  $c('cTemperature').addEventListener('input',()=>draw(document.querySelector('[data-qmode].active')?.dataset.qmode||'blackbody'));draw('blackbody');
 }
 const renderers={ohm:renderOhm,kirchhoff:renderKirchhoff,ac:renderAC,quantum:renderQuantum};
 tabs.forEach(tab=>tab.addEventListener('click',()=>{current=tab.dataset.course;tabs.forEach(x=>{const active=x===tab;x.classList.toggle('active',active);x.setAttribute('aria-selected',String(active));});renderers[current]();}));
 renderers[current]();
})();

// A subtle reveal as sections enter the viewport.
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }), {threshold:.12});
  document.querySelectorAll('.discipline-card,.tool-card,.formula-row,.quiz-card').forEach(el => {
    el.classList.add('reveal');
    observer.observe(el);
  });
}
