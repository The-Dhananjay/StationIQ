import {icon,network,twin,reason} from './visuals.js'
import {ui,top,roleView,timeline,impact,introduction,trend} from './views.js'
const theme=document.querySelector('#theme')
theme.innerHTML=icon('theme')
try { document.documentElement.classList.toggle('light',localStorage.getItem('iq-theme')==='light') } catch {}
theme.onclick=()=>{
  const light=document.documentElement.classList.toggle('light')
  try {localStorage.setItem('iq-theme',light?'light':'dark')} catch {}
}
let savedRun,timer
import {cases} from './fixtures.js'
import {phase, choices, replay, route, match, slots, fresh, confirmed} from './engine.js'
import {evaluate} from './evaluate.js'

const desk = document.querySelector('#desk')
const key = 'stationiq.v1'
let active = 0
let histories = cases.map(()=>[])
let memoryOnly = false
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved) {
    if (Number.isInteger(saved.active) && cases[saved.active]) active = saved.active
    histories = cases.map((seed,i)=>{
      const commands = saved.histories[i]
      replay(seed,commands)
      return commands
    })
  }
} catch { memoryOnly = true }

const stamp = t => new Date((9*3600+t)*1000).toISOString().slice(11,19)
const value = v => v===null?'Unknown':v?'On':'Off'
const labels = {
  observed:'Report matches', unsure:'Cannot confirm', assign:'Approve assignment',
  approve:'Approve driver plan', sample:'Simulate healthy sample', relapse:'Repeat fault',
  delay:'Delay feed', partner:'Record partner sign-off', technician:'Record technician sign-off',
  close:'Approve closure'
}
function workflow(c,plan) {
  const tech = c.assigned || match(c.seed.team,c.skill)
  const primary = choices(c)[0]
  const prompts = {
    observed:['Check the partner dashboard','From the remote screen only, compare the incident report with the displayed status. Does it match?'],
    assign:['Assign a qualified technician',`${tech?.name} · ${c.skill} · ${tech?.minutes} min ETA. Fastest available qualified match. Approval simulates assignment only.`],
    approve:['Review the diversion plan',`${c.seed.demand-plan.remaining} drivers have a proposed slot. ${plan.remaining?'Hold '+plan.remaining+' for network review.':'All demand covered.'} No messages will be sent.`],
    sample:['Collect recovery evidence','Simulate a new read after service resumes. Two consecutive healthy samples must show successful swaps.'],
    technician:['Verify with '+tech?.name,'Record simulated technician confirmation of restored service and cleared alarms.'],
    partner:['Verify with the partner','Record simulated partner confirmation that the remote dashboard shows normal service and a successful swap.'],
    close:['Ready for closure','Recovery and sign-off are recorded. Approve the return to service in this simulation.']
  }
  const [title,detail] = c.closed ? ['Back in service','Verified closure at '+stamp(c.time)+' IST.'] :
    prompts[primary] || ['Awaiting specialist','No qualified technician available. Keep the case open.']
  return `<article class="workflow"><div class="row"><small>${c.closed?'Resolved':'Next action'}</small><b>${phase(c)}</b></div>
    <h2>${title}</h2>${!c.closed&&c.skill==='Safety'?'<p class="warning">Keep clear of equipment. Qualified specialist only.</p>':''}${primary==='observed'?`<p>${c.seed.report} · ${c.sample.online??'?'}/6 reporting · ${c.sample.age}s old</p>`:''}<p>${detail}</p>
    ${primary==='approve' && plan.stops.length ? '<ul>'+plan.stops.map(s=>`<li>${s.name} · ${s.km} km · ${s.count} driver${s.count===1?'':'s'}</li>`).join('')+'</ul>':''}
    <details><summary>Why this decision?</summary><p>${reason(c,plan)}</p></details><div class="buttons">${choices(c).map(a=>`<button data-action="${a}">${labels[a]}</button>`).join('')}</div>
    </article>`
}
function routing(c,plan) {
  const {demand,sites} = c.seed
  return `<article><div class="row"><h2>Driver plan</h2><small>${c.plan?'Approved':'Proposed'}</small></div>
  <div class="count">${demand-plan.remaining} <span>/ ${demand} drivers covered</span></div>
  <progress value="${demand-plan.remaining}" max="${demand}"></progress>
  <p>Nearest first · ready packs less queued drivers</p>
  <table><thead><tr><th>Station</th><th>km</th><th>Free</th><th>Plan</th></tr></thead>
  <tbody>${[...sites].sort((a,b)=>a.km-b.km).map(s=>{
    const status = !s.up?'Offline':!fresh(s.age)?'Stale':slots(s)
    return `<tr><td>${s.name}</td><td>${s.km}</td><td>${status}</td><td>${plan.stops.find(p=>p.name===s.name)?.count||'–'}</td></tr>`
  }).join('')}</tbody></table>
  ${plan.remaining?`<p class="warning">${plan.stops.length?'':'No eligible alternate. '}${plan.remaining?'Hold '+plan.remaining+' for network review.':'All demand covered.'}</p>`:''}
  </article>`
}
function render() {
  const states = cases.map((s,i)=>replay(s,histories[i]))
  const c = states[active]
  const {seed,diagnosis:d,sample:s} = c
  const plan = c.plan || route(seed.sites,seed.demand)
  const open = states.filter(state=>!state.closed).length
  const options = states.map(({seed},i)=>`<option value="${i}" ${i===active?'selected':''}>${seed.name} · ${seed.report}</option>`)
  const telemetry = [
    ['Supply',value(s.power),s.power],['Online',(s.online??'–')+' / 6',s.online===6],
    ['Failures',s.failures,s.failures===0],['Feed age',s.age+'s',fresh(s.age)],
    ['Charging',value(s.charging),s.charging],['Alarm',s.alert?'Alert':'Clear',!s.alert],
    ['Swap',s.swap?'Passed':'Pending',s.swap]
  ]
  const gates = [[c.plan,'Driver plan approved'],[confirmed(c),`${c.streak}/2 healthy samples`],
    [c.verified,(c.skill?'Technician':'Partner')+' sign-off'],[c.closed,'Operator closure']]
  ui.index=active
  ui.plan=plan
  const head=top(c,open,plan,stamp)
  if(ui.intro){desk.innerHTML=head+introduction(c,plan);return}
  const picker=`<select aria-label="Select case">${options.join('')}</select>`
  if(ui.role!=='Operations'){
    desk.innerHTML=head+`<div class="phone">${ui.demo?'':picker}${roleView(c,plan,routing,workflow)}<button data-role="Operations">Return to operations</button></div>`
    return
  }
  const queue=ui.demo?'':`<aside><div class="row"><h2>Incidents</h2><small>${open} open</small></div>
  ${picker}
  <nav>${states.map((item,i)=>`<button data-case="${i}" aria-pressed="${active===i}">
    <span class="dot ${item.closed?'done':item.diagnosis.immediate?'urgent':''}"></span>
    <span><strong>${item.seed.name}</strong><span>${item.seed.report}</span><small>${item.closed?'Closed':item.seed.id}</small></span></button>`).join('')}</nav></aside>`
  const flow=`<div id="workflow" aria-live="polite">${workflow(c,plan)}</div>`
  desk.innerHTML = head+`${memoryOnly?'<p>Storage unavailable. Changes last for this page only.</p>':''}
  <div class="layout ${ui.demo?'guided':''}">${queue}
  <div class="center">
  ${network(c,plan,ui.focus)}
  <article><div class="row"><small>${seed.id} · ${seed.name}</small><b>${c.closed?'Verified':c.streak?'Recovering':d.certainty}</b></div>
  <h2 class="diagnosis">${d.title}</h2><p>${d.basis}</p>
  ${c.skill==='Safety'&&!c.closed?'<p class="warning">Safety escalation · Keep clear of equipment. Qualified technician review required. No physical checks.</p>':''}
  <div class="telemetry">${telemetry.map(([label,v,ok])=>`<div><span>${label}</span><strong class="${ok?'':'flag'}">${v}</strong></div>`).join('')}</div>
  <p class="note">Latest simulated reading · ${fresh(s.age)?'120s validity window':'Stale — values unverified'}</p></article>
  ${twin(c,ui.bay)}${timeline(c,histories[active],stamp)}
  </div>
  <div class="right">${flow}${c.closed?impact(c):''}${routing(c,plan)}
  <article><h2>Recovery checks</h2>${gates.map(([ok,name])=>`<div class="gate ${ok?'pass':''}">${ok?'✓':'○'} &nbsp; ${name}</div>`).join('')}
  ${c.assigned?`<p>Assigned to ${c.assigned.name} · ${c.skill}</p>`:''}</article>${trend(states,c,histories[active])}</div>
  </div><footer>Independent synthetic cases · Time advances with actions · No dispatch, hardware control or messages</footer>`
}

function update() {
  if(!ui.demo) try { localStorage.setItem(key,JSON.stringify({active,histories})) } catch { memoryOnly=true }
  render()
}
desk.onchange = e=>{ui.focus=4;active=Number(e.target.value); update()}
desk.onclick = e=>{
  const element=e.target.closest('[data-node],[data-bay]')
  if(element) {
    if(ui.intro)return
    const {node,bay}=element.dataset
    if(node!==undefined) ui.focus=Number(node)
    else ui.bay=Number(bay)
    render()
    desk.querySelector(node!==undefined?'[data-node="'+node+'"]':'[data-bay="'+bay+'"]')?.focus({preventScroll:true})
    return
  }
  const button=e.target.closest('button')
  if (!button) return
  const {action,case:index}=button.dataset
  if(button.id==='demo'){
    clearTimeout(timer)
    if(ui.demo){
      ;({histories,active}=savedRun)
      ui.demo=ui.intro=false
    } else {
      savedRun={histories,active}
      histories=cases.map(()=>[])
      active=0
      ui.demo=ui.intro=true
      timer=setTimeout(()=>{ui.intro=false;render()},2400)
    }
    ui.role='Operations'
    ui.focus=4
    ui.bay=3
  } else if(ui.intro)return
  else if(button.dataset.role) ui.role=button.dataset.role
  else if(button.id==='lang') ui.hi=!ui.hi
  else if (index!==undefined) {active=Number(index);ui.focus=4}
  else if (action) {
    const next=[...histories[active],action]
    replay(cases[active],next)
    histories[active]=next
  } else if (button.id==='reset' && confirm('Clear the selected case and its simulated audit history?')) histories[active]=[]
  else return
  update()
  if(ui.demo && action==='approve'){
    const run=histories[active]
    const advance=()=>{
      if(!ui.demo||histories[active]!==run||choices(replay(cases[active],run))[0]!=='sample')return
      run.push('sample')
      render()
      if(run.at(-2)!=='sample')timer=setTimeout(advance,1200)
    }
    timer=setTimeout(advance,1200)
  }
  if (action) document.querySelector('#workflow button')?.focus({preventScroll:true})
  if (action==='assign'||action==='observed'||action==='approve'||action==='unsure')
    document.querySelector('#workflow')?.scrollIntoView({block:'nearest'})
}
desk.onkeydown=e=>{
  if(['Enter',' '].includes(e.key)&&e.target.matches('[data-node],[data-bay]')){
    e.preventDefault()
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
  }
}
document.querySelector('#results').onclick=()=>{
  const {manual,agent,demand,rows}=evaluate()
  document.querySelector('#metrics').innerHTML=`<small>Fixed synthetic replay</small><h2>Proposed driver slots</h2>
    <p>Across ${rows.length} independent cases, the nearest single eligible station covers ${manual}/${demand}. Filling multiple eligible sites by distance covers ${agent}/${demand}.</p>
    <table><tr><th>Station</th><th>Demand</th><th>Single</th><th>Multi</th></tr>
    ${rows.map(r=>`<tr><td>${r.id}</td><td>${r.demand}</td><td>${r.manual}</td><td>${r.agent}</td></tr>`).join('')}</table>
    <p>Both policies subtract queues and exclude stale or unavailable sites. These are simulated plans only. Actual journeys and downtime are unmeasured.</p>`
  document.querySelector('dialog').showModal()
}
render()
