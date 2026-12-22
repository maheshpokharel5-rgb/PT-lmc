"use strict";
const malClone=x=>JSON.parse(JSON.stringify(x));
let malData=malClone(MAL_ORIGINAL);
function malValid(d){
 return d&&JSON.stringify(d.years)===JSON.stringify(MAL_ORIGINAL.years)&&JSON.stringify(d.classes)===JSON.stringify(MAL_ORIGINAL.classes)&&d.sqft===MAL_ORIGINAL.sqft&&d.years.includes(d.cutoff)&&Number.isFinite(d.penalty)&&d.penalty>=0&&d.penalty<=1&&d.rates.length===d.years.length&&d.rates.every(row=>Array.isArray(row)&&row.length===d.classes.length&&row.every(x=>x===null||typeof x==='number'&&Number.isFinite(x)&&x>=0));
}
try{const saved=JSON.parse(localStorage.getItem('lmc-malpot-rates-v1'));if(malValid(saved))malData=saved}catch{}
function malSave(){try{localStorage.setItem('lmc-malpot-rates-v1',JSON.stringify(malData))}catch{}}
function malArea(v,d=malData){
 const parts=['rop','ana','paisa','dam'].map(k=>v[k]??'');
 const hasParts=parts.some(x=>x!==''),hasSqft=(v.sqft??'')!=='';
 if(hasParts&&hasSqft)return {error:'क्षेत्रफल एउटै एकाइमा राख्नुहोस्।'};
 if(hasSqft){const n=Number(v.sqft);return Number.isFinite(n)&&n>0?{area:n/d.sqft}:{error:'क्षेत्रफल जाँच्नुहोस्।'}}
 const a=parts.map(Number);
 if(a.some(n=>!Number.isInteger(n)||n<0)||a[1]>15||a[2]>3||a[3]>3)return {error:'क्षेत्रफल जाँच्नुहोस्।'};
 const area=a[0]+a[1]/16+a[2]/64+a[3]/256;
 return area>0?{area}:{error:'क्षेत्रफल राख्नुहोस्।'};
}
function malParcel(v,d=malData){
 const a=malArea(v,d),cls=d.classes.indexOf(v.class),start=d.years.indexOf(v.start),end=d.years.indexOf(v.end);
 if(a.error)return a;
 if(cls<0)return {error:'जग्गाको वर्ग छान्नुहोस्।'};
 if(start<0||end<start)return {error:'सुरु र अन्तिम आर्थिक वर्ष जाँच्नुहोस्।'};
 const missing=d.years.slice(start,end+1).filter((y,i)=>!Number.isFinite(d.rates[start+i][cls])||d.rates[start+i][cls]<0);
 if(missing.length)return {error:'दर उपलब्ध छैन: '+missing.join(', ')};
 const cutoff=d.years.indexOf(d.cutoff);
 const annual=d.years.slice(start,end+1).map((year,i)=>{const rate=d.rates[start+i][cls],base=a.area*rate,penalty=start+i<=cutoff?base*d.penalty:0;return {year,cls,rate,base,penalty,total:base+penalty}});
 return {...a,annual,rate:annual.reduce((s,x)=>s+x.rate,0),base:annual.reduce((s,x)=>s+x.base,0),penalty:annual.reduce((s,x)=>s+x.penalty,0),total:annual.reduce((s,x)=>s+x.total,0)};
}
function malAnnual(results,d=malData){
 const map=new Map();
 for(const result of results)for(const row of result.annual){
  if(!map.has(row.year))map.set(row.year,{year:row.year,classes:Array(d.classes.length).fill(0),base:0,penalty:0,total:0});
  const t=map.get(row.year);t.classes[row.cls]+=row.base;t.base+=row.base;t.penalty+=row.penalty;t.total+=row.total;
 }
 if(!map.size)return [];
 const indices=[...map.keys()].map(y=>d.years.indexOf(y));
 return d.years.slice(Math.min(...indices),Math.max(...indices)+1).map(year=>map.get(year)||{year,classes:Array(d.classes.length).fill(0),base:0,penalty:0,total:0});
}
// DOM
let malSeq=0,malExportRows=[],malAnnualRows=[];
const malYears=[...MAL_ORIGINAL.years].reverse();
const MAL_DEFAULT_END='2082/2083';
const malKeys=['plot','class','start','end','rop','ana','paisa','dam','sqft'];
function malField(el,k){return el.querySelector('[data-m="'+k+'"]').value}
function malSet(el,k,v){el.querySelector('[data-mo="'+k+'"]').textContent=v}
function malOpen(el,open){
 el.classList.toggle('is-open',open);el.querySelector('.entry-toggle').setAttribute('aria-expanded',String(open));el.querySelector('.entry-body').hidden=!open;
}
function malAdd(){
 const box=$('malRows');if(box.children.length>=30)return;
 const el=document.createElement('article'),id='mal-entry-'+(++malSeq);
 el.className='entry mal-entry';
 el.innerHTML='<div class="entry-top"><button type="button" class="entry-toggle" aria-controls="'+id+'" aria-expanded="true"><span class="num"></span><span class="entry-heading"><span class="entry-title">जग्गाको विवरण</span><span class="entry-summary" data-mo="summary">विवरण राख्नुहोस्</span></span><span class="entry-amount" data-mo="amount"></span><span class="chevron" aria-hidden="true"></span></button><button type="button" class="small danger remove no-print">हटाउने</button></div><div class="entry-body" id="'+id+'"><div class="grid mal-select-grid"><label>कित्ता नं.<input data-m="plot" type="text" placeholder="वैकल्पिक" autocomplete="off"></label><label class="required-field">जग्गाको वर्ग<select required data-m="class">'+opts(MAL_ORIGINAL.classes,'वर्ग छान्नुहोस्')+'</select></label><label class="required-field">सुरु आ.व.<select required data-m="start">'+opts(malYears,'वर्ष छान्नुहोस्')+'</select></label><label class="required-field">अन्तिम आ.व.<select required data-m="end">'+opts(malYears,'वर्ष छान्नुहोस्')+'</select></label></div><p class="area-required-note">* क्षेत्रफल अनिवार्य — रोपनी/आना/पैसा/दाम वा वर्गफिटमध्ये एउटा विधि मात्र प्रयोग गर्नुहोस्।</p><div class="grid g5 area-fields">'+[['rop','रोपनी'],['ana','आना'],['paisa','पैसा'],['dam','दाम'],['sqft','वा वर्गफिट']].map(([k,t])=>'<label>'+t+'<input data-m="'+k+'" type="number" min="0" '+(k==='ana'?'max="15"':k==='paisa'||k==='dam'?'max="3"':'')+' step="'+(k==='sqft'?'any':'1')+'" placeholder="०"></label>').join('')+'</div><div class="mal-results"><div><span>कुल रोपनी</span><b data-mo="area">—</b></div><div><span>मूल कर</span><b data-mo="base">—</b></div><div><span>जरिवाना</span><b data-mo="penalty">—</b></div><div class="mal-result-total"><span>जम्मा मालपोत</span><b data-mo="total">—</b></div></div><p class="status" data-mo="error"></p></div>';
 el.querySelector('[data-m=end]').value=MAL_DEFAULT_END;
 for(const row of box.children)malOpen(row,false);
 box.append(el);malOpen(el,true);
 el.querySelector('.entry-toggle').onclick=()=>{const open=!el.classList.contains('is-open');for(const row of box.children)malOpen(row,false);if(open)malOpen(el,true)};
 el.querySelector('.remove').onclick=()=>{const open=el.classList.contains('is-open'),next=el.nextElementSibling||el.previousElementSibling;el.remove();if(open&&next)malOpen(next,true);malRenumber();malCalc()};
 el.addEventListener('input',malCalc);el.addEventListener('change',malCalc);
 malRenumber();malCalc();
}
function malRenumber(){
 const rows=[...$('malRows').children];rows.forEach((r,i)=>r.querySelector('.num').textContent=i+1);$('malCount').textContent='('+rows.length+'/३०)';$('malAdd').disabled=rows.length>=30;
}
function malCalc(){
 const entries=[],issues=[],valid=[];
 [...$('malRows').children].forEach((el,i)=>{
  const v=Object.fromEntries(malKeys.map(k=>[k,malField(el,k)])),active=Object.entries(v).some(([k,x])=>k==='end'?x!==MAL_DEFAULT_END&&x!=='':x!=='');
  const result=active?malParcel(v):null;const ok=result&&!result.error;
  const summary=[v.plot?'कित्ता '+v.plot:'',v.class?'वर्ग '+v.class:'',v.start&&v.end?v.start+'–'+v.end:'',ok?result.area.toFixed(4)+' रोपनी':''].filter(Boolean).join(' · ');
  malSet(el,'summary',summary||'विवरण राख्नुहोस्');malSet(el,'amount',ok?rs(result.total):'');malSet(el,'area',ok?result.area.toFixed(6):'—');
  for(const k of ['base','penalty','total'])malSet(el,k,ok?rs(result[k]):'—');
  malSet(el,'error',result?.error||'');if(active&&result.error){issues.push('जग्गा '+(i+1)+': '+result.error);malSet(el,'summary',(summary?summary+' · ':'')+result.error)}
  if(ok){valid.push(result);entries.push({v,result})}
 });
 const complete=valid.length>0&&!issues.length;
 const totals=Object.fromEntries(['area','base','penalty','total'].map(k=>[k,valid.reduce((a,x)=>a+x[k],0)]));
 $('malAreaTotal').textContent=complete?totals.area.toFixed(6):'—';
 $('malBase').textContent=complete?rs(totals.base):'—';$('malPenalty').textContent=complete?rs(totals.penalty):'—';$('malTotal').textContent=complete?rs(totals.total):'—';
 $('malStatus').classList.toggle('hidden',complete);$('malStatus').classList.toggle('error',issues.length>0);$('malStatus').textContent=issues.length?issues.join(' | '):'जग्गाको वर्ग, क्षेत्रफल र आर्थिक वर्ष छान्नुहोस्।';
 malExportRows=complete?entries:[];malAnnualRows=complete?malAnnual(valid):[];
 $('malAnnual').innerHTML=malAnnualRows.length?malAnnualRows.map(r=>'<tr><td>'+esc(r.year)+'</td>'+[...r.classes,r.base,r.penalty,r.total].map(x=>'<td>'+money(x)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="11" style="text-align:center;padding:20px">पूर्ण विवरण राखेपछि वर्षगत हिसाब देखिन्छ।</td></tr>';
 $('malAnnualTotal').innerHTML=complete?'<tr><td>जम्मा</td>'+MAL_ORIGINAL.classes.map((_,i)=>'<td>'+money(malAnnualRows.reduce((a,r)=>a+r.classes[i],0))+'</td>').join('')+['base','penalty','total'].map(k=>'<td>'+money(totals[k])+'</td>').join('')+'</tr>':'';
 $('malCsv').disabled=!complete;
 $('malPenaltyNote').textContent=malData.cutoff+' सम्म मूल करमा '+(malData.penalty*100).toLocaleString('en-IN')+'% एकपटक जरिवाना।';
}
function malReset(){if(!confirm('मालपोत गणना फारम खाली गर्ने?'))return;$('malRows').innerHTML='';malAdd()}
function malCsv(){
 if(!malExportRows.length)return;
 const rows=[['मालपोत गणना'],['कित्ता नं.','वर्ग','सुरु आ.व.','अन्तिम आ.व.','कुल रोपनी','कुल दर रु./रोपनी','मूल कर','जरिवाना','जम्मा'],...malExportRows.map(({v,result:r})=>[v.plot,v.class,v.start,v.end,r.area,r.rate,r.base,r.penalty,r.total]),[],['वर्षगत गणना'],['आर्थिक वर्ष',...MAL_ORIGINAL.classes,'मूल कर','जरिवाना','जम्मा'],...malAnnualRows.map(r=>[r.year,...r.classes,r.base,r.penalty,r.total]),['जम्मा',...MAL_ORIGINAL.classes.map((_,i)=>malAnnualRows.reduce((a,r)=>a+r.classes[i],0)),...['base','penalty','total'].map(k=>malAnnualRows.reduce((a,r)=>a+r[k],0))]];
 download('Lalitpur_Malpot_Calculation.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function showMalRates(){
 const i=malData.years.indexOf($('malRateYear').value);
 $('malRateTable').innerHTML=malData.classes.map((c,j)=>'<tr><td>'+esc(c)+'</td><td><input aria-label="'+esc(c)+' दर" data-mr="'+j+'" type="number" min="0" step="any" value="'+(malData.rates[i][j]??'')+'" placeholder="दर छैन"></td></tr>').join('');
 $('malRateTable').querySelectorAll('input').forEach(el=>el.onchange=()=>{const v=el.value===''?null:Number(el.value);if(v!==null&&(!Number.isFinite(v)||v<0)){showMalRates();return}malData.rates[i][Number(el.dataset.mr)]=v;malSave();malCalc()});
 $('malCutoff').value=malData.cutoff;$('malPenaltyRate').value=malData.penalty*100;
}
$('malRateYear').innerHTML=opts(malYears);$('malRateYear').value='2082/2083';$('malRateYear').onchange=showMalRates;
$('malCutoff').innerHTML=opts(malYears);$('malCutoff').onchange=()=>{if(!malData.years.includes($('malCutoff').value)){showMalRates();return}malData.cutoff=$('malCutoff').value;malSave();malCalc()};
$('malPenaltyRate').onchange=()=>{const v=Number($('malPenaltyRate').value);if($('malPenaltyRate').value===''||!Number.isFinite(v)||v<0||v>100){showMalRates();return}malData.penalty=v/100;malSave();malCalc()};
$('malRestore').onclick=()=>{if(confirm('मालपोतको मूल दर र जरिवाना फर्काउने?')){malData=malClone(MAL_ORIGINAL);malSave();showMalRates();malCalc()}};
$('malAdd').onclick=malAdd;$('malReset').onclick=malReset;$('malCsv').onclick=malCsv;$('malPrint').onclick=()=>window.print();
$('reset').onclick=()=>{if(!$('malpotPanel').classList.contains('hidden'))malReset();else reset()};
malAdd();
