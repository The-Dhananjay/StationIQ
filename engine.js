import { healthy } from './fixtures.js'

export const ttl = 120
export const fresh = age => Number.isFinite(age) && age >= 0 && age <= ttl
const rule = (title, basis, certainty, skill, immediate=false) =>
  ({title,basis,certainty,skill,immediate})

// Safety signals override missing, old or contradictory readings.
export function diagnose(s) {
  if (s.alert === true)
    return rule('Battery safety alert','Temperature alarm latched. A delayed sample cannot clear a safety signal.','Alarm','Safety',true)
  if (s.power === false && s.charging === true)
    return rule('Conflicting signals','Supply reads off while charging is active. Treat as a potential electrical risk.','Uncertain','Safety',true)
  if (s.power === false)
    return rule('Likely power loss','Supply reports off. The source of the electrical fault is unknown.','Likely','Safety',true)
  if (s.failures > 0)
    return rule('Charging failure',s.failures+' failed sessions. A pack or charger issue is possible.','Likely','Safety',true)
  if (s.alert !== false || s.power !== true || s.charging === false)
    return rule('Safety status unknown','Power, charging or alarm status cannot be confirmed.','Uncertain','Safety',true)
  if (!fresh(s.age))
    return rule('Stale telemetry','Last heartbeat exceeds the two-minute window or has invalid timing. Check the remote feed.','Uncertain',null)
  if (!Number.isInteger(s.online) || s.online < 0 || s.online > 6 ||
      s.charging !== true || s.failures !== 0)
    return rule('Unknown fault','Incomplete telemetry prevents a reliable diagnosis. Specialist review required.','Uncertain','Service')
  if (s.online < 6)
    return rule('Charger offline',s.online+' of 6 chargers are reporting with supply present. A connection or controller fault is possible.','Likely','Service')
  if (!isHealthy(s))
    return rule('Service unconfirmed','No successful swap in the latest sample.','Uncertain','Service')
  return rule('Healthy sample','All channels clear and a successful swap was observed.','Observed',null)
}

export function isHealthy(s) {
  return fresh(s.age) && Object.entries(healthy).every(([key,v])=>key==='age'||s[key]===v)
}

export function slots(s) {
  return s.up && fresh(s.age) && Number.isFinite(s.km) && s.km >= 0 &&
    Number.isInteger(s.queue) && s.queue>=0 && Number.isInteger(s.ready)
    ? Math.max(0,s.ready-s.queue) : 0
}

export function route(sites,demand) {
  let remaining = demand
  const stops = []
  for (const s of [...sites].sort((a,b)=>a.km-b.km)) {
    const count = Math.min(remaining,slots(s))
    if (!count) continue
    stops.push({...s,count})
    remaining -= count
  }
  return {stops,remaining}
}

export function match(team,skill) {
  return team.filter(t=>t.available && t.skill===skill)
    .sort((a,b)=>a.minutes-b.minutes)[0] ?? null
}

export function start(seed) {
  const diagnosis = diagnose(seed.sample)
  const message = diagnosis.immediate ? 'Safety escalation opened • qualified technician required' : 'Incident opened'
  return {
    seed, diagnosis, sample:{...seed.sample}, time:0, checked:false, assigned:null,
    skill:diagnosis.skill, plan:null, streak:0, verified:false, closed:false,
    audit:[{at:0,actor:'Agent',message:message+' · '+diagnosis.title}]
  }
}

export function confirmed(c) {
  return c.streak>=2 && isHealthy(c.sample)
}

export function phase(c) {
  if (c.closed) return 'Closed'
  if (!c.diagnosis.immediate && !c.checked) return 'Partner check'
  if (c.skill && !c.assigned) return c.diagnosis.immediate ? 'Safety escalation' : 'Assignment'
  if (!c.plan) return 'Driver plan'
  if (!confirmed(c)) return 'Recovery'
  if (!c.verified) return 'Verification'
  return 'Closure'
}

export function choices(c) {
  switch (phase(c)) {
    case 'Partner check': return ['observed','unsure']
    case 'Safety escalation':
    case 'Assignment': return match(c.seed.team,c.skill) ? ['assign'] : []
    case 'Driver plan': return ['approve']
    case 'Recovery':
    case 'Verification':
    case 'Closure':
      return [...(confirmed(c) ? [c.verified?'close':c.skill?'technician':'partner'] : ['sample']), 'relapse','delay']
    default: return []
  }
}

export function step(previous, action) {
  if (!choices(previous).includes(action)) throw Error('Action blocked at '+phase(previous))
  const c = {...previous,time:previous.time+10,audit:[...previous.audit]}
  const log = (actor,message)=>c.audit.push({at:c.time,actor,message})
  const ageBy = seconds => { c.sample = {...c.sample,age:c.sample.age+seconds} }
  ageBy(10)
  switch(action) {
    case 'observed':
    case 'unsure':
      c.checked = true
      if (action==='unsure') c.skill = 'Safety'
      log('Partner',action==='observed'?'Remote dashboard matches report':'Unable to confirm • safety specialist requested')
      break
    case 'assign': {
      c.assigned = {...match(c.seed.team,c.skill), at:c.time}
      log('Operator','Approved '+c.assigned.name+' • '+c.skill+' technician • ETA '+c.assigned.minutes+' min')
      break
    }
    case 'approve': {
      // Independent synthetic candidate snapshot at decision time.
      c.plan = route(c.seed.sites,c.seed.demand)
      const stops = c.plan.stops.map(s=>s.name+' × '+s.count).join(', ')
      log('Operator','Approved '+(stops||'no diversion')+' • '+c.plan.remaining+' held for network review')
      break
    }
    case 'delay':
      c.time+=ttl
      ageBy(ttl)
      c.streak=0
      c.verified=false
      log('Simulator','Feed delayed • evidence and sign-off expired')
      break
    case 'relapse':
      c.sample={...c.seed.sample}
      c.streak=0
      c.verified=false
      log('Simulator','Original fault repeated • recovery evidence reset')
      break
    case 'sample': {
      const arrival = c.assigned ? c.assigned.at+c.assigned.minutes*60 : 0
      c.time=Math.max(c.time+20,arrival)
      c.sample={...healthy}
      c.streak++
      log('Simulator','Healthy sample '+c.streak+'/2 • all 6 online, charging, successful swap, no alerts')
      break
    }
    case 'technician':
    case 'partner':
      c.verified=true
      log(c.assigned?.name || 'Partner','Verified restored service and alarm clearance')
      break
    case 'close':
      if (!isHealthy(c.sample)) throw Error('Telemetry expired')
      c.closed=true
      log('Operator','Approved verified closure')
      break
  }
  return c
}

// Store commands only. Rebuild all derived state and enforce every guard on reload.
export function replay(seed, actions) {
  return actions.reduce(step,start(seed))
}
