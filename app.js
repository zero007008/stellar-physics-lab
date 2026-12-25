const $ = (id) => document.getElementById(id);
$('year').textContent = new Date().getFullYear();

// Accessible mobile navigation
const nav = document.querySelector('.main-nav');
const menuToggle = $('menuToggle');
function setNavigationOpen(isOpen) {
  nav.classList.toggle('open', isOpen);
  menuToggle.setAttribute('aria-expanded', String(isOpen));
}
menuToggle.addEventListener('click', () => setNavigationOpen(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setNavigationOpen(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setNavigationOpen(false);
    menuToggle.focus();
  }
});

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
  const invalid = values.some(v => v !== null && (!Number.isFinite(v) || v < 0));
  const known = values.filter(v => v !== null);
  if (invalid || known.length !== 2) {
    $(resultId).textContent = invalid
      ? 'Each value must be a finite, non-negative number.'
      : 'Please enter exactly two valid non-negative values.';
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
    else { if (i === 0) return $(resultId).textContent = 'Current must be greater than zero.'; result = v/i; output = 'Resistance = ' + result.toPrecision(5) + ' Ω'; }
  } else {
    const [d,t,s] = values;
    if (d === null) { result = s*t; output = 'Distance = ' + result.toPrecision(5) + ' m'; }
    else if (t === null) { if (s === 0) return $(resultId).textContent = 'Speed must be greater than zero.'; result = d/s; output = 'Time = ' + result.toPrecision(5) + ' s'; }
    else { if (t === 0) return $(resultId).textContent = 'Time must be greater than zero.'; result = d/t; output = 'Speed = ' + result.toPrecision(5) + ' m/s'; }
  }
  if (!Number.isFinite(result)) {
    $(resultId).textContent = 'Result is outside the supported numeric range.';
    return;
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
 const setTheory=html=>{const panel=$('courseTheory');if(panel)panel.innerHTML=html;};
 function renderOhm(){
  setText('courseChapter','TOPIC 17 · CURRENT, VOLTAGE & RESISTANCE');
  setText('courseTitle','DC measurement bench · Ohm’s law');
  setText('courseDescription','Build and measure a simple DC circuit. The ammeter must be connected in series; the voltmeter must be connected in parallel across the component.');
  controls.innerHTML=
   '<div class="bench-toolbar"><span class="bench-live"><i></i> VIRTUAL BENCH · IDEAL METERS</span><button type="button" class="bench-switch on" id="benchPower">POWER ON</button></div>'+
   range('cVoltage','DC supply voltage',0,24,12,0.5)+
   '<label class="course-range"><span>Load model</span><select id="loadModel" class="bench-select"><option value="fixed">Fixed resistor</option><option value="wire">Conductor · resistivity model</option></select></label>'+
   range('cResistance','Fixed load resistance',1,1000,100,1)+
   '<div class="wire-controls" id="wireControls">'+
   '<label class="course-range"><span>Conductor material</span><select id="wireMaterial" class="bench-select"><option value="copper">Copper · Cu</option><option value="aluminium">Aluminium · Al</option><option value="nichrome">Nichrome</option></select></label>'+
   range('wireLength','Wire length (m)',1,100,10,1)+range('wireArea','Cross-sectional area (mm²)',0.1,10,1,0.1)+
   range('wireTemp','Wire temperature (°C)',0,200,20,5)+'</div>'+
   range('energyTime','Operating time (min)',1,1440,480,1)+
   '<div class="energy-tools"><div class="diagram-caption">ELECTRICITY BILLING & CALORIMETRY</div>'+
   '<label class="course-range"><span>Electricity tariff</span><input id="energyTariff" type="number" min="0" step="any" value="0.12"></label>'+
   '<label class="course-range"><span>Tariff currency</span><select id="tariffCurrency" class="bench-select"><option value="USD">USD / kWh</option><option value="MMK">MMK / kWh</option></select></label>'+
   range('heatMass','Heated mass (kg)',0.1,5,1,0.1)+
   range('heatSpecific','Specific heat (J/kg·°C)',100,5000,4184,10)+
   range('heatInitial','Initial temperature (°C)',0,90,20,1)+
   range('heatFinal','Final temperature (°C)',1,100,50,1)+
   range('heatEfficiency','Heating efficiency (%)',10,100,100,5)+'</div>' +
   '<label class="course-range"><span>Meter function</span><select id="meterMode" class="bench-select"><option value="voltage">DC voltage · V</option><option value="current">DC current · A</option><option value="resistance">Resistance · Ω</option><option value="power">Power · W</option></select></label>'+
   '<label class="course-range"><span>Meter range</span><select id="meterRange" class="bench-select"><option value="auto">Auto range</option><option value="2">2 V / 2 A</option><option value="20">20 V / 20 A</option><option value="200">200 V / 200 A</option></select></label>';
  let powered=true;
  const update=()=>{
   const v=+$c('cVoltage').value,model=$c('loadModel').value,material=$c('wireMaterial').value;
   const materialData={copper:{rho:.017,alpha:.0039},aluminium:{rho:.028,alpha:.0039},nichrome:{rho:1.50,alpha:.0004}}[material];
   const wireL=+$c('wireLength').value,wireA=+$c('wireArea').value,wireT=+$c('wireTemp').value;
   const r0=model==='wire'?materialData.rho*wireL/wireA:+$c('cResistance').value;
   const r=model==='wire'?r0*(1+materialData.alpha*(wireT-20)):r0;
   const i=r>0?v/r:0,p=v*i,activePower=powered?p:0,minutes=+$c('energyTime').value,energyJ=activePower*minutes*60,energyWh=energyJ/3600;
   const tariff=Math.max(0,Number($c('energyTariff').value)||0),currency=$c('tariffCurrency').value;
   const energyKWh=energyWh/1000,bill=energyKWh*tariff;
   const mass=+$c('heatMass').value,specific=+$c('heatSpecific').value,tInitial=+$c('heatInitial').value,tFinal=+$c('heatFinal').value,efficiency=+$c('heatEfficiency').value/100;
   const deltaT=tFinal-tInitial,heatJ=mass*specific*deltaT,heatingSeconds=(deltaT>0&&activePower>0&&efficiency>0)?heatJ/(activePower*efficiency):Infinity;
   const heatValid=deltaT>0;
   $c('wireControls').style.display=model==='wire'?'grid':'none';$c('cResistance').parentElement.style.display=model==='fixed'?'grid':'none';
   setText('wireLengthOut',wireL+' m');setText('wireAreaOut',fmt(wireA,1)+' mm²');setText('wireTempOut',wireT+' °C');setText('energyTimeOut',minutes+' min');
   setText('heatMassOut',fmt(mass,1)+' kg');setText('heatSpecificOut',fmt(specific,0)+' J/kg·°C');setText('heatInitialOut',tInitial+' °C');setText('heatFinalOut',tFinal+' °C');setText('heatEfficiencyOut',fmt(efficiency*100,0)+'%');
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
    '<div class="bench-instruction"><b>HOW TO MEASURE</b><span>Current: break the main path and insert the ammeter in series. Voltage: connect the voltmeter probes across the load in parallel. Never connect an ammeter directly across a voltage source.</span></div>'+
    '<div class="heat-lab-panel"><div class="diagram-caption">EXPERIMENT 02 · ELECTRICAL HEATING / CALORIMETRY <span>IDEAL ENERGY BALANCE</span></div>'+
    '<div class="heat-lab-visual"><div class="heat-source"><span>DC HEATER</span><strong>'+fmt(activePower,2)+' W</strong><small>'+fmt(v,1)+' V · '+fmt(i,3)+' A</small></div><div class="heat-flow">⚡ → <b>Q = mcΔT</b> →</div><div class="heat-beaker"><div class="beaker-liquid" style="height:'+Math.max(8,Math.min(92,(tFinal/100)*92))+'%"></div><span>'+fmt(tFinal,1)+' °C</span><small>FINAL TEMP</small></div></div>'+
    '<div class="heat-result-grid"><div><small>HEAT REQUIRED</small><strong>'+fmt(heatJ,0)+' J</strong></div><div><small>IDEAL HEATING TIME</small><strong>'+(heatValid&&Number.isFinite(heatingSeconds)?fmt(heatingSeconds/60,2)+' min':'Check temperatures / power')+'</strong></div><div><small>ELECTRIC ENERGY / '+fmt(minutes,0)+' min</small><strong>'+fmt(energyKWh,4)+' kWh</strong></div><div><small>ESTIMATED BILL</small><strong>'+fmt(bill,4)+' '+currency+'</strong></div></div>'+
    '<p class="theory-footnote">Calorimetry assumes constant electrical power, constant specific heat and the selected efficiency. No phase change or heat loss model is included beyond efficiency.</p></div>';
   setReadout([['Meter reading',readout],['Circuit current',powered?fmt(i,4)+' A':'0 A'],['Load resistance',fmt(r,4)+' Ω'],['Load power',powered?fmt(p,3)+' W':'0 W'],['Electrical energy',powered?fmt(energyJ,1)+' J · '+fmt(energyKWh,4)+' kWh':'0 J'],['Electricity cost',fmt(bill,4)+' '+currency],['Calorimetry heat',fmt(heatJ,1)+' J'],['Ideal heating duration',heatValid&&Number.isFinite(heatingSeconds)?fmt(heatingSeconds/60,2)+' min':'Invalid ΔT or zero power']]);
   setText('courseNote','Source: Notion · Phy · Chapter 17 (Part 2), slides 5–15. '+(model==='wire'?'Wire model: R₀ = ρL/A; R = R₀[1 + α(T − T₀)]. ':'')+'Power: P = IΔV = I²R = ΔV²/R. Electrical energy: E = Pt; kWh = W × h / 1000; cost = kWh × tariff. Calorimetry: Q = mcΔT; ideal time = Q/(ηP). Isolate the source before measuring resistance. Heating calculation assumes constant power and selected efficiency.');
   setTheory('<div class="theory-heading"><span>LESSON NOTES · TOPIC 17</span><h4>Current, resistance and electrical power</h4><p>Electric current is the rate of flow of charge. A potential difference transfers energy to charges; resistance describes how strongly a component opposes current.</p></div><div class="theory-grid"><article><h5>01 · Current & measurement</h5><p>I = ΔQ/Δt. SI unit: ampere (A). An ammeter is placed in series and has very low internal resistance. A voltmeter is placed in parallel and has very high internal resistance.</p><div class="theory-equation">I = ΔQ / Δt</div></article><article><h5>02 · Ohm’s law</h5><p>For an ohmic conductor at constant physical conditions, current is proportional to potential difference. Resistance is the ratio ΔV/I.</p><div class="theory-equation">ΔV = IR · R = ΔV/I</div></article><article><h5>03 · Resistivity & geometry</h5><p>For a uniform wire, resistance increases with length and decreases with cross-sectional area. Resistivity ρ is a material property measured in Ω·m.</p><div class="theory-equation">R = ρL/A</div></article><article><h5>04 · Temperature dependence</h5><p>Over a limited temperature interval, many metals have an approximately linear resistance change. T₀ is the reference temperature and α is the temperature coefficient.</p><div class="theory-equation">R = R₀[1 + α(T − T₀)]</div></article><article><h5>05 · Electrical power & energy</h5><p>Power is the rate of electrical energy transfer. Electrical energy is E = Pt. For billing, energy is commonly expressed in kilowatt-hours (kWh).</p><div class="theory-equation">P = IΔV = I²R = (ΔV)²/R<br>E = Pt · cost = kWh × tariff</div></article><article><h5>06 · Heating & calorimetry</h5><p>Heat absorbed by a substance is Q = mcΔT. If electrical power is constant and a fraction η is transferred to the substance, heating time is Q/(ηP).</p><div class="theory-equation">Q = mcΔT<br>t = Q/(ηP)</div></article><article><h5>07 · Worked example · NUCS notes</h5><p>Nichrome wire: r = 0.791 mm, V = 120 V, I = 9.25 A, ρ = 1.50 × 10⁻⁶ Ω·m. First R = V/I ≈ 13 Ω. Then L = Rπr²/ρ ≈ 17.0 m.</p><div class="theory-equation">R ≈ 13.0 Ω · L ≈ 17.0 m</div></article><article><h5>08 · Coffee heater example</h5><p>A 12.0 V heater with R = 2.00 Ω supplies P = 72 W. Heating 1.00 kg of coffee from 20°C to 50°C requires Q = 1×4184×30 = 125,520 J. With no losses, t = Q/P ≈ 1,743 s ≈ 29.0 min.</p><div class="theory-equation">P = V²/R · t = mcΔT/P</div></article><article><h5>09 · Electricity cost example</h5><p>A 100 W lamp used for 24 h consumes E = 100×24/1000 = 2.40 kWh. At $0.12 per kWh, cost = $0.288 ≈ $0.29. A 2.40 kW load used for 8 h consumes 19.2 kWh.</p><div class="theory-equation">E(kWh) = P(W) × t(h) / 1000</div></article></div><p class="theory-footnote">Source: Notion → Phy → Topic 17, Part 2, slides 3–15. Meter models are ideal; real instruments have finite accuracy and internal resistance.</p>');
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
   const meter=(index,current,voltage,power)=>({name:(mode==='current'?'A':mode==='voltage'?'V':'P')+index+' · '+(index==='3'?'shared branch':'branch '+index),value:mode==='current'?current:mode==='voltage'?voltage:power,unit:mode==='current'?'A':mode==='voltage'?'V':'W'});
   const meters=[meter('1',i1,v1,p1),meter('2',i2,v2,p2),meter('3',i3,v3,p3)];
   const m=meters.map(x=>'<div class="kir-meter"><span>'+x.name+'</span><strong>'+fmt(x.value,3)+'</strong><small>'+x.unit+'</small></div>').join('');
   visual.innerHTML=
    '<div class="bench-topline"><span>EXPERIMENT 03 / TWO-MESH RESISTIVE NETWORK</span><span class="bench-status is-on">● SOLUTION CONVERGED</span></div>'+
    '<div class="kirchhoff-instruments">'+m+'</div>'+
    '<div class="bench-diagram kirchhoff-diagram"><div class="diagram-caption">CIRCUIT SCHEMATIC <span>CLOCKWISE MESH CURRENTS · NOT TO SCALE</span></div>'+
    '<svg viewBox="0 0 720 380" role="img" aria-label="Two-loop circuit with two batteries, two outer resistors, shared resistor and branch meters">'+
     '<defs><marker id="kArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="#c9f58b"/></marker></defs>'+
     '<path d="M95 80H112 M148 80H170 M260 80H345 M345 80H430 M520 80H552 M588 80H625 M95 80V145 M95 215V300H625V215 M625 145V80" fill="none" stroke="#8ba2b8" stroke-width="4" stroke-linejoin="round"/>'+
     '<path d="M170 80l10 -13 15 26 15 -26 15 26 15 -13 M430 80l10 -13 15 26 15 -26 15 26 15 -13" fill="none" stroke="#d5bc7d" stroke-width="4" stroke-linejoin="round"/>'+
     '<path d="M345 80V92 M345 128V135 M345 245V300" fill="none" stroke="#8ba2b8" stroke-width="4"/>'+
     '<circle cx="130" cy="80" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="2.5"/><text x="130" y="86" fill="#eaf3fc" font-size="17" text-anchor="middle">A₁</text>'+
     '<circle cx="570" cy="80" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="2.5"/><text x="570" y="86" fill="#eaf3fc" font-size="17" text-anchor="middle">A₂</text>'+
     '<circle cx="345" cy="110" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="2.5"/><text x="345" y="116" fill="#eaf3fc" font-size="17" text-anchor="middle">A₃</text>'+
     '<path d="M345 135l-13 10 26 15 -26 15 26 15 -13 10" fill="none" stroke="#d5bc7d" stroke-width="4" stroke-linejoin="round"/>'+
     '<path d="M75 145H115 M84 215H106 M605 145H645 M614 215H636" stroke="#c9f58b" stroke-width="4"/>'+
     '<path d="M95 145V215 M625 145V215" stroke="#8ba2b8" stroke-width="4"/>'+
     '<path d="M170 80V125H260V80 M430 80V125H520V80" fill="none" stroke="#8fc1ff" stroke-width="2.5" stroke-dasharray="5 5"/>'+
     '<circle cx="215" cy="125" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="2.5"/><text x="215" y="131" fill="#eaf3fc" font-size="17" text-anchor="middle">V₁</text>'+
     '<circle cx="475" cy="125" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="2.5"/><text x="475" y="131" fill="#eaf3fc" font-size="17" text-anchor="middle">V₂</text>'+
     '<path d="M345 135H410V160 M345 245H410V220" fill="none" stroke="#8fc1ff" stroke-width="2.5" stroke-dasharray="5 5"/><circle cx="410" cy="190" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="2.5"/><text x="410" y="196" fill="#eaf3fc" font-size="17" text-anchor="middle">V₃</text>'+
     '<g fill="#dce8f2" font-family="monospace" font-size="14"><text x="180" y="42">R₁ = '+fmt(r1,0)+' Ω</text><text x="440" y="42">R₂ = '+fmt(r2,0)+' Ω</text><text x="365" y="282">R₃ = '+fmt(r3,0)+' Ω</text><text x="32" y="138">+ '+fmt(e1,1)+' V</text><text x="32" y="236">−</text><text x="640" y="138">−</text><text x="640" y="236">+ '+fmt(e2,1)+' V</text><text x="125" y="180">I₁ '+fmt(i1,3)+' A ↻</text><text x="450" y="180">I₂ '+fmt(i2,3)+' A ↻</text><text x="365" y="225">I₃ '+fmt(i3,3)+' A ↓</text></g>'+
     '<path d="M135 100h65m-10 -8l10 8 -10 8 M405 100h65m-10 -8l10 8 -10 8" stroke="#c9f58b" stroke-width="3" fill="none" marker-end="url(#kArrow)"/>'+
     '<g fill="#91a3b5" font-size="11" font-family="monospace"><text x="150" y="350">MESH 1 · CLOCKWISE</text><text x="430" y="350">MESH 2 · CLOCKWISE</text></g>'+
    '</svg></div>'+
    '<div class="kirchhoff-checks"><div><span>JUNCTION RULE</span><strong>I₁ − I₂ − I₃ = '+fmt(i1-i2-i3,6)+' A</strong><small>Σ I entering = Σ I leaving</small></div><div><span>LEFT LOOP RULE</span><strong>ε₁ − V₁ − V₃ = '+fmt(leftResidual,6)+' V</strong><small>Σ ΔV around closed loop = 0</small></div><div><span>RIGHT LOOP RULE</span><strong>ε₂ − V₂ + V₃ = '+fmt(rightResidual,6)+' V</strong><small>Σ ΔV around closed loop = 0</small></div></div>';
   setReadout([['Mesh current I₁',fmt(i1,4)+' A'],['Mesh current I₂',fmt(i2,4)+' A'],['Shared current I₃ = I₁ − I₂',fmt(i3,4)+' A'],['Voltage drops V₁ / V₂ / V₃',fmt(v1,3)+' / '+fmt(v2,3)+' / '+fmt(v3,3)+' V'],['Total resistor power',fmt(p1+p2+p3,3)+' W']]);
   setText('courseNote','Source: Notion · Phy · Chapter 18 (Part 2). Junction rule: ΣI = 0. Loop rule: ΣΔV = 0. Clockwise mesh currents are assumed; I₃ = I₁ − I₂. Ideal sources and meters; no internal resistance.');
   setTheory('<div class="theory-heading"><span>LESSON NOTES · TOPIC 18</span><h4>Kirchhoff’s junction rule and loop rule</h4><p>Kirchhoff’s laws are conservation laws for electrical networks: charge is conserved at junctions and energy is conserved around closed loops.</p></div><div class="theory-grid"><article><h5>01 · Junction rule (KCL)</h5><p>The algebraic sum of currents at a junction is zero. Choose entering currents positive and leaving currents negative, or vice versa, and keep the convention consistent.</p><div class="theory-equation">ΣI = 0 · I₁ = I₂ + I₃</div></article><article><h5>02 · Loop rule (KVL)</h5><p>The algebraic sum of potential changes around any closed loop is zero. A rise across a source is positive when traversed from − to +; a resistor drop is −IR when traversed with current.</p><div class="theory-equation">ΣΔV = 0</div></article><article><h5>03 · Resistor sign convention</h5><p>Traverse a resistor in the assumed current direction: −IR. Traverse against the current: +IR. If the solved current is negative, its true direction is opposite to the assumed arrow.</p><div class="theory-equation">V_R = IR</div></article><article><h5>04 · Two-mesh equations</h5><p>For clockwise mesh currents I₁ and I₂ with shared resistor R₃, the shared branch current downward is I₃ = I₁ − I₂. Apply KVL to each mesh.</p><div class="theory-equation">(R₁+R₃)I₁ − R₃I₂ = ε₁<br>−R₃I₁ + (R₂+R₃)I₂ = ε₂</div></article><article><h5>05 · How to solve a network</h5><p>1. Label nodes and branch currents. 2. Choose mesh directions. 3. Write independent junction equations. 4. Write loop equations with signs. 5. Solve simultaneous equations. 6. Check KCL and KVL residuals.</p></article><article><h5>06 · Live bench example</h5><p>With ε₁ = 12 V, ε₂ = 9 V, R₁ = 10 Ω, R₂ = 15 Ω, R₃ = 20 Ω, the solver obtains I₁ = 0.9231 A, I₂ = 0.7846 A and I₃ = 0.1385 A.</p><div class="theory-equation">0.9231 = 0.7846 + 0.1385 A</div></article></div><p class="theory-footnote">Source: Notion → Phy → Chapter 18, Part 2, slides 3–8 and worked network problems. Ideal two-loop DC model.</p>');
  };
  controls.querySelectorAll('input,select').forEach(el=>{el.addEventListener('input',update);el.addEventListener('change',update);});
  update();
 }
 function renderAC(){
  setText('courseChapter','TOPIC 21 · ALTERNATING-CURRENT CIRCUITS');
  setText('courseTitle','AC measurement bench · resistor & capacitor');
  setText('courseDescription','Select a single-element AC circuit. Read the series ammeter and parallel voltmeter, compare peak and RMS values, and observe the phase relationship.');
  controls.innerHTML=range('cFrequency','Source frequency',1,100,60,1)+
   range('cCapacitance','Capacitance',1,50,8,1)+
   range('cVoltageAC','AC source voltage (RMS)',10,240,150,5)+
   '<label class="course-range"><span>Load model</span><select id="acLoadModel" class="bench-select"><option value="capacitor">Capacitor · C circuit</option><option value="resistor">Resistor · R circuit</option></select></label>'+
   range('acResistance','Resistance (Ω)',10,1000,100,10)+
   '<label class="course-range"><span>Meter function</span><select id="acMeterMode" class="bench-select"><option value="both">Both meters · V and A</option><option value="voltage">Voltmeter · V RMS</option><option value="current">Ammeter · A RMS</option></select></label>';
  const update=()=>{
   const f=+$c('cFrequency').value,C=+$c('cCapacitance').value*1e-6,vr=+$c('cVoltageAC').value,R=+$c('acResistance').value;
   const model=$c('acLoadModel').value,isCap=model==='capacitor';
   const reactance=isCap?1/(2*Math.PI*f*C):R;
   const ir=vr/reactance,vm=vr*Math.sqrt(2),im=ir*Math.sqrt(2),period=1/f,omega=2*Math.PI*f;
   const phase=isCap?90:0;
   setText('cFrequencyOut',f+' Hz');setText('cCapacitanceOut',(C*1e6)+' µF');setText('cVoltageACOut',vr+' V');setText('acResistanceOut',R+' Ω');setText('acResistanceOut',R+' Ω');
   $c('acResistance').parentElement.style.display=isCap?'none':'grid';
   $c('cCapacitance').parentElement.style.display=isCap?'grid':'none';
   const mode=$c('acMeterMode').value;
   const showV=mode!=='current',showI=mode!=='voltage';
   const meter=(title,value,unit,shown)=>'<div class="bench-meter ac-digital-meter '+(shown?'':'meter-muted')+'"><div class="meter-brand">STELLAR <b>'+(unit==='V'?'ACV-21':'ACA-21')+'</b><small>IDEAL AC RMS METER</small></div><div class="meter-screen"><small>'+title+'</small><strong>'+(shown?fmt(value,unit==='V'?2:4):'— — —')+'</strong><em>'+(shown?unit+' RMS':'NOT SELECTED')+'</em></div><div class="meter-dial"><span>V~</span><span>A~</span><i></i></div><div class="meter-jacks"><span>COM</span><span>'+(unit==='V'?'VΩ':'A')+'</span></div></div>';
   let pv='',pi='';
   for(let x=0;x<=570;x+=3){
    const t=x/570*4*Math.PI;
    const yv=125-67*Math.sin(t),yi=125-67*Math.sin(t+(isCap?Math.PI/2:0));
    pv+=(x===0?'M':'L')+(42+x).toFixed(1)+' '+yv.toFixed(1)+' ';
    pi+=(x===0?'M':'L')+(42+x).toFixed(1)+' '+yi.toFixed(1)+' ';
   }
   const load=isCap?
    '<path d="M500 58V70 M480 70H520 M480 100H520 M500 100V130" fill="none" stroke="#c9f58b" stroke-width="4"/><text x="340" y="80" fill="#dce8f2" font-size="14">C = '+fmt(C*1e6,1)+' µF</text><text x="340" y="103" fill="#dce8f2" font-size="14">Xc = '+fmt(reactance,2)+' Ω</text>':
    '<path d="M500 58 l-13 10 26 14 -26 14 26 14 -13 10 V130" fill="none" stroke="#d5bc7d" stroke-width="4"/><text x="340" y="80" fill="#dce8f2" font-size="14">R = '+fmt(R,1)+' Ω</text><text x="340" y="103" fill="#dce8f2" font-size="14">Z = R = '+fmt(reactance,2)+' Ω</text>';
   visual.innerHTML='<div class="bench-topline"><span>EXPERIMENT 03 / SINGLE-ELEMENT AC CIRCUIT</span><span class="bench-status is-on">● AC SOURCE ACTIVE</span></div>'+
    '<div class="ac-meter-layout">'+meter('AC VOLTMETER · LOAD PARALLEL',vr,'V',showV)+meter('AC AMMETER · SERIES',ir,'A',showI)+'</div>'+
    '<div class="bench-diagram"><div class="diagram-caption">CIRCUIT CONNECTION <span>'+(isCap?'PURE CAPACITIVE LOAD':'PURE RESISTIVE LOAD')+'</span></div><svg viewBox="0 0 600 190" role="img" aria-label="AC generator, series ammeter and load with parallel voltmeter">'+
    '<path d="M95 35H211 M259 35H500V58 M500 130V155H95V130 M95 60V35" fill="none" stroke="#8ba2b8" stroke-width="4"/>'+
    '<circle cx="95" cy="95" r="35" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="95" y="104" fill="#eaf3fc" text-anchor="middle" font-size="25">~</text>'+
    '<circle cx="235" cy="35" r="24" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="235" y="42" fill="#eaf3fc" font-size="19" text-anchor="middle">A</text>'+
    load+
    '<path d="M500 70H420V77 M420 113V100H500" fill="none" stroke="#8fc1ff" stroke-width="2.5" stroke-dasharray="5 4"/><circle cx="420" cy="95" r="18" fill="#172633" stroke="#8fc1ff" stroke-width="3"/><text x="420" y="102" fill="#eaf3fc" font-size="17" text-anchor="middle">V</text>'+
    '<g fill="#dce8f2" font-size="12" font-family="monospace"><text x="45" y="25">AC SOURCE</text><text x="190" y="75">A · SERIES</text><text x="390" y="155">V · PARALLEL</text><text x="340" y="125">f = '+f+' Hz</text></g></svg>'+
    '<div class="bench-legend"><span><i class="legend-series"></i> Ammeter in series</span><span><i class="legend-parallel"></i> Voltmeter in parallel</span></div></div>'+
    '<div class="ac-wave-panel"><div class="diagram-caption"><span>INSTANTANEOUS VOLTAGE & CURRENT</span><span>2 CYCLES · TIME →</span></div>'+svgGraph('<path d="'+pv+'" fill="none" stroke="#8fc1ff" stroke-width="3"/><path d="'+pi+'" fill="none" stroke="#c9f58b" stroke-width="3"/>','<g fill="#dce8f2" font-size="12"><text x="470" y="34">Voltage V</text><text x="470" y="51">Current I</text></g><circle cx="458" cy="30" r="4" fill="#8fc1ff"/><circle cx="458" cy="47" r="4" fill="#c9f58b"/>','2 cycles')+'</div>';
   setReadout([['Frequency / period',fmt(f,1)+' Hz / '+fmt(period,5)+' s'],['Angular frequency',fmt(omega,2)+' rad/s'],[isCap?'Capacitive reactance':'Resistance',fmt(reactance,2)+' Ω'],['Voltmeter · RMS / peak',fmt(vr,2)+' / '+fmt(vm,2)+' V'],['Ammeter · RMS / peak',fmt(ir,4)+' / '+fmt(im,4)+' A'],['Phase difference',phase+'° · '+(isCap?'I leads V':'V and I in phase')]]);
   setText('courseNote','Source: Notion → Phy → Chapter 21 (Part 1), sections 21.1–21.2, slides 5–22. '+(isCap?'Xc = 1/(2πfC); Vrms = IrmsXc; current leads voltage by 90°.':'For a pure resistor, Vrms = IrmsR and voltage and current are in phase.')+' RMS values are steady-state values; meters are ideal virtual instruments.');
   setTheory('<div class="theory-heading"><span>LESSON NOTES · TOPIC 21</span><h4>Alternating current: resistors and capacitors</h4><p>AC reverses direction periodically. A sinusoidal source is described by its peak value, frequency, period and angular frequency.</p></div><div class="theory-grid"><article><h5>01 · Period & frequency</h5><p>Period is the time for one complete cycle. Frequency is the number of cycles per second.</p><div class="theory-equation">f = 1/T · ω = 2πf</div></article><article><h5>02 · AC source equation</h5><p>The instantaneous source voltage varies sinusoidally. ΔVm is the peak voltage and ω is angular frequency.</p><div class="theory-equation">Δv = ΔVm sin(ωt)</div></article><article><h5>03 · RMS values</h5><p>RMS values describe the equivalent heating effect. They are not instantaneous sinusoidal values.</p><div class="theory-equation">Vrms = Vmax/√2<br>Irms = Imax/√2</div></article><article><h5>04 · Resistor in AC</h5><p>For a pure resistor, voltage and current are in phase. The RMS relationship follows Ohm’s law.</p><div class="theory-equation">Vrms = IrmsR</div></article><article><h5>05 · Capacitive reactance</h5><p>A capacitor impedes AC. Increasing frequency or capacitance reduces capacitive reactance.</p><div class="theory-equation">Xc = 1/(2πfC)<br>Vrms = IrmsXc</div></article><article><h5>06 · Phase & worked example</h5><p>In a pure capacitor, voltage lags current by 90°. For C = 8.00 µF, f = 60.0 Hz and Vrms = 150 V, Xc ≈ 332 Ω and Irms ≈ 0.452 A.</p><div class="theory-equation">I leads V by 90°</div></article></div><p class="theory-footnote">Source: Notion → Phy → Chapter 21 (Part 1), slides 3–22. Models are ideal single-element circuits; they do not include a series RLC network.</p>');
  };
  controls.querySelectorAll('input,select').forEach(el=>{el.addEventListener('input',update);el.addEventListener('change',update);});
  update();
 }
 function renderQuantum(){
  setText('courseChapter','TOPIC 27 · QUANTUM PHYSICS');
  setText('courseTitle','Blackbody radiation & photoelectric effect');
  setText('courseDescription','Explore a Planck blackbody spectrum or test Einstein’s photoelectric equation with real material work functions.');
  controls.innerHTML='<div class="course-mode"><button class="course-mode-btn active" data-qmode="blackbody">Blackbody spectrum</button><button class="course-mode-btn" data-qmode="photo">Photoelectric effect</button></div>'+
   range('cTemperature','Temperature (K)',1000,7000,3000,100)+
   '<div id="photoControls" class="quantum-photo-controls"><label class="course-range"><span>Target metal · work function φ</span><select id="photoMetal" class="bench-select"><option value="2.46">Sodium · Na · 2.46 eV</option><option value="2.30">Lithium · Li · 2.30 eV</option><option value="3.90">Beryllium · Be · 3.90 eV</option><option value="4.08">Aluminium · Al · 4.08 eV</option><option value="4.50">Iron · Fe · 4.50 eV</option><option value="4.50">Mercury · Hg · 4.50 eV</option><option value="4.70">Copper · Cu · 4.70 eV</option><option value="4.73">Silver · Ag · 4.73 eV</option><option value="4.14">Lead · Pb · 4.14 eV</option><option value="6.35">Platinum · Pt · 6.35 eV</option><option value="4.31">Zinc · Zn · 4.31 eV</option></select></label>'+
   range('photoIntensity','Light intensity · relative',10,100,50,10)+'</div>';
  const constants={h:6.62607015e-34,c:299792458,k:1.380649e-23,e:1.602176634e-19};
  const draw=(mode)=>{
   const slider=$c('cTemperature'),photoControls=$('photoControls');
   const photo=mode==='photo';
   photoControls.style.display=photo?'grid':'none';
   slider.min=photo?'100':'1000';slider.max=photo?'2000':'7000';slider.step=photo?'10':'100';
   const t=+slider.value;
   setText('cTemperatureOut',photo?t+' THz':t+' K');
   if(!photo){
    const h=constants.h,c=constants.c,k=constants.k;
    const planck=(lambda)=>{const exponent=h*c/(lambda*k*t);if(exponent>700)return 0;return (2*h*c*c)/(Math.pow(lambda,5)*Math.expm1(exponent));};
    const points=[];let max=0,maxLam=.1;
    for(let x=0;x<=570;x+=2){const lam=(.1+x/570*3.9)*1e-6,val=planck(lam);points.push({x,lam,val});if(val>max){max=val;maxLam=lam;}}
    let path='';
    for(let i=0;i<points.length;i++){const p=points[i],y=228-(p.val/max)*190;path+=(i===0?'M':'L')+(42+p.x).toFixed(1)+' '+y.toFixed(1)+' ';}
    const peakX=42+(maxLam*1e6-.1)/3.9*570;
    visual.innerHTML=svgGraph('<path d="'+path+'" fill="none" stroke="#c9ef86" stroke-width="3"/><path d="M'+peakX.toFixed(1)+' 38V235" stroke="#8fc1ff" stroke-dasharray="5 5" stroke-width="1.5"/>','<g fill="#dce8f2" font-size="12"><text x="400" y="30">Planck spectrum · T = '+t+' K</text><text x="400" y="48">Peak = '+fmt(maxLam*1e9,0)+' nm</text></g>','Wavelength λ (µm) · 0.1–4.0')+
     '<p class="theory-footnote">Planck spectral radiance shape calculated from physical constants; curve is normalized for display. Vertical marker shows Wien peak.</p>';
    const sigma=5.670374419e-8,A=.01,emissivity=.8,power=emissivity*sigma*A*Math.pow(t,4);
    setReadout([['Blackbody temperature',t+' K'],['Wien peak wavelength',fmt(2.897771955e-3/t*1e9,1)+' nm'],['Surface area / emissivity','0.010 m² / 0.80'],['Total radiated power',fmt(power,3)+' W'],['Spectrum model','Planck law · normalized display']]);
    setText('courseNote','Source: Notion → Phy → Chapter 27 (Part 1), slides 3–9. Planck law: Bλ(T)=2hc²/λ⁵ ÷ [exp(hc/λkBT)−1]. Wien: λmaxT=2.898×10⁻³ m·K. Stefan: P=σAeT⁴. Area and emissivity are illustrative model inputs.');
    setTheory('<div class="theory-heading"><span>LESSON NOTES · TOPIC 27.1</span><h4>Blackbody radiation & Planck’s hypothesis</h4><p>Every object above absolute zero emits thermal radiation. An ideal blackbody absorbs all incident radiation; its emitted spectrum depends on temperature.</p></div><div class="theory-grid"><article><h5>01 · Stefan’s law</h5><p>Total radiated power increases with the fourth power of absolute temperature. Emissivity e ranges from 0 to 1.</p><div class="theory-equation">P = σAeT⁴</div></article><article><h5>02 · Wien’s displacement law</h5><p>As temperature rises, the peak wavelength shifts toward shorter wavelengths.</p><div class="theory-equation">λmax T = 2.898 × 10⁻³ m·K</div></article><article><h5>03 · Planck’s radiation law</h5><p>The spectral distribution agrees with the observed blackbody spectrum across wavelengths.</p><div class="theory-equation">Bλ(T)=2hc²/λ⁵ · 1/[e^(hc/λkBT)−1]</div></article><article><h5>04 · Planck quantum hypothesis</h5><p>Oscillators exchange energy in discrete packets. n is a positive integer and f is oscillator frequency.</p><div class="theory-equation">En = n h f<br>Ephoton = hf</div></article></div><p class="theory-footnote">Source: Notion → Phy → Chapter 27 (Part 1), slides 3–10. The curve uses Planck’s law; displayed radiance is normalized, while Stefan power uses A=0.01 m² and e=0.80 as illustrative settings.</p>');
   }else{
    const frequencyTHz=t,frequency=frequencyTHz*1e12,phi=+$c('photoMetal').value,intensity=+$c('photoIntensity').value;
    setText('photoIntensityOut',intensity+'%');
    const photon=4.135667696e-15*frequency,ke=Math.max(0,photon-phi),emits=photon>=phi;
    const cutoffTHz=phi/4.135667696e-3,cutoffNm=1239.841984/phi,photonNm=299792458/frequency*1e9;
    const metal=$c('photoMetal').selectedOptions[0].textContent.split(' · ')[0];
    const stopping=ke;
    const graphX=42+(frequencyTHz-100)/1900*570,thresholdX=42+(cutoffTHz-100)/1900*570;
    const graphY=235-Math.min(180,ke/5*180);
    visual.innerHTML='<div class="photoelectric-model"><div class="photoelectric-header"><span>PHOTON ENERGY</span><strong>'+fmt(photon,3)+' eV</strong><span class="bench-status '+(emits?'is-on':'is-off')+'">'+(emits?'● ELECTRON EMISSION':'○ BELOW THRESHOLD')+'</span></div><div class="photo-metal"><span>'+metal.toUpperCase()+' · φ = '+fmt(phi,2)+' eV</span><i class="photo-electron '+(emits?'emitting':'')+'"></i></div><div class="photon-beam">h f = '+fmt(photon,3)+' eV → → →</div><div class="photo-electron-path">'+(emits?'e⁻  →  emitted electron':'No photoelectron emitted')+'</div><div class="photo-meter">Relative photocurrent: '+(emits?intensity:0)+'% · stopping potential: '+fmt(stopping,3)+' V</div></div>'+
     '<div class="photoelectric-graph"><div class="diagram-caption">MAXIMUM KINETIC ENERGY VS FREQUENCY</div>'+svgGraph('<path d="M42 235L'+thresholdX.toFixed(1)+' 235L'+(42+570).toFixed(1)+' '+(235-Math.min(180,(2000-cutoffTHz)*4.135667696e-3/5*180)).toFixed(1)+'" fill="none" stroke="#c9ef86" stroke-width="3"/><path d="M'+thresholdX.toFixed(1)+' 35V235" stroke="#8fc1ff" stroke-dasharray="5 5"/><circle cx="'+graphX.toFixed(1)+'" cy="'+graphY.toFixed(1)+'" r="5" fill="#e6f4c8"/>','<g fill="#dce8f2" font-size="11"><text x="400" y="28">Threshold = '+fmt(cutoffTHz,1)+' THz</text><text x="400" y="45">Current setting = '+frequencyTHz+' THz</text></g>','Frequency f (THz)')+'</div>';
    setReadout([['Target metal / work function',metal+' / '+fmt(phi,2)+' eV'],['Photon frequency / wavelength',fmt(frequencyTHz,1)+' THz / '+fmt(photonNm,1)+' nm'],['Photon energy',fmt(photon,3)+' eV'],['Threshold frequency',fmt(cutoffTHz,1)+' THz'],['Cutoff wavelength',fmt(cutoffNm,1)+' nm'],['Maximum kinetic energy',fmt(ke,3)+' eV'],['Stopping potential',fmt(stopping,3)+' V'],['Relative photocurrent',emits?intensity+'%':'0% · no emission']]);
    setText('courseNote','Source: Notion → Phy → Chapter 27 (Part 1), slides 11–20. Einstein equation: KEmax=hf−φ; stopping potential eVs=KEmax; cutoff frequency fc=φ/h; cutoff wavelength λc=hc/φ. Light intensity changes photocurrent, not KEmax. Current is relative, not an absolute ampere reading.');
    setTheory('<div class="theory-heading"><span>LESSON NOTES · TOPIC 27.2</span><h4>The photoelectric effect & particle theory of light</h4><p>Photoelectric emission occurs when a metal absorbs photons with enough energy to overcome its work function.</p></div><div class="theory-grid"><article><h5>01 · Photon energy</h5><p>Each photon carries energy proportional to its frequency. Higher frequency means higher photon energy.</p><div class="theory-equation">Ephoton = hf = hc/λ</div></article><article><h5>02 · Einstein’s equation</h5><p>The photon energy first supplies the work function. The remainder becomes the maximum kinetic energy of the emitted electron.</p><div class="theory-equation">KEmax = hf − φ</div></article><article><h5>03 · Threshold frequency</h5><p>Below the cutoff frequency, no electrons are emitted, even if the light intensity is increased.</p><div class="theory-equation">fc = φ/h</div></article><article><h5>04 · Cutoff wavelength</h5><p>Longer wavelengths have lower photon energy. Emission requires a wavelength no greater than the cutoff wavelength.</p><div class="theory-equation">λc = hc/φ</div></article><article><h5>05 · Stopping potential</h5><p>The stopping potential is the reverse potential needed to stop the most energetic photoelectrons.</p><div class="theory-equation">eVs = KEmax</div></article><article><h5>06 · Intensity vs frequency</h5><p>Above threshold, higher intensity increases the number of emitted electrons (photocurrent), but does not increase KEmax. Increasing frequency increases KEmax.</p></article></div><p class="theory-footnote">Source: Notion → Phy → Chapter 27 (Part 1), slides 11–20. Work-function values are taken from the uploaded lecture table and examples. Photocurrent is shown as a relative index, not an absolute current measurement.</p>');
   }
  };
  document.querySelectorAll('[data-qmode]').forEach(b=>b.addEventListener('click',()=>{
   document.querySelectorAll('[data-qmode]').forEach(x=>x.classList.toggle('active',x===b));
   const photo=b.dataset.qmode==='photo';
   $c('cTemperature').min=photo?'100':'1000';$c('cTemperature').max=photo?'2000':'7000';$c('cTemperature').step=photo?'10':'100';$c('cTemperature').value=photo?'750':'3000';
   const label=$c('cTemperature').parentElement.querySelector('span');label.firstChild.textContent=photo?'Frequency (THz) ':'Temperature (K) ';
   draw(b.dataset.qmode);
  }));
  $c('cTemperature').addEventListener('input',()=>draw(document.querySelector('[data-qmode].active')?.dataset.qmode||'blackbody'));
  $c('photoMetal').addEventListener('change',()=>draw('photo'));
  $c('photoIntensity').addEventListener('input',()=>draw('photo'));
  draw('blackbody');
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


// Topic 17: equivalent resistance for three ideal resistors in series or parallel.
(() => {
  const ids = ['networkR1', 'networkR2', 'networkR3'];
  const inputs = ids.map(id => document.getElementById(id));
  const voltageInput = document.getElementById('networkVoltage');
  const outputR = document.getElementById('networkEquivalent');
  const outputI = document.getElementById('networkCurrent');
  const formula = document.getElementById('networkFormula');
  const error = document.getElementById('networkError');
  const modeButtons = [...document.querySelectorAll('[data-network-mode]')];
  if (!inputs.every(Boolean) || !voltageInput || !outputR || !outputI || !formula || !error) return;
  let mode = 'series';
  const format = value => new Intl.NumberFormat(undefined, {maximumFractionDigits: 4}).format(value);
  function update() {
    const resistances = inputs.map(input => Number(input.value));
    const voltage = Number(voltageInput.value);
    if (resistances.some(value => !Number.isFinite(value) || value <= 0) || !Number.isFinite(voltage) || voltage < 0) {
      outputR.textContent = '—'; outputI.textContent = '—';
      error.textContent = 'Enter positive resistance values and a non-negative voltage.';
      return;
    }
    error.textContent = '';
    const equivalent = mode === 'series'
      ? resistances.reduce((sum, value) => sum + value, 0)
      : 1 / resistances.reduce((sum, value) => sum + 1 / value, 0);
    const current = voltage / equivalent;
    outputR.textContent = format(equivalent) + ' Ω';
    outputI.textContent = current >= 1 ? format(current) + ' A' : format(current * 1000) + ' mA';
    formula.textContent = mode === 'series'
      ? 'Series: Rₜ = R₁ + R₂ + R₃'
      : 'Parallel: 1/Rₜ = 1/R₁ + 1/R₂ + 1/R₃';
  }
  modeButtons.forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.networkMode;
    modeButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    update();
  }));
  [...inputs, voltageInput].forEach(input => input.addEventListener('input', update));
  update();
})();


// MotionSites-inspired pointer parallax for the orbital hero (disabled for reduced motion/touch).
(() => {
  const visual = document.querySelector('.hero-visual');
  const planet = visual?.querySelector('.planet');
  const chips = visual ? [...visual.querySelectorAll('.float-chip')] : [];
  if (!visual || !planet || window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches) return;
  let frame = 0;
  visual.addEventListener('pointermove', event => {
    const rect = visual.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      planet.style.translate = (x * 14).toFixed(1) + 'px ' + (y * 14).toFixed(1) + 'px';
      chips.forEach((chip, index) => {
        const depth = index ? -8 : 8;
        chip.style.translate = (x * depth).toFixed(1) + 'px ' + (y * depth).toFixed(1) + 'px';
      });
    });
  }, {passive:true});
  visual.addEventListener('pointerleave', () => {
    planet.style.translate = '0 0';
    chips.forEach(chip => { chip.style.translate = '0 0'; });
  }, {passive:true});
})();
