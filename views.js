import {icon,mins,network,stats,twin,reason} from './visuals.js'
import {choices,phase,step,start} from './engine.js'
import {healthy} from './fixtures.js'
import {evaluate} from './evaluate.js'

export const ui={role:'Operations',focus:4,bay:3,hi:false,demo:false,intro:false}
export function top(c,open,plan,stamp){
  const roles=['Operations','Partner','Technician','Driver']
  return `<div class="row heading"><div><small>Gurugram · ${stamp(c.time)} IST</small><h1>${ui.role==='Operations'?'Incident desk':ui.role+' view'}</h1></div>
  <div class="buttons"><button id="reset">Reset case</button><button id="demo">${icon('play')} ${ui.demo?'Exit demo':'Run simulation'}</button></div></div>
  <div class="tabs">${roles.map(r=>`<button data-role="${r}" aria-pressed="${r===ui.role}">${r}</button>`).join('')}</div>
  ${ui.demo?`<div class="guide">Guided simulation · ${ui.intro?'Station healthy · Fault arriving…':c.closed?'Impact report':phase(c)} · Separate from saved cases</div>`:''}
  ${ui.role==='Operations'&&!ui.intro?stats(c,open,plan):''}`
}

export function roleView(c,plan,routing,workflow){
  const hi=ui.hi, check=choices(c)[0]
  const action=(a,title)=>`<button data-action="${a}">${title}</button>`
  const report=['बे 04 से डेटा नहीं आ रहा','बिजली बंद है','चार्जिंग बार-बार विफल','डेटा पुराना है','मीटर के संकेत अलग हैं','बैटरी तापमान चेतावनी','चार्जर बंद है','कारण अज्ञात है']
  if(ui.role==='Partner'){
    const msg=hi?{
      observed:'केवल रिमोट स्क्रीन देखें। क्या स्थिति रिपोर्ट से मेल खाती है?',
      partner:'क्या स्क्रीन पर सामान्य सेवा और सफल स्वैप दिख रहे हैं?'
    }:{
      observed:'Check the remote screen only. Does its status match the report?',
      partner:'Does the screen confirm normal service and a successful swap?'
    }
    return `<article lang="${hi?'hi':'en'}"><div class="row"><h2>${c.seed.name}</h2><button id="lang">${hi?'English':'हिन्दी'}</button></div>
    <p>${hi?report[ui.index]:c.seed.report}</p><p>${hi?'चालू चार्जर':'Online chargers'} · ${c.sample.online??'?'}/6 · ${hi?'सफल स्वैप':'Swap passed'} · ${c.sample.swap?(hi?'हाँ':'Yes'):(hi?'नहीं':'No')}</p>
    <p class="warning">${hi?'उपकरण से दूर रहें। केवल रिमोट स्क्रीन देखें।':'Stay clear of equipment. Remote screen only.'}</p>
    <h2>${c.closed?(hi?'सेवा बहाल':'Service restored'):msg[check]||(hi?'ऑपरेटर या तकनीशियन की प्रतीक्षा करें।':'Await operator or technician review.')}</h2>
    <div class="buttons">${check==='observed'?action('observed',hi?'मेल खाता है':'Report matches')+action('unsure',hi?'पुष्टि नहीं कर सकता':'Cannot confirm'):check==='partner'?action('partner',hi?'पुष्टि करें':'Confirm recovery'):''}</div></article>`
  }
  if(ui.role==='Technician')return `<article><small>${c.seed.id} · ${c.seed.name}</small><h2>${c.assigned?.name||'Awaiting assignment'}</h2>
    <p>${c.diagnosis.basis}</p><p>${c.closed?'Closed':c.verified?'Verified':c.assigned?c.assigned.skill+' · '+c.streak+'/2 healthy readings':'Operator approval required for any assignment.'}</p>
    <div class="buttons">${check==='technician'?action('technician','Confirm service and alarm clearance'):''}</div></article>${twin(c,ui.bay)}`
  return `${network(c,plan,ui.focus)}<article><h2>${c.closed?'Station restored':c.plan?'Diversion options':'Awaiting operator approval'}</h2>
  <p>${c.closed?'Service verified at '+c.seed.name:!c.plan?'Do not travel based on a pending plan.':plan.stops.map(s=>c.seed.name+' → '+s.name+' · '+s.km+' km · '+s.count+' slots').join('<br>')||'No eligible station. Wait for a network update.'}</p>
  <p>Simulated recommendations only · No reservations or navigation</p></article>${routing(c,plan)}`
}

export function timeline(c,commands,stamp){
  let prev=start(c.seed)
  const rows=c.audit.map((e,i)=>{
    const why=i?reason(prev,prev.plan||ui.plan):c.diagnosis.basis
    if(i) prev=step(prev,commands[i-1])
    return `<section><time>${stamp(e.at)}</time><div><strong>${e.actor}</strong> · ${e.message}
    <details><summary>Why this decision?</summary><p>${['delay','relapse'].includes(commands[i-1])?'A simulated disruption invalidated the readings and any prior verification.':why}</p></details></div></section>`
  })
  return `<article class="audit"><h2>${icon('activity')} Agent activity</h2>${rows.reverse().join('')}</article>`
}

export function impact(c){
  const score=evaluate().rows.find(row=>row.id===c.seed.id)
  const first=c.audit.find(e=>e.message.startsWith('Healthy sample'))?.at
  return `<article class="impact"><small>Impact report · synthetic</small><h2>${mins(c.time)} to verified closure</h2>
  <p>Driver slots · single station ${score.manual} → multi-station ${score.agent} of ${score.demand}. Held for review · ${c.plan.remaining}.</p>
  <p>First healthy reading at +${mins(first)}. Verification and closure took a further ${mins(c.time-first)}.</p></article>`
}

export function introduction(c,plan){
  const initial={...c,sample:healthy}
  return `<div class="intro">${network(initial,plan,4,true)}${twin(initial,0)}</div>`
}
export function trend(states,c,commands){
  const readings=[start(c.seed)]
  for(const command of commands) readings.push(step(readings.at(-1),command))
  const elapsed=readings.map(r=>r.time)
  const points=elapsed.map((t,i)=>[8+304*i/Math.max(1,elapsed.length-1),92-80*t/Math.max(1,c.time)])
  const verified=c.closed?c.time:null
  const at=readings.find(r=>r.streak===2)?.time
  const chart=`<article><h2>Downtime tracking</h2><p>${c.seed.name} · Elapsed minutes by event</p>
    <svg viewBox="0 0 320 105" width="100%" aria-label="Accumulated incident duration">
    <path d="M8 12H312M8 52H312M8 92H312" stroke="var(--line)"/>
    <polyline points="${points.join(' ')}" fill="none" stroke="var(--green)" stroke-width="2"/>
    ${points.map((v,i)=>`<circle cx="${v[0]}" cy="${v[1]}" r="4" fill="var(--green)"><title>${readings[i].audit.at(-1).message} · ${mins(elapsed[i])}</title></circle>`).join('')}</svg>
    <p>Two healthy reads · ${at?mins(at):'Pending'}<br>Verified closure · ${verified?mins(verified):'Pending'}</p></article>`
  const done=states.filter(x=>x.closed)
  const max=Math.max(1,...states.map(x=>x.time))
  return `${chart}<article><h2>Incident duration</h2><p>Simulated elapsed time by case · ${done.length} closed</p>
    ${states.map(x=>`<div class="duration"><span>${x.seed.name}</span><progress max="${max}" value="${x.time}"></progress>${mins(x.time)}</div>`).join('')}</article>`
}
