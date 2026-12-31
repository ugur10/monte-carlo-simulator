const $ = s => document.querySelector(s)
const form = $('#pipeline'), rows = $('#rows'), panel = $('#panel'), body = $('#body')
const key = 'pipeline.v1.'
function read(k, fallback) {
  try { return JSON.parse(localStorage.getItem(key+k)) ?? fallback } catch { return fallback }
}
function write(k, value) {
  try { localStorage.setItem(key+k, JSON.stringify(value)); return true }
  catch { return false }
}
function example() {
  const entries = [['Meridian',48000,70],['Forma',32000,55],['Atlas',28000,80],['Sora',24000,65],['Northwind',18000,45],['Studio Nine',14000,75],['Grove',9000,90],['Fieldwork',8000,35]]
  return {target:'110000',until:'',sample:true,deals:entries.map(([name,amount,odds],i)=>{
    const date = new Date()
    date.setDate(date.getDate()+7+i*5)
    return {name,amount,odds,close:date.toISOString().slice(0,10),include:'yes'}
  })}
}
let revision=0
let sample, last, timer, failure, baseline
const history = [], saved = read('saved',[])
const fields = ['name','amount','odds','close','include','group']
function collect() {
  return {sample,target:form.elements.target.value,until:form.elements.until.value,
    deals:Array.from(rows.children,row=>({...row.meta,...Object.fromEntries(fields.map(k=>[k,row.querySelector('[name='+k+']').value]))}))}
}
function append(d) {
  const row = $('#deal').content.firstElementChild.cloneNode(true)
  row.meta = {stage:d.stage||'',owner:d.owner||'',notes:d.notes||''}
  for(const k of fields) row.querySelector('[name='+k+']').value=d[k]??''
  row.querySelector('.edit').title=d.group?'Shared risk: '+d.group:'Deal details'
  row.classList.toggle('linked',Boolean(d.group))
  row.querySelector('[type=checkbox]').checked=d.include!=='no'
  rows.append(row)
  return row
}
function render(data) {
  $('#find').value=''
  sample=data.sample
  form.elements.target.value=data.target
  form.elements.until.value=data.until
  rows.replaceChildren()
  data.deals.forEach(append)
  refresh(false)
}
function refresh(record=true) {
  $("#analysis").hidden=true
  form.elements.revision.value=String(++revision)
  $('#report').disabled=true
  $('#compare').hidden=true
  if(record && last) {
    history.push(last)
    if(history.length>50) history.shift()
    sample=false
  }
  $('#undo').disabled=!history.length
  $('#revert').hidden=!history.length
  last=collect()
  $('#state').textContent=write('draft',last)?(sample?'Example pipeline':'Draft saved in this browser'):'Storage unavailable · session only'
  let included=0, excluded=0
  Array.from(rows.children).forEach((row,i)=>{
    const d=last.deals[i]
    const why=d.include==='no'?'Excluded':last.until&&!d.close?'No close date':last.until&&d.close>last.until?'After cutoff':''
    if(!why)included++
    else excluded+=Number(d.amount)||0
    row.classList.toggle('muted',!!why)
    row.querySelector('.context').textContent=[why,d.owner,d.stage,d.group?'Linked: '+d.group:''].filter(Boolean).join(' · ')
  })
  $('#included').textContent=included+' of '+last.deals.length+' deals included'+(included<last.deals.length?' · '+usd(excluded)+' excluded':'')
  filterRows()
  clearTimeout(timer)
  clearTimeout(failure)
  $('#notice').textContent='Updating…'
  $('#answer').setAttribute('aria-busy','true')
  timer=setTimeout(()=>{
    if(window.studio){
      const html=studio.forecast(new URLSearchParams(new FormData(form)).toString())
      if(!html){$('#notice').textContent='Could not calculate. Review your deal entries.';return}
      $('#answer').outerHTML=html
      return
    }
    $('#run').click()
    failure=setTimeout(()=>{
      $('#notice').textContent='Forecast unavailable. Previous results may be out of date. '
      button('Retry',()=>refresh(false),$('#notice'))
    },7000)
  },180)
}
let keyboardBar
let refocusOdds=false, oddsMode = false, riskMode = false, previousPlot, previewIndex
const motionOK=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches

function drawOutcomes(gross,items,chance){
  const panel=$('.odds')
  const samples=panel.dataset.curve.split(',').map(sample=>sample.split(':'))
  const counts=samples.map(([count])=>Number(count))
  const levels=counts.map((n,i)=>[i*6,180*(1-n/20000)])
  const path='M'+levels.map(([x,y])=>x+' '+y).join(' L')
  $('#river').setAttribute('d',path)
  $('#mountain').setAttribute('d',path+' V180 H0Z')
  const slider=$('#oddsAt')
  const apply=$('#applyOdds')
  const track=$('.tracing')
  const price=i=>Math.round(gross*i/100)
  const pick=()=>{
    const i=Number(slider.value), cash=price(i), hits=counts[i]
    const odds=samples[i][1]
    const summary=usd(cash)+'  ·  '+odds
    $('#chanceAt').dataset.result=summary
    const target=Number(last.target)
    const delta=cash-target
    const difference=delta===0?'Current target':usd(Math.abs(delta))+(delta<0?' below target':' above target')
    const offset=$('#targetOffset')
    offset.dataset.difference=difference
    offset.dataset.side=delta>0?'higher':delta<0?'lower':'same'
    slider.setAttribute('aria-valuetext',summary+' · '+difference)
    const original=Math.min(100,100*target/gross)
    track.style.setProperty('--from',Math.min(i,original)+'%')
    track.style.setProperty('--size',Math.abs(i-original)+'%')
    track.style.setProperty('--original',original+'%')
    track.classList.toggle('outside',target>gross)
    track.style.setProperty('--x',i+'%')
    track.style.setProperty('--y',100-hits/200+'%')
    apply.disabled=!cash||cash>1e11||cash===Number(last.target)
    apply.title=cash>1e11?'Choose up to $100 billion':!cash?'Choose at least $1':cash===Number(last.target)?'Current target':'Set target to '+usd(cash)
  }
  slider.value=previewIndex??Math.round(100*Number(last.target)/gross)
  pick()
  let pinned=false
  const selectSample=()=>{previewIndex=Number(slider.value);pick()}
  slider.onpointerdown=()=>{pinned=true}
  slider.oninput=()=>{pinned=true;selectSample()}
  track.onpointermove=e=>{
    if(pinned||e.pointerType!=='mouse'||e.buttons)return
    const rect=track.getBoundingClientRect()
    slider.value=Math.round((e.clientX-rect.left)*100/rect.width)
    selectSample()
  }
  apply.onclick=()=>{
    if($('#answer').hasAttribute('aria-busy')||apply.disabled)return
    refocusOdds=document.activeElement===apply
    form.elements.target.value=String(price(Number(slider.value)))
    refresh()
  }
  const card=$('.summary')
  const table=$('.losses')
  const clearPreview=()=>card.classList.remove('previewing')
  for (const row of table.querySelectorAll('.loss-test')){
    const after=amount(row.dataset.after)
    row.style.setProperty('--after',after+'%')
    row.style.setProperty('--baseline',chance+'%')
    const preview=()=>{
      if($('#answer').hasAttribute('aria-busy'))return
      const arc=$('#lost-arc')
      arc.setAttribute('stroke-dasharray',Math.max(0,chance-after)+' 101')
      arc.setAttribute('stroke-dashoffset',-after)
      arc.style.visibility=chance>after?'visible':'hidden'
      $('#preview-loss').dataset.value=row.dataset.after
      card.classList.add('previewing')
    }
    // A refreshed table can slide under a stationary pointer after a loss.
    row.onfocus=preview
    row.onpointermove=e=>{if(e.pointerType!=='touch')preview()}
    row.onblur=row.onpointerleave=clearPreview
  }
  for(const node of document.querySelectorAll('.midpoint'))node.dataset.value = gross%2 ? '' : usd(gross/2)
  function mode(on,risk=false){
    riskMode=risk
    table.hidden=!risk
    $('#downside').setAttribute('aria-pressed',risk)
    clearPreview()
    oddsMode=on
    $('#survive').setAttribute('aria-pressed',on)
    $('#histogram').setAttribute('aria-pressed',!on && !risk)
    $('.hist').hidden=on||risk
    panel.hidden=!on
  }
  // Use the same discrete target samples as the draggable survival curve.
  // A jump in the distribution can skip the requested odds entirely.
  for (const option of panel.parentElement.querySelectorAll('.confidence button')) {
    const limit=Number(option.dataset.level)
    const index=counts.findLastIndex((n,i)=>n>=200*limit && price(i)>0 && price(i)<=1e11)
    const name=option.textContent.trim()
    option.disabled=index<0
    option.dataset.value=index<0?'No target':usd(price(index))
    option.dataset.odds=index<0?'Below '+limit+'%':samples[index][1]+' chance'
    option.style.setProperty('--certainty', index<0?'0%':counts[index]/200+'%')
    option.title='Highest sampled target with at least '+limit+'% chance of reaching it'
    option.setAttribute('aria-label',[name,option.dataset.value,option.dataset.odds].join(' · '))
    option.onclick=()=>{
      if(index<0 || $('#answer').hasAttribute('aria-busy'))return
      pinned=true
      slider.value=index
      selectSample()
      mode(true)
      slider.focus({preventScroll:true})
      track.scrollIntoView({block:'nearest'})
    }
  }
  mode(oddsMode,riskMode)
  if(refocusOdds && oddsMode && (document.activeElement===document.body || document.activeElement===apply)){
    slider.focus({preventScroll:true})
  }
  refocusOdds=false
  $('#survive').onclick=()=>mode(true)
  $('#downside').onclick=()=>mode(false,true)
  $('#histogram').onclick=()=>mode(false)
  const heights=items.map(bar=>Array.from(bar.children,b=>Number(b.dataset.height)))
  const ratio=Math.min(1,Number(last.target)/gross)
  if(motionOK()){
    const options={duration:540,easing:'cubic-bezier(.2,.8,.2,1)'}
    items.forEach((bar,i)=>Array.from(bar.children).forEach((el,j)=>{
      el.animate([{height:(previousPlot?.heights[i][j]??0)+'%'},{height:heights[i][j]+'%'}],
       {...options,delay:previousPlot?0:i*12,fill:'backwards'})
    }))
    $('#sweep').animate([{strokeDasharray:(previousPlot?.chance??0)+' 100'},{strokeDasharray:chance+' 100'}],options)
    if(previousPlot)$('#marker').animate([{left:100*previousPlot.ratio+'%'},{left:100*ratio+'%'}],options)
  }
  previousPlot={chance,heights,ratio}
  const bounds=$('#range').textContent.split(' to ').map(amount)
  const band=$('.bands')
  band.style.setProperty('--start',100*bounds[0]/gross+'%')
  band.style.setProperty('--end',100*bounds[1]/gross+'%')
  band.style.setProperty('--median',100*amount($('#median').textContent)/gross+'%')
  document.querySelectorAll('.riskDelta').forEach(el=>el.style.setProperty('--drop',Math.min(100,amount(el.textContent))+'%'))
}

function chartControls(){
  const chance=amount($('#chance').textContent)
  const arc=$('#sweep')
  arc.setAttribute('stroke-dasharray',chance+' 100')
  arc.style.visibility=chance?'visible':'hidden'
  const bars=$('.bars')
  const guide=$('#guide')
  const gross=amount($('#gross').textContent)
  const items=Array.from(bars.querySelectorAll('.bar'))
  drawOutcomes(gross,items,chance)
  const picking=()=>!$('#answer').hasAttribute('aria-busy')
  const at=e=>{
    const box=bars.getBoundingClientRect()
    return chartTarget((Math.floor(e.clientX)-box.left)/box.width,gross)
  }
  function show(target){
    if(!picking())return
    guide.hidden=false
    guide.style.left=100*target/gross+'%'
    guide.dataset.value=usd(target)
    guide.className=target/gross<.25?'left':target/gross>.75?'right':''
  }
  function use(target){
    if(!picking()||Number(last.target)===target)return
    guide.hidden=true
    form.elements.target.value=String(target)
    refresh()
  }
  bars.onpointermove=e=>show(at(e))
  bars.onpointerleave=()=>{guide.hidden=true}
  bars.onclick=e=>{if(e.detail)use(at(e))}
  items.forEach((bar,index)=>{
    const mid=chartTarget((index+.5)/items.length,gross)
    bar.setAttribute('aria-label',bar.dataset.tip+' · Set target to '+usd(mid))
    bar.onfocus=()=>show(mid)
    bar.onblur=()=>{guide.hidden=true}
    function selectMidpoint(){
      if(!picking()||mid===Number(last.target))return
      keyboardBar=index
      use(mid)
    }
    bar.onclick=e=>{if(e.detail===0)selectMidpoint()}
    bar.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault()
        if(!e.repeat)selectMidpoint()
      }
    }
  })
  if(keyboardBar!==undefined){
    if(document.activeElement===document.body||bars.contains(document.activeElement))items[keyboardBar]?.focus({preventScroll:true})
    keyboardBar=undefined
  }
}
function ready() {
  if($('#answer').dataset.revision!==String(revision))return
  $('#report').disabled=!$('#chance')
  document.querySelectorAll('[data-height]').forEach(el=>el.style.height=el.dataset.height+'%')
  const mark=$('#marker')
  if(mark){
    const ratio=Number(last.target)/amount($('#gross').textContent)
    mark.hidden=ratio>1
    mark.style.left=(100*ratio)+'%'
    mark.className=ratio<.23?'left':ratio>.77?'right':''
  }
  clearTimeout(failure)
  $('#answer').removeAttribute('aria-busy')
  $('#notice').textContent=''
  if(mark)chartControls()
  compare()
  briefing()
}
new MutationObserver(changes=>{
  if(changes.some(c=>(c.attributeName==='data-revision'||(c.type!=='attributes'&&c.target.closest?.('#answer')))||Array.from(c.addedNodes).some(n=>n.id==='answer'))) ready()
}).observe(form,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["data-revision"]})
function button(text, fn, parent=body) {
  const b=document.createElement('button')
  b.type='button'; b.textContent=text; b.onclick=fn; parent.append(b)
  return b
}
function openPanel(title) {
  $('#heading').textContent=title
  body.replaceChildren()
  if(!panel.open) panel.showModal()
}
function field(title,value='',multi=false) {
  const label=document.createElement('label'), el=document.createElement(multi?'textarea':'input')
  label.textContent=title
  el.value=value; el.maxLength=multi?2000:80
  label.append(el); body.append(label)
  return el
}
$('#dismiss').onclick=()=>panel.close()
form.onsubmit=e=>{e.preventDefault();refresh(false)}
function filterRows(){
  const q=$('#find').value.trim().toLowerCase()
  let count=0
  Array.from(rows.children).forEach((row,i)=>{
    const d=last.deals[i]
    row.hidden=!!q&&![d.name,d.owner,d.stage,d.group].some(v=>String(v||'').toLowerCase().includes(q))
    if(!row.hidden)count++
  })
  $('#visibility').textContent=q?count+' shown · forecast unchanged':''
  $('#rowhint').hidden=count>0
  $('#rowhint').textContent=last.deals.length?'No matches. Try a different deal or owner.':'Add your first deal or import a CSV or Excel file.'
}
$('#revert').onclick=()=>$('#undo').click()
$('#bring').onclick=()=>$('#import').click()
$('#fresh').onclick=()=>{replace({target:last.target,until:'',sample:false,deals:[]});$('#editor').scrollIntoView({block:'start'})}
form.addEventListener('click',e=>{
  const test=e.target.closest('#stress,.loss-test')
  if(!test || $('#answer').hasAttribute('aria-busy') || $('#answer').dataset.revision!==String(revision))return
  const active=Array.from(rows.children).filter(row=>!row.classList.contains('muted'))
  for(const index of test.dataset.members.split(',')){
    const row=active[Number(index)]
    if(row){row.querySelector('[name=include]').value='no';row.querySelector('[type=checkbox]').checked=false}
  }
  refresh()
  if(e.detail===0)$('#revert').focus()
})
form.oninput=e=>{
  if(e.target.id==='oddsAt')return
  if(e.target.id==='find'){filterRows();return}
  if(e.target.matches('[name=amount],[name=target]')&&/^\$?(?:\d+|\d{1,3}(,\d{3})+)$/.test(e.target.value)) e.target.value=e.target.value.replace(/[$,]/g,'')
  if(e.target.type==='checkbox') e.target.closest('.row').querySelector('[name=include]').value=e.target.checked?'yes':'no'
  refresh()
}
$('#undo').onclick=()=>{if(history.length)render(history.pop())}
$('#add').onclick=()=>{
  if(rows.childElementCount>=100){alert('This forecast holds up to 100 deals.');return}
  $('#find').value=''
  const row=append({include:'yes',odds:50})
  refresh()
  row.querySelector('[name=name]').focus()
}
rows.onclick=e=>{
  const row=e.target.closest('.deal')
  if(!row)return
  if(e.target.matches('.remove')){row.remove();refresh()}
  if(e.target.matches('.edit')){
    openPanel(row.querySelector('[name=name]').value||'Deal details')
    const group=field('Shared risk group',row.querySelector('[name=group]').value)
    note('Use the same label for deals that depend on one approval. Leave blank for independent deals.')
    const owner=field('Owner',row.meta.owner),stage=field('Stage',row.meta.stage),notes=field('Notes',row.meta.notes,true)
    button('Save details',()=>{row.querySelector('[name=group]').value=group.value.trim();row.classList.toggle('linked',!!group.value.trim());row.querySelector('.edit').title=group.value.trim()||'Deal details';row.meta={owner:owner.value,stage:stage.value,notes:notes.value};refresh();panel.close()}).className='primary'
    group.focus()
  }
}
function replace(data){
  history.push(last);baseline=null;render(data);panel.close()
}
$('#more').onclick=()=>{
  openPanel('Manage pipeline')
  button('Start empty',()=>replace({target:last.target,until:'',sample:false,deals:[]}))
  button('Load example',()=>replace(example()))
  button('Export deals as CSV',()=>{
    const cols=['name','amount','odds','close','include','group','owner','stage','notes']
    function quote(v){
      let s=String(v??'')
      if(/^\s*[=+@-]/.test(s))s="'"+s
      return '"'+s.replaceAll('"','""')+'"'
    }
    const text=[cols.join(','),...last.deals.map(d=>cols.map(k=>quote(d[k])).join(','))].join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}))
    a.download='pipeline.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);panel.close()
  })
}
$('#save').onclick=()=>{
  openPanel('Save scenario')
  if(!$('#chance')||$('#notice').textContent){body.textContent='Wait for a valid forecast before saving.';return}
  const title=field('Scenario name','Scenario '+(saved.length+1))
  const summary=$('#chance').textContent+' at $'+Number(last.target).toLocaleString('en-US')+' · '+$('#mean').textContent+' expected'
  button('Save in browser',()=>{
    if(!title.value.trim()){title.focus();return}
    saved.unshift({title:title.value.trim(),data:last,summary,metrics:metrics(),when:new Date().toISOString().slice(0,10)})
    if(!write('saved',saved)){saved.shift();alert('Unable to save. Check browser storage.');return}
    scenarios()
  }).className='primary'
  title.select()
}
function scenarios(){
  briefing()
  openPanel('Saved scenarios')
  const tracked=saved.filter(s=>s.actual!=null&&s.metrics)
  if(tracked.length)note('Mean absolute error '+usd(tracked.reduce((sum,s)=>sum+Math.abs(s.actual-amount(s.metrics.Expected)),0)/tracked.length)+' across '+tracked.length+' recorded forecasts.')
  if(!saved.length)body.textContent='Save your current forecast to compare it with future changes.'
  saved.forEach((s,i)=>{
    const item=document.createElement('article')
    const h=document.createElement('strong'),p=document.createElement('p')
    h.textContent=s.title;p.textContent=s.summary;item.append(h,p);body.append(item)
    if(s.metrics){
      note((s.when||'')+' · '+(s.data.until?'Through '+s.data.until:'All dates'),item)
      if(s.actual!=null){
        const diff=s.actual-amount(s.metrics.Expected)
        note('Actual '+usd(s.actual)+' · '+usd(Math.abs(diff))+(diff<0?' below':diff>0?' above':' from')+' forecast',item)
      }
      button('Actuals',()=>actuals(s),item)
    }
    button('Load',()=>replace(s.data),item)
    button('Compare',()=>{baseline=s;panel.close();ready();$('#compare').scrollIntoView({block:'center'})},item)
    button('Delete',()=>{
      if(!confirm('Delete this saved scenario?'))return
      saved.splice(i,1)
      if(!write('saved',saved)){saved.splice(i,0,s);alert('Could not delete.');return}
      if(baseline===s){baseline=null;ready()}
      scenarios()
    },item)
  })
}
$('#scenarios').onclick=scenarios


function note(text,parent=body){
  const p=document.createElement('p')
  p.textContent=text;parent.append(p);return p
}
function usd(v){return '$'+Math.round(v).toLocaleString('en-US')}
function amount(s){return Number(s.replace(/[^0-9.]/g,''))}
function metrics(){
  return {Target:usd(Number(last.target)),'Close by':last.until||'All dates',Probability:$('#chance').textContent,Expected:$('#mean').textContent,Median:$('#median').textContent,'Middle 80%':$('#range').textContent,Worst:$('#floor').textContent,Best:$('#ceiling').textContent}
}
function showMovements(box, data) {
  const changes = movements(data, last)
  if (!changes) {
    note('Deal comparison unavailable for this number format. Enter decimal win probabilities.', box)
    return
  }
  if (!changes.length) {
    note('No change in expected revenue by deal. Target odds can still change.', box)
    return
  }
  const plot = document.createElement('section')
  plot.className='shifts'
  const heading=document.createElement('h3')
  heading.textContent='What moved the forecast'
  plot.append(heading)
  note('Change in expected revenue by name. Linked deals retain their individual values. Renames appear as a removal and an addition.',plot)
  const peak=Math.abs(changes[0].delta)
  const dollars = n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2})
  const more=document.createElement('details')
  const label=document.createElement('summary')
  label.textContent='Show '+(changes.length-5)+' more'
  more.append(label)
  const total=changes.reduce((sum,x)=>sum+x.delta,0)
  note((Math.abs(total)<.005?'$0':(total>0?'+':'−')+dollars(Math.abs(total)))+' net change before whole-dollar rounding',plot)
  changes.forEach(({name,prior,current,delta,reason},i)=>{
    const row=document.createElement('div')
    row.className='shift '+(delta<0?'fall':'rise')
    const title=document.createElement('b'), meta=document.createElement('small')
    title.textContent=name
    meta.textContent=reason+' · '+dollars(prior?.total||0)+' → '+dollars(current?.total||0)
    title.append(meta)
    const track=document.createElement('i'), change=document.createElement('strong')
    track.setAttribute('aria-hidden','true')
    track.style.setProperty('--size',Math.abs(delta)/peak*50+'%')
    change.textContent=(delta<0?'−':'+')+(Math.abs(delta)<0.01?'<$0.01':dollars(Math.abs(delta)))
    row.append(title,track,change)
    ;(i<5?plot:more).append(row)
  })
  if(changes.length>5)plot.append(more)
  box.append(plot)
}
function compare(){
  const box=$('#compare')
  box.hidden=!baseline||!$('#chance')
  if(box.hidden)return
  box.replaceChildren()
  if(baseline.metrics){
    const m=metrics()
    const diff=amount(m.Expected)-amount(baseline.metrics.Expected)
    showMovements(box,baseline.data)
    note((diff>0?'+':diff<0?'−':'')+usd(Math.abs(diff))+' vs '+baseline.title+' · difference between rounded forecasts',box)
    const table=document.createElement('table')
    box.append(table)
    for(const [key,a,b] of [['Metric',baseline.title,'Current'],...Object.keys(m).map(k=>[k,baseline.metrics[k],m[k]])]){
      const tr=table.insertRow()
      for(const value of [key,a,b])tr.insertCell().textContent=value
    }
  }else note(baseline.title+' · '+baseline.summary,box)
  button('Stop comparing',()=>{baseline=null;compare()},box)
}
function actuals(s){
  openPanel('Record actual revenue')
  note(s.title+' · Expected '+s.metrics.Expected)
  const a=field('Closed revenue in USD',String(s.actual??''))
  a.inputMode='numeric'
  const error=note('')
  button('Save actual',()=>{
    if(!/^[0-9]{1,14}$/.test(a.value)){error.textContent='Enter a non-negative whole dollar amount.';return}
    const old=s.actual;s.actual=Number(a.value)
    if(!write('saved',saved)){s.actual=old;error.textContent='Storage unavailable.';return}
    scenarios()
  }).className='primary'
}
$('#import').onclick=()=>{
  openPanel('Import deals')
  note('Choose a CSV or the first sheet of an Excel .xlsx file. HubSpot and Salesforce exports need deal or opportunity name, amount in whole USD and probability.')
  note('Use 65 or 65% for 65 percent. Decimal probabilities below 1 are fractions except in the odds column. Use YYYY-MM-DD or US dates. Review the preview before importing.')
  const file=document.createElement('input')
  file.type='file';file.accept='.csv,.xlsx';file.setAttribute('aria-label','Deal file')
  body.append(file)
  const preview=document.createElement('div')
  body.append(preview)
  note(window.studio?'Up to 100 deals and 4 MB. The file is processed here, in your browser.':'Up to 100 deals and 4 MB. The app server processes the file without saving it.')
  file.onchange=async()=>{
    const source=file.files[0]
    if(!source)return
    file.disabled=true;preview.textContent='Checking file…'
    try{
      if(source.size>4194304)throw Error('File exceeds 4 MB.')
      const ext=source.name.toLowerCase().endsWith('.xlsx')?'xlsx':'csv'
      let deals
      if(window.studio){
        const result=studio.parse(new Uint8Array(await source.arrayBuffer()),ext)
        if(!result.startsWith('['))throw Error(result)
        deals=JSON.parse(result)
      }else{
        const response=await fetch('/import?format='+ext,{method:'POST',body:source})
        if(!response.ok)throw Error(await response.text())
        deals=await response.json()
      }
      preview.replaceChildren()
      note(deals.length+' deals · '+usd(deals.reduce((sum,d)=>sum+Number(d.amount),0))+' total',preview)
      const list=document.createElement('div');list.className='preview';preview.append(list)
      for(const d of deals)note(d.name+' · '+usd(Number(d.amount))+' · '+d.odds+'% '+(d.close||'')+(d.include==='no'?' · excluded':''),list)
      button('Replace pipeline',()=>replace({...last,deals,until:'',sample:false}),preview).className='primary'
      if(deals.length+last.deals.length<=100)button('Append deals',()=>replace({...last,deals:[...last.deals,...deals],sample:false}),preview)
    }catch(e){preview.textContent=e.message}
    finally{file.disabled=false}
  }
}
let riskWasOpen=false
window.addEventListener('beforeprint',()=>{
  const risks=$('.risks')
  if(!risks)return
  riskWasOpen=risks.open;risks.open=true
  $('#stamp').textContent=new Date().toLocaleDateString('en-US',{dateStyle:'long'})+' · '+(last.until?'Closing by '+last.until:'All close dates')+' · Target '+usd(Number(last.target))+(last.sample?' · Example':'')
})
window.addEventListener('afterprint',()=>{if($('.risks'))$('.risks').open=riskWasOpen})
$('#report').onclick=()=>window.print()
if(window.studio)$('#privacy').textContent='All calculations and imports run in this browser. Back up your deals before clearing browser data.'
render(read('draft',example()))
