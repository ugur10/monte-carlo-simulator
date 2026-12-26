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
const fields = ['name','amount','odds','close','include']
function collect() {
  return {sample,target:form.elements.target.value,until:form.elements.until.value,
    deals:Array.from(rows.children,row=>({...row.meta,...Object.fromEntries(fields.map(k=>[k,row.querySelector('[name='+k+']').value]))}))}
}
function append(d) {
  const row = $('#deal').content.firstElementChild.cloneNode(true)
  row.meta = {stage:d.stage||'',owner:d.owner||'',notes:d.notes||''}
  for(const k of fields) row.querySelector('[name='+k+']').value=d[k]??''
  row.querySelector('[type=checkbox]').checked=d.include!=='no'
  rows.append(row)
  return row
}
function render(data) {
  sample=data.sample
  form.elements.target.value=data.target
  form.elements.until.value=data.until
  rows.replaceChildren()
  data.deals.forEach(append)
  refresh(false)
}
function refresh(record=true) {
  if(record && last) {
    history.push(last)
    if(history.length>50) history.shift()
    sample=false
  }
  $('#undo').disabled=!history.length
  last=collect()
  $('#state').textContent=write('draft',last)?(sample?'Example pipeline':'Draft saved in this browser'):'Storage unavailable · session only'
  Array.from(rows.children).forEach((row,i)=>{
    const d=last.deals[i]
    row.classList.toggle('muted',d.include==='no'||Boolean(last.until&&(!d.close||d.close>last.until)))
  })
  clearTimeout(timer)
  clearTimeout(failure)
  $('#notice').textContent='Updating…'
  $('#answer').setAttribute('aria-busy','true')
  timer=setTimeout(()=>{
    form.elements.revision.value=String(++revision)
    $('#run').click()
    failure=setTimeout(()=>{
      $('#notice').textContent='Forecast unavailable. Previous results may be out of date. '
      button('Retry',()=>refresh(false),$('#notice'))
    },7000)
  },180)
}
function ready() {
  document.querySelectorAll('[data-height]').forEach(el=>el.style.height=el.dataset.height+'%')
  clearTimeout(failure)
  $('#answer').removeAttribute('aria-busy')
  $('#notice').textContent=''
  $('#compare').hidden=!baseline
  if(baseline){
    $('#compare').textContent='Saved forecast · '+baseline.title+' · '+baseline.summary+' '
    button('Stop comparing',()=>{baseline=null;ready()},$('#compare'))
  }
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
form.oninput=e=>{
  if(e.target.type==='checkbox') e.target.closest('.row').querySelector('[name=include]').value=e.target.checked?'yes':'no'
  refresh()
}
$('#undo').onclick=()=>{if(history.length)render(history.pop())}
$('#add').onclick=()=>{
  if(rows.childElementCount>=100){alert('This forecast holds up to 100 deals.');return}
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
    const owner=field('Owner',row.meta.owner),stage=field('Stage',row.meta.stage),notes=field('Notes',row.meta.notes,true)
    button('Save details',()=>{row.meta={owner:owner.value,stage:stage.value,notes:notes.value};refresh();panel.close()}).className='primary'
    owner.focus()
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
    const cols=['name','amount','odds','close','include','owner','stage','notes']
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
    saved.unshift({title:title.value.trim(),data:last,summary})
    if(!write('saved',saved)){saved.shift();alert('Unable to save. Check browser storage.');return}
    scenarios()
  }).className='primary'
  title.select()
}
function scenarios(){
  openPanel('Saved scenarios')
  if(!saved.length)body.textContent='Save your current forecast to compare it with future changes.'
  saved.forEach((s,i)=>{
    const item=document.createElement('article')
    const h=document.createElement('strong'),p=document.createElement('p')
    h.textContent=s.title;p.textContent=s.summary;item.append(h,p);body.append(item)
    button('Load',()=>replace(s.data),item)
    button('Compare',()=>{baseline=s;panel.close();ready()},item)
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
render(read('draft',example()))
