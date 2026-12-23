const $ = (id) => document.getElementById(id);
$('year').textContent = new Date().getFullYear();

// Mobile navigation
$('menuToggle').addEventListener('click', () => $('mainNav')?.classList.toggle('open'));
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

// Interactive resistor builder (IEC 60062): select a band, then apply or remove a colour.
const resistorColors = [
 {id:'black',name:'Black',digit:0,hex:'#20242b',mult:1,tol:null},
 {id:'brown',name:'Brown',digit:1,hex:'#8b542f',mult:10,tol:1},
 {id:'red',name:'Red',digit:2,hex:'#d94b43',mult:100,tol:2},
 {id:'orange',name:'Orange',digit:3,hex:'#e98b35',mult:1000,tol:null},
 {id:'yellow',name:'Yellow',digit:4,hex:'#e8ca43',mult:10000,tol:null},
 {id:'green',name:'Green',digit:5,hex:'#4b9b65',mult:100000,tol:.5},
 {id:'blue',name:'Blue',digit:6,hex:'#477fc3',mult:1000000,tol:.25},
 {id:'violet',name:'Violet',digit:7,hex:'#8c64b4',mult:10000000,tol:.1},
 {id:'grey',name:'Grey',digit:8,hex:'#9299a2',mult:100000000,tol:.05},
 {id:'white',name:'White',digit:9,hex:'#f4f1e8',mult:1000000000,tol:null},
 {id:'gold',name:'Gold',digit:null,hex:'#c5a348',mult:.1,tol:5},
 {id:'silver',name:'Silver',digit:null,hex:'#b6bdc6',mult:.01,tol:10}
];
const resistorState={count:4,selected:0,bands:['brown','black','red','gold']};
const bandRoles=()=>resistorState.count===4?['1st digit','2nd digit','Multiplier','Tolerance']:['1st digit','2nd digit','3rd digit','Multiplier','Tolerance'];
function allowedColors(index){
 const isDigit=resistorState.count===4?index<2:index<3;
 if(isDigit)return resistorColors.filter(c=>c.digit!==null);
 if(index===resistorState.count-2)return resistorColors;
 return resistorColors.filter(c=>c.tol!==null);
}
function formatOhms(value){
 if(!Number.isFinite(value))return '—';
 if(value===0)return '0 Ω';
 if(value>=1e9)return (value/1e9).toPrecision(3).replace(/\.?0+$/,'')+' GΩ';
 if(value>=1e6)return (value/1e6).toPrecision(3).replace(/\.?0+$/,'')+' MΩ';
 if(value>=1e3)return (value/1e3).toPrecision(3).replace(/\.?0+$/,'')+' kΩ';
 if(value<1)return (value*1e3).toPrecision(3).replace(/\.?0+$/,'')+' mΩ';
 return Number(value.toPrecision(4)).toLocaleString()+' Ω';
}
function resistorValue(){
 const colors=resistorState.bands.map(id=>resistorColors.find(c=>c.id===id)||null);
 if(colors.some(c=>!c))return null;
 const digits=colors.slice(0,resistorState.count-2).map(c=>c.digit);
 const significant=Number(digits.join(''));
 const multiplier=colors[resistorState.count-2].mult;
 const tolerance=colors[resistorState.count-1].tol;
 if(digits.some(d=>d===null)||multiplier===undefined||tolerance===null)return null;
 return {ohms:significant*multiplier,tolerance};
}
function renderResistor(){
 const roles=bandRoles();
 const body=$('resistorBody');
 body.innerHTML='';
 resistorState.bands.forEach((id,index)=>{
  const color=resistorColors.find(c=>c.id===id);
  const band=document.createElement('i');
  band.className='res-band'+(index===resistorState.selected?' active':'')+(index===resistorState.count-1?' tolerance-band':'');
  band.style.background=color?color.hex:'transparent';
  band.title=(color?color.name:'No colour')+' · '+roles[index];
  band.setAttribute('aria-label',band.title);
  band.addEventListener('click',()=>{resistorState.selected=index;renderResistor();});
  body.appendChild(band);
 });
 $('bandCountLabel').textContent=resistorState.count+'-BAND';
 $('resistorTypeCaption').textContent=resistorState.count+'-BAND · IEC 60062';
 $('bandSlots').innerHTML='';
 roles.forEach((role,index)=>{
  const color=resistorColors.find(c=>c.id===resistorState.bands[index]);
  const slot=document.createElement('button');
  slot.type='button';slot.className='band-slot'+(index===resistorState.selected?' active':'');
  slot.innerHTML='<i class="slot-swatch"></i><span class="slot-name"></span><span class="slot-role"></span>';
  slot.querySelector('.slot-swatch').style.background=color?color.hex:'repeating-linear-gradient(45deg,#29384a 0 3px,#1b2838 3px 6px)';
  slot.querySelector('.slot-name').textContent=color?color.name:'Empty';
  slot.querySelector('.slot-role').textContent=role;
  slot.addEventListener('click',()=>{resistorState.selected=index;renderResistor();});
  $('bandSlots').appendChild(slot);
 });
 $('selectedBandLabel').textContent='EDIT: '+roles[resistorState.selected].toUpperCase();
 $('colorPalette').innerHTML='';
 allowedColors(resistorState.selected).forEach(color=>{
  const button=document.createElement('button');
  button.type='button';button.className='color-choice';button.innerHTML='<i></i><span></span>';
  button.querySelector('i').style.background=color.hex;
  button.querySelector('span').textContent=color.name;
  button.addEventListener('click',()=>{resistorState.bands[resistorState.selected]=color.id;renderResistor();});
  $('colorPalette').appendChild(button);
 });
 const value=resistorValue();
 if(!value){
  $('resistorResult').textContent='Choose valid colours';
  $('resistorPreviewValue').textContent='Choose your bands';
  $('resistorRange').textContent='Pick a colour for every band';
 }else{
  const toleranceAmount=value.ohms*value.tolerance/100;
  $('resistorResult').textContent=formatOhms(value.ohms)+' ±'+value.tolerance+'%';
  $('resistorPreviewValue').textContent=formatOhms(value.ohms)+' ±'+value.tolerance+'%';
  $('resistorRange').textContent=formatOhms(value.ohms-toleranceAmount)+' – '+formatOhms(value.ohms+toleranceAmount);
 }
 $('clearBand').disabled=!resistorState.bands[resistorState.selected];
 $('builderHint').textContent=resistorState.bands[resistorState.selected]?'Selected: '+roles[resistorState.selected]+'. Choose another colour or remove it.':'This band is empty. Pick a colour from the palette.';
}
function setBandCount(count){
 resistorState.count=count;resistorState.selected=0;
 resistorState.bands=count===4?['brown','black','red','gold']:['brown','black','black','red','brown'];
 document.querySelectorAll('.mode-btn').forEach(btn=>btn.classList.toggle('active',Number(btn.dataset.mode)===count));
 renderResistor();
}
document.querySelectorAll('.mode-btn').forEach(btn=>btn.addEventListener('click',()=>setBandCount(Number(btn.dataset.mode))));
$('clearBand').addEventListener('click',()=>{resistorState.bands[resistorState.selected]=null;renderResistor();});
$('resetResistor').addEventListener('click',()=>setBandCount(resistorState.count));
renderResistor();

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
