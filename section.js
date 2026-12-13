'use strict';
const $=id=>document.getElementById(id);
const specs={
 rectangle:['width','height'],tube:['width','height','thickness'],
 round:['diameter'],pipe:['diameter','thickness'],
 hBeam:['height','width','webThickness','flangeThickness'],channel:['height','width','webThickness','flangeThickness']
};
const inputs={
 width:['幅 b',10,350],height:['高さ h',10,350],diameter:['外径 D',10,350],
 thickness:['肉厚 t',.1,174.9],webThickness:['ウェブ厚 t_w',.1,349.9],flangeThickness:['フランジ厚 t_f',.1,174.9]
};
const presets={
 hBeam:[[100,100,6,8],[150,75,5,7],[200,100,5.5,8]],
 channel:[[75,40,5,7],[100,50,5,7.5],[125,65,6,8]]
};
const defaults={width:50,height:80,diameter:50,thickness:3,webThickness:5,flangeThickness:7};
const values=Object.fromEntries(Object.keys(specs).map(s=>[s,{...defaults}]));
const number=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:3});
const fmt=x=>number.format(x);
const raw=x=>String(Number(x.toPrecision(10)));
function calculate(kind,p){
 const {width:b,height:h,diameter:D,thickness:t,webThickness:tw,flangeThickness:tf}=p;
 if(kind==='round'||kind==='pipe'){
  const d=kind==='pipe'?D-2*t:0;
  return {b:D,h:D,cx:D/2,cy:D/2,A:Math.PI*(D**2-d**2)/4,Ix:Math.PI*(D**4-d**4)/64,Iy:Math.PI*(D**4-d**4)/64,
   area:kind==='pipe'?['π(D² − d²)/4（d = D − 2t）',`π × (${D}² − ${raw(d)}²)/4`]:['πD²/4',`π × ${D}²/4`],
   fx:kind==='pipe'?['π(D⁴ − d⁴)/64',`π × (${D}⁴ − ${raw(d)}⁴)/64`]:['πD⁴/64',`π × ${D}⁴/64`],
   fy:null,gx:['D/2',`${D}/2`],gy:['D/2',`${D}/2`],inner:d};
 }
 const rect=(w,d,x,y,sign=1)=>({w,d,x,y,sign});
 const parts=kind==='tube'?[rect(b,h,b/2,h/2),rect(b-2*t,h-2*t,b/2,h/2,-1)]:
  kind==='hBeam'||kind==='channel'?[rect(b,tf,b/2,tf/2),rect(tw,h-2*tf,kind==='channel'?tw/2:b/2,h/2),rect(b,tf,b/2,h-tf/2)]:
  [rect(b,h,b/2,h/2)];
 const sum=fn=>parts.reduce((result,q)=>result+q.sign*fn(q),0);
 const A=sum(q=>q.w*q.d);
 const cx=sum(q=>q.w*q.d*q.x)/A,cy=h/2;
 const I=(axis,center)=>sum(q=>(axis==='x'?q.w*q.d**3:q.d*q.w**3)/12+q.w*q.d*(q[axis==='x'?'y':'x']-center)**2);
 const signs=fn=>parts.map((q,i)=>(q.sign<0?' − ':i?' + ':'')+fn(q)).join('');
 const term=(q,axis,center)=>{
  const [w,d,z]=axis==='x'?[q.w,q.d,q.y]:[q.d,q.w,q.x];
  const base=`${raw(w)}×${raw(d)}³/12`;
  return z===center?base:`(${base} + ${raw(w)}×${raw(d)}×(${raw(z)} − ${raw(center)})²)`;
 };
 const closed=kind==='rectangle';
 return {b,h,cx,cy,A,Ix:I('x',cy),Iy:I('y',cx),parts,
  area:[closed?'bh':'Σ Aⱼ（空洞は負）',signs(q=>`${raw(q.w)}×${raw(q.d)}`)],
  fx:[closed?'bh³/12':'Σ [Iₓⱼ + Aⱼ(yⱼ − ȳ)²]',signs(q=>term(q,'x',cy))],
  fy:[closed?'hb³/12':'Σ [Iᵧⱼ + Aⱼ(xⱼ − x̄)²]',signs(q=>term(q,'y',cx))],
  gx:kind==='channel'?['Σ(Aⱼxⱼ)/A',`(${signs(q=>raw(q.w)+'×'+raw(q.d)+'×'+raw(q.x))})/${raw(A)}`]:['b/2',`${b}/2`],
  gy:['h/2',`${h}/2`]};
}
function draw(kind,p,r){
 const g=$('drawing'), ns='http://www.w3.org/2000/svg';
 g.replaceChildren();
 const add=(tag,attrs,label)=>{
  const el=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  if(label)el.textContent=label;
  g.append(el);
 };
 const scale=Math.min(170/r.b,122/r.h), w=r.b*scale,h=r.h*scale;
 const x=170-w/2,y=110-h/2;
 const paint={fill:'#c8def2',stroke:'#244963','stroke-width':1.5};
 const rect=(x,y,width,height,style)=>add('rect',{x,y,width,height,...style});
 const line=(x1,y1,x2,y2,extra={})=>add('line',{x1,y1,x2,y2,stroke:'#344e65',...extra});
 const text=(x,y,label,anchor='middle')=>add('text',{x,y,fill:'#152b40','font-size':13,'text-anchor':anchor,'font-family':'system-ui'},label);
 rect(0,0,340,256,{fill:'#eef4fa',rx:10});
 if(r.parts){
  for(const q of r.parts)rect(x+(q.x-q.w/2)*scale,y+h-(q.y+q.d/2)*scale,q.w*scale,q.d*scale,q.sign>0?paint:{...paint,fill:'#eef4fa'});
 }else{
  add('circle',{cx:170,cy:110,r:w/2,...paint});
  if(r.inner)add('circle',{cx:170,cy:110,r:r.inner*scale/2,...paint,fill:'#eef4fa'});
 }
 const dash={stroke:'#76501d','stroke-dasharray':'5 4'};
 line(65,110,269,110,dash);text(275,115,'x軸','start');
 const cx=x+r.cx*scale;
 line(cx,36,cx,178,dash);text(cx,30,'y軸');
 add('circle',{cx,cy:110,r:3,fill:'#76501d'});
 function horizontal(a,b,level){
  line(a,level,b,level);line(a,level-4,a,level+4);line(b,level-4,b,level+4);
 }
 horizontal(x,x+w,185);text(170,204,`${r.parts?'幅 b':'外径 D'} ${r.b} mm`);
 if(r.parts){
  line(x-13,y,x-13,y+h);line(x-17,y,x-9,y);line(x-17,y+h,x-9,y+h);
  text(5,24,`高さ h ${r.h} mm`,'start');
  line(x-13,y,55,29);
 }
 if(kind==='tube'||kind==='pipe'){
  const start=x+w, end=start-p.thickness*scale;
  const level=kind==='pipe'?110:110+(h-2*p.thickness*scale)/4;
  horizontal(end,start,level);
  line((end+start)/2,level,265,218);text(265,235,`肉厚 t ${p.thickness} mm`);
 }
 if(kind==='hBeam'||kind==='channel'){
  const tw=p.webThickness*scale,tf=p.flangeThickness*scale;
  const web=kind==='channel'?x:170-tw/2;
  const webLevel=110+(h-2*tf)/4;
  horizontal(web,web+tw,webLevel);line(web+tw/2,webLevel,83,220);text(83,239,`ウェブ ${p.webThickness} mm`);
  line(x+w+8,y,x+w+8,y+tf);line(x+w+4,y,x+w+12,y);line(x+w+4,y+tf,x+w+12,y+tf);
  line(x+w+8,y+tf/2,267,31);text(265,22,`フランジ ${p.flangeThickness} mm`);
 }
}
function update(){
 const kind=$('shape').value,p=values[kind];
 const fields=[...$('fields').querySelectorAll('input')];
 for(const input of fields)p[input.name]=input.valueAsNumber;
 const invalid=fields.find(input=>!input.validity.valid);
 let error='';
 if(invalid){
  const [name,min,max]=inputs[invalid.name];
  error=`${name}は ${min}〜${max} mm の範囲で入力してください。`;
 }else if(kind==='pipe'&&2*p.thickness>=p.diameter){
  error='肉厚は外径の半分未満にしてください。';
 }else if(kind==='tube'&&2*p.thickness>=Math.min(p.width,p.height)){
  error='肉厚は幅と高さのうち小さいほうの半分未満にしてください。';
 }else if(presets[kind]&&(p.webThickness>=p.width||2*p.flangeThickness>=p.height)){
  error='ウェブ厚は幅未満、フランジ厚は高さの半分未満にしてください。';
 }
 const valid=!error;
 $('error').textContent=error;
 $('results').replaceChildren();
 $('transfer').hidden=!valid;
 if(!valid){$('drawing').replaceChildren();return;}
 const r=calculate(kind,p);
 draw(kind,p,r);
 const strength=axis=>r.Ix===r.Iy?'':(axis==='x'?r.Ix>r.Iy:r.Iy>r.Ix)?'（強軸）':'（弱軸）';
 function row(label,value,unit,formula,substitution){
  const tr=$('results').insertRow();
  const th=document.createElement('th');th.scope='row';th.textContent=label;tr.append(th);
  const td=tr.insertCell(),strong=document.createElement('strong'),small=document.createElement('small');
  strong.textContent=fmt(value)+' '+unit;small.textContent=formula+' = '+substitution+' ≈ '+strong.textContent;td.append(strong,small);
 }
 row('断面積 A',r.A,'mm²',...r.area);
 row('図心 x̄',r.cx,'mm',...r.gx);row('図心 ȳ',r.cy,'mm',...r.gy);
 for(const [axis,I,c,expr] of [['x',r.Ix,Math.max(r.cy,r.h-r.cy),r.fx],['y',r.Iy,Math.max(r.cx,r.b-r.cx),r.fy??r.fx]]){
  row('I'+axis+strength(axis),I,'mm⁴',...expr);
  row('Z'+axis,I/c,'mm³','I / c',`${raw(I)} / ${raw(c)}`);
  row('i'+axis,Math.sqrt(I/r.A),'mm','√(I / A)',`√(${raw(I)} / ${raw(r.A)})`);
 }
 $('transfer').href='calc.html#model='+encodeURIComponent(JSON.stringify({
  format:'beam-play-lab',version:1,scale:0,baseline:null,
  model:{...p,section:kind,length:2,e:200,supports:[{x:0,type:'simple'},{x:100,type:'simple'}],loads:[{x:50,type:'point',force:1}],nodes:[{x:50}]}
 }));
}
function renderFields(){
 const kind=$('shape').value,p=values[kind];
 $('fields').replaceChildren(...specs[kind].map(key=>{
  const [name,min,max]=inputs[key],label=document.createElement('label'),input=document.createElement('input'),unit=document.createElement('span');
  Object.assign(input,{type:'number',name:key,min,max,step:'any',required:true,value:p[key]});
  unit.textContent='mm';label.append(name,input,unit);return label;
 }));
 update();
}
$('shape').addEventListener('change',()=>{
 const kind=$('shape').value;
 $('preset-wrap').hidden=!presets[kind];
 $('preset').replaceChildren(new Option('寸法例を選択',''),...(presets[kind]??[]).map((size,i)=>new Option((kind==='hBeam'?'H-':'C-')+size.join('×'),i)));
 renderFields();
});
$('preset').addEventListener('change',()=>{
 const kind=$('shape').value;
 if($('preset').value==='')return;
 presets[kind][Number($('preset').value)].forEach((value,i)=>{values[kind][specs[kind][i]]=value;});
 renderFields();
});
$('fields').addEventListener('input',()=>{$('preset').value='';update();});
function loadSharedSection(){
 const prefix='#model=';
 if(!location.hash.startsWith(prefix))return false;
 try{
  const payload=JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));
  const model=payload?.model, kind=model?.section??'rectangle';
  if(payload?.format!=='beam-play-lab'||payload.version!==1||!Object.hasOwn(specs,kind))return false;
  const dimensions={};
  for(const key of specs[kind]){
   const [,min,max]=inputs[key], value=model?.[key];
   if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)return false;
   dimensions[key]=value;
  }
  Object.assign(values[kind],dimensions);
  $('shape').value=kind;
  $('shape').dispatchEvent(new Event('change'));
  return true;
 }catch{
  return false;
 }
}
if(!loadSharedSection())renderFields();
window.addEventListener('hashchange',loadSharedSection);
