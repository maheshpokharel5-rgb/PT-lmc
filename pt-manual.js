"use strict";
/* Manual land valuation: workbook B5 is a fixed total used for every selected FY. */
function manualReport(land,houses,start,end,landAcq=-Infinity,landLast=Infinity){
 if(!Number.isFinite(land)||land<0||!ORIGINAL.years.includes(start)||!ORIGINAL.years.includes(end)||fy(start)>fy(end))return [];
 return report([],houses,start,end).map(row=>{
  const y=fy(row.y),activeLand=land>0&&y>=landAcq&&y<=landLast,landValue=activeLand?land:0,active=activeLand||houses.some(h=>structureActive(h,y)),fees=serviceFees(houses,y,active);
  const value=row.net===null?null:landValue+row.net;
  const t=value===null?null:active?tax(value,y):0;
  const pen=t===null?null:(y<=2081?t*.15:0);
  return {...row,...fees,land:landValue,value,t,pen,total:t===null||fees.service===null?null:t+pen+fees.service};
 });
}
let manualSeq=0,manualResults=[];
function manualRenumber(){
 let rows=[...$('manualHouseRows').children];
 rows.forEach((el,i)=>el.querySelector('.num').textContent=i+1);
 $('manualHouseCount').textContent='('+rows.length+'/१५)';
 $('manualAddHouse').disabled=rows.length>=15;
}
function manualAddHouse(){
 const parent=$('manualHouseRows');if(parent.children.length>=15)return;
 const id='manual-house-'+(++manualSeq);
 const el=document.createElement('article');el.className='entry manual-entry';
 el.innerHTML='<div class="entry-top"><button type="button" class="entry-toggle" aria-controls="'+id+'" aria-expanded="true"><span class="num"></span><span class="entry-heading"><span class="entry-title">संरचनाको विवरण</span><span class="entry-summary" data-mo="summary">विवरण राख्नुहोस्</span></span><span class="entry-amount" data-mo="amount"></span><span class="chevron" aria-hidden="true"></span></button><button class="small danger remove no-print" type="button">हटाउने</button></div><div class="entry-body" id="'+id+'"><div class="grid house-group-grid"><label class="required-field">निर्माण आ.व.<select required data-manual="built">'+opts(data.buildYears.slice().sort((a,b)=>fy(b)-fy(a)))+'</select></label><label class="required-field">संरचनाको प्रकार<select required data-manual="type">'+opts(data.houses.map(x=>x.name))+'</select></label><label class="required-field">क्षेत्रफल (वर्गफिट)<input required data-manual="sqft" type="number" min="0" step="any" placeholder="०"></label><label title="निर्माण आ.व.">प्राप्ति आ.व.<select data-manual="acq">'+opts(data.buildYears.slice().sort((a,b)=>fy(b)-fy(a)),'निर्माण आ.व.')+'</select></label><label class="required-field">घर नं.<select required data-manual="house">'+opts(houseIds(15),'घर छान्नुहोस्')+'</select></label><label class="required-field">संरचनाको भूमिका<select required data-manual="role">'+opts(['मुख्य','सहायक'],'भूमिका छान्नुहोस्')+'</select></label><label>अन्तिम आ.व.<select data-manual="last" title="खाली भए गणना अन्तिम आ.व.सम्म">'+opts(data.buildYears.slice().sort((a,b)=>fy(b)-fy(a)),'गणना अन्तिम आ.व.')+'</select></label><label>वैकल्पिक दर<select data-manual="alt">'+opts(data.houses.map(x=>x.name),'आवश्यक भए मात्र')+'</select></label></div><div class="manual-house-value"><span>अन्तिम संरचना मूल्य (ह्रासअघि / खुद मूल्य)</span><b data-mo="value">—</b></div><div class="manual-house-value"><span>संरचना प्रकारको विद्युत दर</span><b data-mo="electricity">—</b></div><div class="manual-house-value"><span>घरको वार्षिक सेवा शुल्क (मुख्य संरचनामा)</span><b data-mo="structurefee">—</b></div><p class="status" data-mo="error"></p></div>';
 for(const row of parent.children)setEntryOpen(row,false);
 parent.append(el);setEntryOpen(el,true);
 el.querySelector('.entry-toggle').onclick=()=>{const open=!el.classList.contains('is-open');for(const row of parent.children)setEntryOpen(row,false);if(open)setEntryOpen(el,true)};
 el.querySelector('.remove').onclick=()=>{const wasOpen=el.classList.contains('is-open'),next=el.nextElementSibling||el.previousElementSibling;el.remove();if(wasOpen&&next)setEntryOpen(next,true);manualRenumber();manualCalc()};
 const changed=e=>{if(e.target.matches('[data-manual="built"]'))applyStructureDefaults(el,'data-manual','manualHouseRows',15);manualCalc()};el.addEventListener('input',changed);el.addEventListener('change',changed);manualRenumber();manualCalc();
}
function manualCalc(){
 const raw=$('manualLand').value,land=Number(raw),start=$('manualStart').value,end=$('manualEnd').value,issues=[],houses=[];
 const landAcq=$('manualLandAcq').value,landLast=$('manualLandLast').value,landPeriodError=assetPeriodError(landAcq,landLast);if(landPeriodError)issues.push('जग्गा: '+landPeriodError);
 const periodOk=ORIGINAL.years.includes(start)&&ORIGINAL.years.includes(end)&&fy(start)<=fy(end);
 if(raw===''||!Number.isFinite(land)||land<0)issues.push('जग्गाको जम्मा मूल्याङ्कन रकम राख्नुहोस् (जग्गा नभए ०)।');
 if(!periodOk)issues.push('सुरु र अन्तिम आर्थिक वर्ष जाँच्नुहोस्।');
 [...$('manualHouseRows').children].forEach((el,i)=>{
  const v=Object.fromEntries(['house','role','built','type','sqft','acq','last','alt'].map(k=>[k,el.querySelector('[data-manual="'+k+'"]').value]));
  const active=Object.values(v).some(x=>x!==''),rate=data.houses.find(x=>x.name===(v.alt||v.type)),h={rate,built:fy(v.built),sqft:Number(v.sqft),type:v.type,house:v.house,role:v.role,acq:v.acq?fy(v.acq):-Infinity,last:v.last?fy(v.last):Infinity,el};
  let error='',value=null;
  if(active){
   if(!v.built||!v.type||!rate)error='निर्माण आ.व. र प्रकार छान्नुहोस्।';
   else if(!Number.isFinite(h.sqft)||h.sqft<=0)error='क्षेत्रफल वर्गफिटमा राख्नुहोस्।';
   else if(!houseIds(15).includes(v.house)||!['मुख्य','सहायक'].includes(v.role))error='घर नं. र भूमिका छान्नुहोस्।';
   else if(assetPeriodError(v.acq,v.last,h.built))error=assetPeriodError(v.acq,v.last,h.built);
   else if(periodOk&&ORIGINAL.years.filter(y=>fy(y)>=fy(start)&&fy(y)<=fy(end)).some(y=>houseValue(h,fy(y))===null))error='दर वा ह्रासकट्टी जाँच्नुहोस्।';
   if(!error){houses.push(h);if(periodOk)value=houseValue(h,fy(end))}
   else issues.push('संरचना '+(i+1)+': '+error);
  }
  const summary=[v.house,v.role,v.type,v.built?v.built+' आ.व.':'',v.acq?'प्राप्ति '+v.acq:'',v.last?'अन्तिम '+v.last:'',v.sqft?Number(v.sqft).toLocaleString('en-IN')+' वर्गफिट':'',error].filter(Boolean).join(' · ');
  el.querySelector('[data-mo=summary]').textContent=summary||'विवरण राख्नुहोस्';
  el.querySelector('[data-mo=amount]').textContent=value?rs(value.net):'';
  el.querySelector('[data-mo=value]').textContent=value?rs(value.gross)+' / खुद '+rs(value.net):'—';
  el.querySelector('[data-mo=electricity]').textContent=rs(electricityRate(v.type));el.querySelector('[data-mo=structurefee]').textContent='—';el.querySelector('[data-mo=error]').textContent=error;
 });
 issues.push(...groupIssues(houses));$('manualUniqueHouses').textContent=houses.length?'घरको संख्या: '+groupHouses(houses).size:'';if(!issues.length){const fees=houseFeeDetails(houses,fy(end));for(const h of houses)if(h.role==='मुख्य')h.el.querySelector('[data-mo=structurefee]').textContent=rs(fees.find(f=>f.id===h.house)?.fee??null)}
 const rows=issues.length?[]:manualReport(land,houses,start,end,landAcq?fy(landAcq):-Infinity,landLast?fy(landLast):Infinity),valid=rows.length>0&&rows.every(r=>r.total!==null);
 if(rows.length&&!valid)issues.push('संरचना दर जाँच्नुहोस्।');
 manualResults=valid?rows:[];
 const sum=k=>valid?rows.reduce((a,r)=>a+r[k],0):null;
 for(const [id,k] of [['manualTax','t'],['manualPenalty','pen'],['manualService','service'],['manualTotal','total']])$(id).textContent=rs(sum(k));renderFeeSummary('manual',rows,valid,start,end);renderAnnualFees('manual',rows,valid);renderPayment('manual',sum('total'),paymentValue('manualPriorPaid'));const priorPaid=paymentValue('manualPriorPaid'),paymentOk=Number.isFinite(priorPaid)&&priorPaid>=0;if(!paymentOk)issues.push('पहिले तिरेको रकम शून्य वा बढी राख्नुहोस्।');
 $('manualStatus').classList.toggle('hidden',valid&&paymentOk);$('manualStatus').classList.toggle('error',issues.length>0&&raw!=='');
 $('manualStatus').textContent=issues.join(' | ')||'जग्गाको मूल्याङ्कन र आर्थिक वर्ष प्रविष्ट गर्नुहोस्।';
 const keys=['land','gross','annual','dep','net','value','t','pen','service','total'];
 $('manualAnnual').innerHTML=valid?rows.map(r=>'<tr><td>'+esc(r.y)+'</td>'+keys.map(k=>k==='service'?feeCell(r):'<td>'+money(r[k])+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="11" style="text-align:center;padding:20px">पूर्ण विवरण राखेपछि वर्षगत हिसाब देखिन्छ।</td></tr>';
 $('manualAnnualTotal').innerHTML=valid?'<tr><td colspan="7">जम्मा कर, जरिवाना तथा सेवा शुल्क</td><td>'+money(sum('t'))+'</td><td>'+money(sum('pen'))+'</td><td>'+money(sum('service'))+'</td><td>'+money(sum('total'))+'</td></tr>':'';
 $('manualCsv').disabled=!valid||!paymentOk;
}
function manualReset(){
 if(!confirm('PT Manual फारम खाली गर्ने?'))return;setFeeDetail('manual',false);if(typeof setPaymentDetail==='function')setPaymentDetail('manual',false);
 $('manualLand').value='';$('manualLandAcq').value='';$('manualLandLast').value='';$('manualPriorPaid').value='';$('manualStart').value='2073/74';$('manualEnd').value='2082/83';$('manualHouseRows').textContent='';manualAddHouse();
}
function manualCsv(){
 if(!manualResults.length||$('manualCsv').disabled)return;
 const rowKeys=['land','gross','annual','dep','net','value','t','pen','service','total'];
 const rows=[['PT Manual — सम्पत्ति कर'],['आ.व.','जग्गा मूल्य','संरचना मूल्य','वार्षिक ह्रास','सञ्चित ह्रास','खुद संरचना','जम्मा मूल्याङ्कन','कर','जरिवाना','सेवा शुल्क','जम्मा'],...manualResults.map(r=>[r.y,...rowKeys.map(k=>r[k])]),['जम्मा','','','','','','',...['t','pen','service','total'].map(k=>manualResults.reduce((a,r)=>a+r[k],0))]];
 const paid=paymentValue('manualPriorPaid'),pay=paymentBalance(manualResults.reduce((s,r)=>s+r.total,0),paid);rows.push(...feeCsvRows(manualResults));rows.push(['पहिले तिरेको रकम',paid],['बाँकी तिर्नुपर्ने रकम',pay.balance],['बढी तिरेको रकम',pay.credit]);download('Lalitpur_PT_Manual.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
$('manualStart').innerHTML=opts(ORIGINAL.years);$('manualEnd').innerHTML=opts(ORIGINAL.years);$('manualStart').value='2073/74';$('manualEnd').value='2082/83';
$('manualLandAcq').innerHTML=opts(data.buildYears.slice().sort((a,b)=>fy(b)-fy(a)),'कर सुरु आ.व.');$('manualLandLast').innerHTML=opts(data.buildYears.slice().sort((a,b)=>fy(b)-fy(a)),'गणना अन्तिम आ.व.');$('manualLandAcq').onchange=manualCalc;$('manualLandLast').onchange=manualCalc;$('manualLand').oninput=manualCalc;$('manualPriorPaid').oninput=manualCalc;$('manualStart').onchange=manualCalc;$('manualEnd').onchange=manualCalc;
$('manualAddHouse').onclick=manualAddHouse;$('manualReset').onclick=manualReset;$('manualCsv').onclick=manualCsv;$('manualPrint').onclick=()=>window.print();
$('reset').onclick=()=>{if(!$('manualPanel').classList.contains('hidden'))manualReset();else if(!$('malpotPanel').classList.contains('hidden'))malReset();else reset()};
manualAddHouse();
