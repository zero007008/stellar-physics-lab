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
