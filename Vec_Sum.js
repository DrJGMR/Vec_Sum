// Vector Addition (2–4 vectors) — p5.js with dropdown selectors
// - Input Type: Polar (r, θ°) or Cartesian (x, y)
// - Method: Parallelogram (2), Polygon (2–4), Analytical (components)
// - Grid + axes + constructions + resultant + step-by-step text

const MAXV = 4;

// UI
let typeSel, methodSel, countSlider, scaleSlider, stepsArea, statusDiv;
let vLabels = [], magIn = [], angIn = [], xIn = [], yIn = [];

// State
let currentType = 'Polar';    // 'Polar' | 'Cartesian'
let methodIndex = 1;          // 0=Parallelogram, 1=Polygon, 2=Analytical
let vectorCount = 3;          // 2..4

// Data
let vx = Array(MAXV).fill(0);
let vy = Array(MAXV).fill(0);
let rr = Array(MAXV).fill(0);
let th = Array(MAXV).fill(0);

let Rx=0, Ry=0, Rmag=0, Rdeg=0;

function setup() {
  createCanvas(1200, 720);
  pixelDensity(1);

  // --- UI root (works in PDE or browser) ---
  let ui = select('#ui');
  if (!ui) { ui = createDiv().id('ui'); ui.position(10,10); } // PDE fallback
  ui.addClass('card');

  createElement('h3','Vector Addition — 2 to 4 vectors').parent(ui).style('margin','0 0 6px 0');
  createDiv('Select input type and method. Enter values for V1…V4. <br>Parallelogram uses only the first two vectors.')
    .addClass('ui').parent(ui);

  statusDiv = createDiv('').addClass('ui').parent(ui).style('color','#0a5');

  // --- Input Type (dropdown) ---
  createSpan('Input Type: ').addClass('ui labelBlue').parent(ui);
  typeSel = createSelect().addClass('ui').parent(ui);
  typeSel.option('Polar', 'Polar');
  typeSel.option('Cartesian', 'Cartesian');
  typeSel.selected('Polar');
  typeSel.changed(() => {
    currentType = typeSel.value();
    toggleTypeInputs();
    computeAll();
  });

  // --- Method (dropdown) ---
  createSpan('Method: ').addClass('ui labelBlue').parent(ui);
  methodSel = createSelect().addClass('ui').parent(ui);
  methodSel.option('Parallelogram', '0');
  methodSel.option('Polygon', '1');
  methodSel.option('Analytical', '2');
  methodSel.selected('1');
  methodSel.changed(() => {
    methodIndex = int(methodSel.value());     // 0/1/2
    if (methodIndex === 0 && vectorCount !== 2) {
      vectorCount = 2;
      countSlider.value(2);
      updateRowsVisibility();
    }
    computeAll();
  });

  // --- Count + Scale ---
  createDiv().addClass('ui').parent(ui).html('<span class="labelBlue">Vector Count: </span>');
  countSlider = createSlider(2, 4, vectorCount, 1).parent(ui);
  countSlider.input(() => {
    vectorCount = int(countSlider.value());
    updateRowsVisibility();
    computeAll();
  });

  createDiv().addClass('ui').parent(ui).html('<span class="labelBlue">Scale (px/unit): </span>');
  scaleSlider = createSlider(1, 100, 40, 1).parent(ui);

  // --- Inputs for up to 4 vectors ---
  createDiv('<hr>').parent(ui);
  for (let i=0; i<MAXV; i++) {
    const row = createDiv().addClass('ui row').parent(ui);
    vLabels[i] = createSpan('V'+(i+1)+':').parent(row);

    magIn[i] = createInput('').attribute('placeholder','r').parent(row);
    angIn[i] = createInput('').attribute('placeholder','θ (deg)').parent(row);
    xIn[i]   = createInput('').attribute('placeholder','x').parent(row);
    yIn[i]   = createInput('').attribute('placeholder','y').parent(row);

    [magIn[i], angIn[i], xIn[i], yIn[i]].forEach(el => el.input(computeAll));
  }

  createDiv('<hr>').parent(ui);
  stepsArea = createElement('textarea').addClass('ui').parent(ui).attribute('readonly', true);

  // --- Defaults (so you see something immediately) ---
  // Polar examples: V1..V3, V4 empty
  magIn[0].value('200'); angIn[0].value('30');    // V1
  magIn[1].value('300'); angIn[1].value('135');   // V2
  magIn[2].value('155'); angIn[2].value('235');   // V3

  toggleTypeInputs();     // start in Polar
  updateRowsVisibility(); // show 3 rows initially
  computeAll();
}

function draw() {
  background(250);
  drawGraph();
  drawLegend();
}

// --------------- UI helpers ---------------
function toggleTypeInputs() {
  const polar = (currentType === 'Polar');
  for (let i=0; i<MAXV; i++) {
    if (polar) { magIn[i].show(); angIn[i].show(); xIn[i].hide(); yIn[i].hide(); }
    else       { magIn[i].hide(); angIn[i].hide(); xIn[i].show(); yIn[i].show(); }
  }
}

function updateRowsVisibility() {
  for (let i=0; i<MAXV; i++) {
    const vis = i < vectorCount ? 'inline-block' : 'none';
    vLabels[i].style('display', vis);
    magIn[i].style('display', vis);
    angIn[i].style('display', vis);
    xIn[i].style('display', vis);
    yIn[i].style('display', vis);
  }
}

// --------------- Compute & steps ----------
function computeAll() {
  const polar = (currentType === 'Polar');

  for (let i=0; i<MAXV; i++) {
    if (polar) {
      const mag = f(magIn[i].value());
      const ang = f(angIn[i].value());
      const rad = radians(ang);
      vx[i] = mag * cos(rad);
      vy[i] = mag * sin(rad);
      rr[i] = mag;
      th[i] = normDeg(ang);
    } else {
      vx[i] = f(xIn[i].value());
      vy[i] = f(yIn[i].value());
      rr[i] = Math.hypot(vx[i], vy[i]);
      th[i] = normDeg(degrees(Math.atan2(vy[i], vx[i])));
    }
  }

  const useN = (methodIndex === 0) ? 2 : vectorCount;

  Rx = 0; Ry = 0;
  for (let i=0; i<useN; i++) { Rx += vx[i]; Ry += vy[i]; }
  Rmag = Math.hypot(Rx, Ry);
  Rdeg = normDeg(degrees(Math.atan2(Ry, Rx)));

  updateSteps(useN);

  // On-canvas status so you don't need any console
  statusDiv.html(`Status → Type: <b>${currentType}</b> | Method idx: <b>${methodIndex}</b> | Count: <b>${vectorCount}</b> | R=(${nf(Rx,0,2)}, ${nf(Ry,0,2)})`);
}

function updateSteps(useN) {
  let s = '';
  s += `Method: ${methodIndex===0?'Parallelogram (2 vectors)':
               methodIndex===1?'Polygon (2–4 vectors)':'Analytical (components)'}   |   Input: ${currentType}\n`;

  if (methodIndex === 2) { // Analytical
    s += `\nComponents per vector (Ax, Ay):\n`;
    for (let i=0; i<useN; i++) {
      s += `V${i+1}: ( ${nf(vx[i],0,2)}, ${nf(vy[i],0,2)} ) | r=${nf(rr[i],0,2)}, θ=${nf(th[i],0,2)}°\n`;
    }
    s += `\nSum of components:\n`;
    s += `Rx = ΣAx = ${nf(Rx,0,2)}\n`;
    s += `Ry = ΣAy = ${nf(Ry,0,2)}\n`;
    s += `\nResultant:\n|R| = ${nf(Rmag,0,2)}   θ = ${nf(Rdeg,0,2)}°\n`;
  } else {
    s += `\nUsing ${methodIndex===0?'parallelogram with V1 & V2 only.':'head-to-tail polygon chaining V1..V'+useN+'.'}\n`;
    s += `Resultant: |R| = ${nf(Rmag,0,2)}, θ = ${nf(Rdeg,0,2)}°\n`;
  }

  stepsArea.value(s);
}

// --------------- Drawing ------------------
function drawGraph() {
  const left=560, top=20, right=width-20, bottom=height-220;
  const w=right-left, h=bottom-top;
  const ox=left+w/2, oy=top+h/2;
  const S=scaleSlider.value();

  // frame & grid
  noFill(); stroke(220); rect(left, top, w, h);
  stroke(235);
  for (let x=ox; x<=right; x+=S) line(x, top, x, bottom);
  for (let x=ox; x>=left;  x-=S) line(x, top, x, bottom);
  for (let y=oy; y<=bottom; y+=S) line(left, y, right, y);
  for (let y=oy; y>=top;    y-=S) line(left, y, right, y);

  // axes
  stroke(60); strokeWeight(2);
  line(left, oy, right, oy);
  line(ox, top, ox, bottom);
  arrow(right-12, oy, right, oy);
  arrow(ox, top+12, ox, top);

  const useN = (methodIndex===0) ? 2 : vectorCount;

  if (methodIndex === 1) { // Polygon
    let cx = ox, cy = oy;
    for (let i=0; i<useN; i++) {
      const nx = cx + vx[i]*S;
      const ny = cy - vy[i]*S;
      strokeWeight(4); stroke(colorFor(i));
      line(cx, cy, nx, ny); arrow(cx, cy, nx, ny);
      cx = nx; cy = ny;
    }
    stroke(0,140,0); strokeWeight(5);
    line(ox, oy, cx, cy); arrow(ox, oy, cx, cy);

  } else if (methodIndex === 0) { // Parallelogram
    const ax = vx[0]*S, ay = -vy[0]*S;
    const bx = vx[1]*S, by = -vy[1]*S;

    strokeWeight(4);
    stroke(colorFor(0)); line(ox, oy, ox+ax, oy+ay); arrow(ox, oy, ox+ax, oy+ay);
    stroke(colorFor(1)); line(ox, oy, ox+bx, oy+by); arrow(ox, oy, ox+bx, oy+by);

    stroke(120); strokeWeight(2);
    dashed(ox+ax, oy+ay, ox+ax+bx, oy+ay+by, 10, 8);
    dashed(ox+bx, oy+by, ox+ax+bx, oy+ay+by, 10, 8);

    stroke(0,140,0); strokeWeight(5);
    line(ox, oy, ox+ax+bx, oy+ay+by); arrow(ox, oy, ox+ax+bx, oy+ay+by);

  } else { // Analytical
    for (let i=0; i<useN; i++) {
      const nx = ox + vx[i]*S;
      const ny = oy - vy[i]*S;
      stroke(colorFor(i), 220); strokeWeight(4);
      line(ox, oy, nx, ny); arrow(ox, oy, nx, ny);
    }
    const rx = ox + Rx*S, ry = oy - Ry*S;
    stroke(0,140,0); strokeWeight(5);
    line(ox, oy, rx, ry); arrow(ox, oy, rx, ry);
  }

  // labels
  noStroke(); fill(40); textAlign(LEFT, CENTER);
  text('x', right-16, oy-14);
  textAlign(CENTER, TOP); text('y', ox+14, top+4);
}

function drawLegend() {
  const x=20, y=height-222;
  fill(20); textSize(16); textAlign(LEFT, TOP);
  text('Legend / Info', x, y);
  textSize(13); fill(60);
  text('V1..V4 colors: ', x, y+22);
  const xs = x+105, ys = y+22;
  noStroke();
  for (let i=0; i<4; i++) { fill(colorFor(i)); rect(xs+i*26, ys, 18, 12); }
  fill(0,140,0); rect(xs+4*26, ys, 18, 12); fill(40);
  text('  = Resultant R', xs+4*26+22, ys-1);
}

// --------------- Helpers ------------------
function colorFor(i){
  const c = [ color(0,122,255), color(255,149,0), color(155,89,182), color(255,45,85) ];
  return c[i % c.length];
}
function arrow(x1,y1,x2,y2){
  line(x1,y1,x2,y2);
  const a=Math.atan2(y1-y2,x1-x2), L=12, ang=radians(25);
  line(x2,y2, x2+L*Math.cos(a+ang), y2+L*Math.sin(a+ang));
  line(x2,y2, x2+L*Math.cos(a-ang), y2+L*Math.sin(a-ang));
}
function dashed(x1,y1,x2,y2,dash,gap){
  const dx=x2-x1, dy=y2-y1, d=Math.hypot(dx,dy); if(d===0) return;
  const ux=dx/d, uy=dy/d; let pos=0, draw=true;
  while(pos<d){
    const step=draw?dash:gap;
    const nx1=x1+ux*pos, ny1=y1+uy*pos;
    const nx2=x1+ux*Math.min(d,pos+step), ny2=y1+uy*Math.min(d,pos+step);
    if(draw) line(nx1,ny1,nx2,ny2);
    draw=!draw; pos+=step;
  }
}
function f(s){ const v=parseFloat((s||'').trim()); return isNaN(v)?0:v; }
function normDeg(a){ let x=a%360; if(x<0) x+=360; return x; }
