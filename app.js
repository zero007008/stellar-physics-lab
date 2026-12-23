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

// Resistor colour-code decoder
const colorData = [
  ['black','Black',0,'#20242b'],['brown','Brown',1,'#8b542f'],['red','Red',2,'#d94b43'],
  ['orange','Orange',3,'#e98b35'],['yellow','Yellow',4,'#e8ca43'],['green','Green',5,'#4b9b65'],
  ['blue','Blue',6,'#477fc3'],['violet','Violet',7,'#8c64b4'],['grey','Grey',8,'#9299a2'],['white','White',9,'#f4f1e8']
];
const multipliers = [...colorData, ['gold','Gold',-1,'#c5a348'],['silver','Silver',-2,'#b6bdc6']];
const tolerance = {gold:'±5%',silver:'±10%',brown:'±1%',red:'±2%'};
function fillColorSelect(select, data) {
  select.innerHTML = data.map(item => '<option value="' + item[0] + '">' + item[1] + '</option>').join('');
}
fillColorSelect($('resBand1'), colorData);
fillColorSelect($('resBand2'), colorData);
fillColorSelect($('resBand3'), multipliers);
$('resBand1').value = 'brown'; $('resBand2').value = 'black'; $('resBand3').value = 'red';
function formatOhms(value) {
  if (value >= 1e6) return (value / 1e6).toPrecision(3).replace(/\.?0+$/,'') + ' MΩ';
  if (value >= 1e3) return (value / 1e3).toPrecision(3).replace(/\.?0+$/,'') + ' kΩ';
  return value.toLocaleString(undefined,{maximumFractionDigits:3}) + ' Ω';
}
function updateResistor() {
  const b1 = colorData.find(x => x[0] === $('resBand1').value);
  const b2 = colorData.find(x => x[0] === $('resBand2').value);
  const b3 = multipliers.find(x => x[0] === $('resBand3').value);
  const b4 = $('resBand4').value;
  const ohms = (b1[2] * 10 + b2[2]) * Math.pow(10,b3[2]);
  const result = formatOhms(ohms) + ' ' + tolerance[b4];
  $('resistorResult').textContent = result;
  $('resistorPreviewValue').textContent = result;
  [$('band1'),$('band2'),$('band3'),$('band4')].forEach((band,i) => {
    const key = [b1[0],b2[0],b3[0],b4][i];
    const entry = multipliers.find(x => x[0] === key);
    band.style.background = entry ? entry[3] : '#c5a348';
  });
}
['resBand1','resBand2','resBand3','resBand4'].forEach(id => $(id).addEventListener('change',updateResistor));
updateResistor();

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
