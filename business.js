"use strict";
(function(){
const D=BUSINESS_DATA, byId=new Map(D.rates.map(r=>[r.id,r])), groupNames=new Map(D.groups.map(g=>[g.id,g.name])),subNames=new Map(D.subgroups.map(g=>[g.id,g.name]));
const prefix='lmc-business-rates-v1';
let overrides={};
try{const raw=JSON.parse(localStorage.getItem(prefix)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const [key,v] of Object.entries(raw)){const [id,year]=key.split('|');if(byId.has(id)&&D.years.includes(year)&&(v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0))overrides[key]=v}}catch(e){}
const fmt=n=>n===null||n===undefined?'दर उपलब्ध छैन':money(n);
const key=(r,y)=>r.id+'|'+y;
const getRawRate=(r,y)=>{const k=key(r,y),i=D.years.indexOf(y);return i<0?null:Object.prototype.hasOwnProperty.call(overrides,k)?overrides[k]:r.rates[i]??null};
// Historical gaps use the last available prior fiscal year, never a future rate or assumed zero.
function getRateInfo(r,y){
 const direct=getRawRate(r,y),i=D.years.indexOf(y);
 if(direct!==null||i<0||i===D.years.length-1)return {rate:direct,sourceYear:null};
 for(let j=i-1;j>=0;j--){const rate=getRawRate(r,D.years[j]);if(rate!==null)return {rate,sourceYear:D.years[j]};}
 return {rate:null,sourceYear:null};
}
const getRate=(r,y)=>getRateInfo(r,y).rate;
const rateStatus=x=>x.rate===null?'दर उपलब्ध छैन':x.sourceYear?'अघिल्लो आ.व. '+x.sourceYear+' अनुसार लिएको':x.rate===0?'शून्य दर':'उपलब्ध';
const nep='०१२३४५६७८९';
const normalize=v=>String(v??'').normalize('NFC').replace(/[०-९]/g,n=>String(nep.indexOf(n))).replace(/[\u200b-\u200d\ufeff]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const label=(r,y)=>r.id+' · '+r.name+' — '+(getRate(r,y)===null?'दर उपलब्ध छैन':'रु. '+money(getRate(r,y)))+(r.unit==='वार्षिक'?'':' / '+r.unit);
const matches=(r,group,sub,query,y)=>{
 if(group&&r.group!==group||sub&&r.sub!==sub)return false;
 const rate=getRate(r,y),fields=[r.id,r.name,rate,rate===null?'':money(rate)].map(normalize);
 const words=normalize(query).split(' ').filter(Boolean);
 return words.every(w=>fields.some(f=>f.includes(w)||(w.replace(/,/g,'')!==''&&f.replace(/,/g,'').includes(w.replace(/,/g,'')))));
};
function replaceOptions(el,arr,blank,keep=true){const prev=keep?el.value:'';el.innerHTML=opts(arr,blank);el.value=arr.some(a=>a.value===prev)?prev:''}
function groupOptions(){return D.groups.map(g=>({value:g.id,label:g.id+' · '+g.name}))}
function subOptions(g){return D.subgroups.filter(s=>!g||s.group===g).map(s=>({value:s.id,label:(s.id.endsWith('-direct')?'':s.id+' · ')+s.name}))}
function calcRows(r,start,end,quantity){const si=D.years.indexOf(start),ei=D.years.indexOf(end);if(!r||si<0||ei<si||!Number.isFinite(quantity)||quantity<=0)return [];return D.years.slice(si,ei+1).map(y=>{const {rate,sourceYear}=getRateInfo(r,y),amount=rate===null?null:rate*quantity;return {year:y,rate,sourceYear,quantity,amount:Number.isFinite(amount)?amount:null}})}
const limited=r=>['प्रति शाखा','प्रति स्क्रिन','प्रति वर्गफिट'].includes(r?.unit);
let lastRows=[],lastRate=null;
function businessCalc(){
 const r=byId.get($('bizRate').value),start=$('bizStart').value,end=$('bizEnd').value,needsQty=limited(r);
 $('bizQtyLabel').hidden=!needsQty;$('bizQty').required=needsQty;$('bizQty').step=r?.unit==='प्रति वर्गफिट'?'any':'1';$('bizQtyLabel').firstChild.textContent=needsQty?r.unit+' परिमाण':'परिमाण';
 const qty=needsQty?Number($('bizQty').value):1,validQty=!needsQty||($('bizQty').value!==''&&Number.isFinite(qty)&&qty>0&&(r.unit==='प्रति वर्गफिट'||Number.isInteger(qty)));
 $('bizSelection').textContent=r?groupNames.get(r.group)+' / '+subNames.get(r.sub)+' / '+r.name+' · '+r.unit+(r.note?' · '+r.note:''):'';
 const rows=validQty?calcRows(r,start,end,qty):[],known=rows.filter(x=>x.amount!==null),complete=rows.length>0&&known.length===rows.length;
 const total=known.reduce((s,a)=>s+a.amount,0),status=$('bizStatus');
 let info='';
 if(!r)info='समूह, उपसमूह वा खोजबाट व्यवसायको दर छान्नुहोस्।';
 else if(D.years.indexOf(start)<0||D.years.indexOf(end)<D.years.indexOf(start))info='आर्थिक वर्षको क्रम मिलाउनुहोस्।';
 else if(!validQty)info='मान्य परिमाण राख्नुहोस्।';
 else if(!complete)info=''+(rows.length-known.length)+' वर्षको दर उपलब्ध छैन; उपलब्ध वर्षको उपजम्मा रु. '+money(total)+' मात्र हो। पूर्ण जम्मा निकाल्न दर सेटअपमा प्रमाणित दर राख्नुहोस्।';
 status.hidden=!info;status.textContent=info;status.classList.toggle('error',!!r&&!complete);
 $('bizLatest').textContent=r?fmt(getRate(r,end)):'—';$('bizYears').textContent=rows.length?known.length+' / '+rows.length:'—';$('bizTotal').textContent=complete?money(total):'—';
 $('bizAnnual').innerHTML=rows.length?rows.map(x=>'<tr><td>'+esc(x.year)+'</td><td>'+esc(fmt(x.rate))+'</td><td>'+esc(x.quantity)+'</td><td>'+esc(x.amount===null?'—':money(x.amount))+'</td><td class="'+(x.amount===null?'biz-missing':x.sourceYear?'biz-carried':'')+'">'+esc(rateStatus(x))+'</td></tr>').join(''):'<tr><td colspan="5" style="text-align:center;padding:18px">दर र आर्थिक वर्ष छान्नुहोस्।</td></tr>';
 $('bizAnnualTotal').innerHTML=rows.length?'<tr><td colspan="3">'+(complete?'जम्मा मूल कर':'उपलब्ध दरको उपजम्मा')+'</td><td>'+money(total)+'</td><td>'+known.length+' / '+rows.length+' वर्ष</td></tr>':'';
 $('bizCsv').disabled=!complete;lastRows=complete?rows:[];lastRate=r;
}
// A native select remains the calculation value; the accessible combobox is its searchable UI.
function makePicker(id,searchId,yearId,refresh,onSelect,allLabel){
 const select=$(id),input=$(id+'Input'),list=$(id+'List'),arrow=$(id+'Arrow'),clear=$(id+'Clear'),external=$(searchId),count=$(id+'Count');
 let active=-1,rows=[],opened=false;
 function draw(){
  const y=$(yearId).value;
  rows=[...select.options].filter(o=>o.value).map(o=>byId.get(o.value)).filter(Boolean);
  count.textContent=rows.length+' / '+D.rates.length+' दर';clear.hidden=!(select.value||external.value);
  list.innerHTML=(allLabel?'<div class="biz-combo-option" role="option" id="'+id+'OptAll" data-value="" aria-selected="'+(!select.value)+'"><span>'+esc(allLabel)+'</span></div>':'')+rows.map((r,i)=>'<div class="biz-combo-option" role="option" id="'+id+'Opt'+i+'" data-value="'+esc(r.id)+'" aria-selected="'+(r.id===select.value)+'"><span>'+esc(r.id+' · '+r.name)+'</span><b>'+esc(getRate(r,y)===null?'दर उपलब्ध छैन':'रु. '+money(getRate(r,y)))+ (r.unit==='वार्षिक'?'':' / '+esc(r.unit))+'</b></div>').join('');
  if(!rows.length)list.insertAdjacentHTML('beforeend','<div class="biz-combo-empty">मिल्ने व्यवसाय दर भेटिएन।</div>');
  active=-1;input.removeAttribute('aria-activedescendant');
 }
 function show(){opened=true;list.hidden=false;input.setAttribute('aria-expanded','true');arrow.setAttribute('aria-label','दर सूची बन्द गर्ने');draw()}
 function close(){opened=false;list.hidden=true;input.setAttribute('aria-expanded','false');arrow.setAttribute('aria-label','दर सूची खोल्ने');input.removeAttribute('aria-activedescendant');active=-1;display()}
 function display(){const r=byId.get(select.value);input.value=r?label(r,$(yearId).value):external.value}
 function sync(){draw();if(!opened)display()}
 function choose(value){select.value=value;clear.hidden=!(select.value||external.value);onSelect();close()}
 function typeFrom(source){select.value='';if(source===input)external.value=input.value;else input.value=external.value;refresh();show()}
 function keydown(e){
  if(e.key==='Escape'){if(opened){e.preventDefault();close()}return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();if(!opened)show();
   const options=[...list.querySelectorAll('[role="option"]')];if(!options.length)return;
   active=active<0?(e.key==='ArrowDown'?0:options.length-1):Math.max(0,Math.min(options.length-1,active+(e.key==='ArrowDown'?1:-1)));
   options.forEach((opt,i)=>opt.classList.toggle('active',i===active));
   input.setAttribute('aria-activedescendant',options[active].id);options[active].scrollIntoView({block:'nearest'});
  }else if(e.key==='Enter'&&opened){
   const options=[...list.querySelectorAll('[role="option"]')];if(active>=0&&options[active]){e.preventDefault();choose(options[active].dataset.value)}else if(rows.length===1){e.preventDefault();choose(rows[0].id)}
  }else if(e.key==='Tab'&&opened)close();
 }
 input.addEventListener('focus',()=>{input.value=external.value;input.select();show()});
 input.addEventListener('click',()=>{if(!opened){input.value=external.value;input.select();show()}});
 input.addEventListener('input',()=>typeFrom(input));
 external.addEventListener('input',()=>typeFrom(external));
 input.addEventListener('keydown',keydown);external.addEventListener('keydown',keydown);
 clear.addEventListener('mousedown',e=>e.preventDefault());
 clear.addEventListener('click',()=>{select.value='';external.value='';input.value='';refresh();input.focus();show()});
 arrow.addEventListener('mousedown',e=>e.preventDefault());
 arrow.addEventListener('click',()=>{if(opened)close();else{input.focus();input.value=external.value;input.select();show()}});
 list.addEventListener('mousedown',e=>e.preventDefault());
 list.addEventListener('click',e=>{const item=e.target.closest('[data-value]');if(item)choose(item.dataset.value)});
 document.addEventListener('pointerdown',e=>{if(opened&&!list.contains(e.target)&&!input.contains(e.target)&&!arrow.contains(e.target)&&!clear.contains(e.target)&&e.target!==external)close()});
 return {sync,close};
}
let mainPicker,setupPicker;
function refreshMain(resetSub=false){const g=$('bizGroup').value;if(resetSub)$('bizSub').value='';replaceOptions($('bizSub'),subOptions(g),'सबै उपसमूह');const y=$('bizEnd').value;replaceOptions($('bizRate'),D.rates.filter(r=>matches(r,g,$('bizSub').value,$('bizSearch').value,y)).map(r=>({value:r.id,label:label(r,y)})),'दर छान्नुहोस्');mainPicker?.sync();businessCalc()}
function setupResult(){return D.rates.filter(r=>matches(r,$('bizSetupGroup').value,$('bizSetupSub').value,$('bizSetupSearch').value,$('bizRateYear').value))}
function renderSetup(){const y=$('bizRateYear').value,id=$('bizSetupRate').value,rows=setupResult().filter(r=>!id||r.id===id);$('bizSetupCount').textContent=rows.length+' दर · '+y;
 $('bizSetupTable').innerHTML=rows.length?rows.map(r=>'<tr><td>'+esc(r.id)+'</td><td>'+esc(groupNames.get(r.group)+' / '+subNames.get(r.sub))+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.unit)+'</td><td><input type="number" min="0" step="any" data-business-rate="'+esc(r.id)+'" aria-label="'+esc(r.name+' '+y)+'" placeholder="खाली" value="'+(getRawRate(r,y)??'')+'">'+(getRateInfo(r,y).sourceYear?'<small class="biz-carried">रु. '+esc(money(getRate(r,y)))+' · '+esc(rateStatus(getRateInfo(r,y)))+'</small>':'')+'</td></tr>').join(''):'<tr><td colspan="5">कुनै दर भेटिएन।</td></tr>';
}
function refreshSetup(resetSub=false){if(typeof rateUnlocked!=='undefined'&&!rateUnlocked)return;const g=$('bizSetupGroup').value;if(resetSub)$('bizSetupSub').value='';replaceOptions($('bizSetupSub'),subOptions(g),'सबै उपसमूह');replaceOptions($('bizSetupRate'),setupResult().map(r=>({value:r.id,label:label(r,$('bizRateYear').value)})),'सबै दर');setupPicker?.sync();renderSetup()}
window.businessRefresh=()=>refreshMain();window.businessSetupRefresh=()=>refreshSetup();
function save(){try{localStorage.setItem(prefix,JSON.stringify(overrides));return true}catch(e){alert('दर यस ब्राउजरमा सुरक्षित गर्न सकिएन। खुला पृष्ठमा मात्र परिवर्तन लागू हुन्छ।');return false}}
function resetMain(){if(!confirm('व्यवसाय करको फारम खाली गर्ने?'))return;$('bizStart').value=D.years.at(-1);$('bizEnd').value=D.years.at(-1);$('bizGroup').value='';$('bizSub').value='';$('bizSearch').value='';$('bizRate').value='';$('bizQty').value='';mainPicker?.close();refreshMain()}
for(const id of ['bizStart','bizEnd','bizRateYear'])$(id).innerHTML=D.years.map(y=>'<option value="'+y+'">'+y+'</option>').join('');
$('bizStart').value=$('bizEnd').value=$('bizRateYear').value=D.years.at(-1);
replaceOptions($('bizGroup'),groupOptions(),'सबै समूह');replaceOptions($('bizSetupGroup'),groupOptions(),'सबै समूह');
$('bizGroup').onchange=()=>refreshMain(true);$('bizSub').onchange=()=>refreshMain();$('bizStart').onchange=businessCalc;$('bizEnd').onchange=()=>refreshMain();$('bizRate').onchange=()=>{$('bizQty').value='';businessCalc()};$('bizQty').oninput=businessCalc;
$('bizSetupGroup').onchange=()=>refreshSetup(true);$('bizSetupSub').onchange=()=>refreshSetup();$('bizRateYear').onchange=()=>refreshSetup();$('bizSetupRate').onchange=renderSetup;
mainPicker=makePicker('bizRate','bizSearch','bizEnd',()=>refreshMain(),()=>{$('bizQty').value='';businessCalc()});
setupPicker=makePicker('bizSetupRate','bizSetupSearch','bizRateYear',()=>refreshSetup(),renderSetup,'सबै मिल्ने दर');
$('bizSetupTable').addEventListener('change',e=>{if(!e.target.matches('[data-business-rate]')||!rateUnlocked)return;const r=byId.get(e.target.dataset.businessRate),y=$('bizRateYear').value,v=e.target.value===''?null:Number(e.target.value);if(!r||!D.years.includes(y)||v!==null&&(!Number.isFinite(v)||v<0)){e.target.value=getRawRate(r,y)??'';return;}overrides[key(r,y)]=v;save();refreshMain();refreshSetup()});
$('bizRateRestore').onclick=()=>{if(!rateUnlocked||!confirm('व्यवसाय करका सबै स्थानीय संशोधित दर हटाएर Excel को मूल दर फर्काउने?'))return;overrides={};save();refreshSetup();refreshMain()};
$('bizReset').onclick=resetMain;$('bizPrint').onclick=()=>window.print();
const origReset=$('reset').onclick;$('reset').onclick=()=>{if(!$('businessPanel').classList.contains('hidden'))resetMain();else origReset()};
$('bizCsv').onclick=()=>{if(!lastRows.length||!lastRate)return;const rows=[['व्यवसाय कर',lastRate.id,lastRate.name,lastRate.unit],['आ.व.','दर','परिमाण','मूल कर','अवस्था'],...lastRows.map(r=>[r.year,r.rate,r.quantity,r.amount,rateStatus(r)]),['जम्मा','','',lastRows.reduce((s,r)=>s+r.amount,0),'']];download('Lalitpur_Business_Tax.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')};
$('bizRateExport').onclick=()=>{if(!rateUnlocked)return;const y=$('bizRateYear').value,rows=[['आ.व.','ऐन क्र.सं.','समूह','उपसमूह','व्यवसाय','एकाइ','दर','अवस्था'],...setupResult().map(r=>[y,r.id,groupNames.get(r.group),subNames.get(r.sub),r.name,r.unit,getRate(r,y),rateStatus(getRateInfo(r,y))])];download('Lalitpur_Business_Rates_'+y.replace('/','-')+'.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')};
refreshMain();
})();
