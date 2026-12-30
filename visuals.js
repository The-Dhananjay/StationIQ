import {slots,match,fresh,phase} from './engine.js'

const paths={
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
  activity:'M2 12h5l3-9 4 18 3-9h5',
  box:'M12 2L2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10',
  clock:'M12 7v5l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  users:'M3 21v-3a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v3M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4q6 4 0 7m1 3q4 1 4 7',
  play:'M6 3l14 9-14 9z',theme:'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M12 2v20M16 4v16M19 6v12'
}
export const icon=k=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
export const mins=t=>Math.floor(t/60)+'m '+t%60+'s'

export function stats(c,open,plan){
  const {seed,sample:s}=c
  const counts=seed.sites.map(slots)
  const n=counts.filter(Boolean).length+Number(c.closed)
  const tiles=[
    ['map','Network ready',n+'/5','Sites with slots or restored',`<svg width="40" height="40"><circle cx="20" cy="20" r="16" pathLength="100" stroke-dasharray="${20*n} 100" fill="none" stroke="currentColor" stroke-width="5"/></svg>`],
    ['activity','Open incidents',open,'Across 8 independent cases',''],
    ['users',c.plan?'Approved diversions':'Proposed diversions',(seed.demand-plan.remaining)+'/'+seed.demand,'Drivers with a slot',''],
    ['box','Alternate capacity',counts.reduce((a,b)=>a+b,0),'Slots before diversion',counts.map((v,i)=>`<i title="${seed.sites[i].name} · ${v} free" class="heat h${Math.min(v,3)}"></i>`).join('')],
    ['clock',c.closed?'Time to closure':'Incident age',mins(c.time),s.age>120?'Telemetry overdue':'Simulation clock','']
  ]
  return `<div class="stats">${tiles.map(([k,t,v,l,g])=>`<article><span>${icon(k)} ${t}</span><div class="row"><strong>${v}</strong><span>${g}</span></div><span>${l}</span></article>`).join('')}</div>`
}

const points=[[136,82],[464,67],[458,220],[112,211],[288,143]]
export function network(c,plan,focus=4,initial=false){
  const {seed,assigned}=c
  const nodes=[...seed.sites.map(s=>({...s,status:!s.up||!fresh(s.age)?'Offline':slots(s)?'Healthy':'Degraded'})),
    {name:seed.name,status:initial||c.closed?'Healthy':c.diagnosis.immediate?'Critical':'Degraded'}]
  const target=nodes[focus]
  const eta=assigned?Math.max(0,Math.ceil((assigned.at+60*assigned.minutes-c.time)/60)):0
  const routeLines=initial||c.closed?'':plan.stops.map(s=>{
    const [x,y]=points[nodes.findIndex(n=>n.name===s.name)]
    return `<path class="route" d="M288 143 L${(288+x)/2} 143 L${x} ${y}"/>`
  }).join('')
  const streets='M-8 90L142 147 302 144 576 25M65 320L159 139 225 0M356 -40L323 85 430 253 552 320M0 221L127 206 274 239 431 218 610 178M-8 2L212 70 368 66 610 130M304 320L289 143 169 -30'
  return `<article class="map"><div class="row"><h2>${icon('map')} Network map</h2><small>Simulated · schematic</small></div>
  <svg class="city" viewBox="0 0 580 294" aria-label="Station and diversion map">
  <defs><pattern id="city" width="84" height="65" patternUnits="userSpaceOnUse" patternTransform="rotate(-17)">
  <path fill="var(--block)" d="M2 2h39v21H2zM45 2h37v21H45zM2 27h22v36H2zM28 27h54v36H28z"/>
  <path stroke="var(--street)" fill="none" d="M0 0H84V65H0Z"/></pattern></defs>
  <rect width="580" height="294" fill="url(#city)"/>
  <path fill="#29ae8130" d="M0 152l80 26 20-42-78-29zM360 294l35-60-85 18-9 42zM380 0l-13 42 58 12L449 0z"/>
  <path stroke="#3684c347" stroke-width="13" fill="none" d="M532 -20Q456 102 539 150T515 333"/>
  <path d="${streets}" fill="none" stroke="var(--road)" stroke-width="8"/>
  <path d="${streets}" fill="none" stroke="var(--street)" stroke-width="2"/>
  ${routeLines}
  ${assigned&&!c.closed?`<g transform="translate(${eta?276:310},${eta?28:195})"><circle r="9" fill="#699fff"/><path d="M-5 0H5M0 -5V5" stroke="white" stroke-width="3"/><text y="25" text-anchor="middle">${eta?'Tech · '+eta+' min':'On site'}</text></g>`:''}
  ${nodes.map((s,i)=>`<g role="button" tabindex="0" aria-label="${s.name}, ${s.status}" data-node="${i}" transform="translate(${points[i]})" class="${s.status}">
  <circle r="${i===focus?23:16}" opacity=".23"/><circle r="${i===4?12:8}" stroke="white" stroke-width="2"/>
  <rect x="-74" y="19" width="148" height="26" rx="6" fill="var(--card)"/>
  <text text-anchor="middle" y="37">${s.name}${i===4?'':' · '+slots(s)}</text></g>`).join('')}</svg>
  <div class="legend">${['Healthy','Degraded','Critical','Offline'].map(x=>`<span class="${x}">● <em>${x}</em></span>`).join('')}</div>
  <p><strong>${target.name}</strong> · ${target.status} · ${focus===4?(initial?'All systems ready':c.closed?'Verified recovery':c.seed.report):target.km+' km · '+slots(target)+' usable slots · '+target.queue+' queued'}</p>
  ${assigned?`<p>${assigned.name} · ${c.closed?'Complete':eta?'ETA '+eta+' min':'Arrived'}</p>`:''}</article>`
}

export function twin(c,index){
  const s=c.sample
  const cells=[78,94,63,41,85,68].map((charge,i)=>{
    const missing=s.online===null||!fresh(s.age)
    const fault=s.online===5?i===3:i>=s.online
    const status=s.alert?'Safety hold':missing?'Unknown':fault?'Offline':s.failures?'Review':'Normal'
    return {status,level:status==='Normal'?Math.min(100,charge+c.streak*4)+'%':'—'}
  })
  return `<article><div class="row"><h2>${icon('box')} Station twin</h2><b>Supply · ${s.power?'On':'Off'}</b></div>
  <svg viewBox="0 0 460 167" class="rack">
  <path fill="#597c91" opacity=".2" d="M0 116L345 68 455 124 117 164Z"/>
  <g transform="translate(40,48) skewY(-6)">
  <path fill="#7092a9" d="M0 0l38-19h342L342 0Z"/><path fill="#3b586c" d="M342 0l38-19v101l-38 20z"/>
  <rect width="342" height="102" rx="4" fill="#203849"/>
  ${cells.map(({level,status},i)=>`<g transform="translate(${8+i*55},8)" role="button" tabindex="0" aria-label="Bay ${i+1} ${status}" data-bay="${i}" class="${status==='Normal'?'Healthy':status==='Unknown'?'Offline':'Critical'}">
  <rect width="49" height="86" rx="4" fill="#101f30" stroke="${index===i?'white':'#47647a'}"/>
  <rect x="7" y="9" width="35" height="4" rx="2"/>
  <rect x="7" y="21" width="35" height="40" rx="5" opacity=".22"/>
  <text x="24" y="46" text-anchor="middle" fill="white">${level}</text><text x="24" y="78" text-anchor="middle">0${i+1}</text></g>`).join('')}</g></svg>
  <p>Bay 0${index+1} · ${cells[index].status} · Charge ${cells[index].level}</p>
  <small>Illustrative rack · Select a bay</small></article>`
}

export function reason(c,plan){
  const t=match(c.seed.team,c.skill)
  const rules={
    'Partner check':'A remote status check can clarify this report. Uncertainty triggers specialist review.',
    'Driver plan':`${plan.stops.map(s=>s.name+' ('+s.ready+' ready − '+s.queue+' queued)').join(', ')||'No alternate has usable capacity'}. Nearest eligible sites first. ${plan.remaining} held for review.`,
    Recovery:'Wait for two healthy readings with six chargers, charging active, successful swap, power present and alarms clear.',
    Verification:'The latest readings pass. '+(c.skill?'The assigned technician':'The partner')+' must confirm service before closure.',
    Closure:'Both readings and sign-off passed. A delay or repeat fault cancels clearance.',
    Closed:'Fresh readings, human verification and operator approval are recorded.'
  }
  return rules[phase(c)]||c.diagnosis.basis+' '+(t?t.name+' is the fastest available '+c.skill+' specialist at '+t.minutes+' minutes.':'No qualified match.')
}
