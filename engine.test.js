import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,healthy} from './fixtures.js'
import {start,step,choices,phase,replay,match,slots,route,diagnose,isHealthy} from './engine.js'
import {evaluate} from './evaluate.js'

const path = [
  ['observed','assign'], ['assign'], ['assign'], ['observed'],
  ['assign'], ['assign'], ['observed','assign'], ['observed','assign']
]
for (const [index,seed] of cases.entries()) {
  test(seed.report+' → guarded closure',()=>{
    let c=start(seed)
    const actor=index===3?'partner':'technician'
    for (const a of [...path[index],'approve','sample','sample',actor]) {
      assert.throws(()=>step(c,'close'))
      c=step(c,a)
    }
    assert.equal(phase(c),'Closure')
    assert.throws(()=>step(c,actor==='partner'?'technician':'partner'))
    for (const fault of ['relapse','delay']) {
      const interrupted=step(c,fault)
      assert.equal(interrupted.verified,false)
      assert.throws(()=>step(interrupted,'close'))
      assert.throws(()=>step(step(interrupted,'sample'),actor))
      assert.equal(phase(step(step(interrupted,'sample'),'sample')),'Verification')
    }
    c=step(c,'close')
    assert.equal(phase(c),'Closed')
    assert.deepEqual(choices(c),[])
    assert.ok(c.audit.every((e,i)=>!i||e.at>c.audit[i-1].at))
    assert.ok(isHealthy(c.sample))
    assert.equal(start(seed).closed,false)
  })
}
test('safety alarms override old data and bypass partner checks',()=>{
  for (const i of [1,2,4,5]) {
    const c=start(cases[i])
    assert.deepEqual(choices(c),['assign'])
    assert.equal(c.skill,'Safety')
    assert.throws(()=>step(c,'observed'))
    assert.throws(()=>step(c,'approve'))
    assert.equal(step(c,'assign').assigned.skill,'Safety')
  }
  assert.equal(diagnose({...healthy,alert:true,age:999}).title,'Battery safety alert')
  assert.equal(diagnose({...healthy,power:null}).immediate,true)
})
test('unknown observation upgrades to specialist, no assignment without availability',()=>{
  const c=step(start(cases[3]),'unsure')
  assert.equal(c.skill,'Safety')
  assert.equal(match(cases[1].team,'Safety').name,'Arun Roy')
  assert.deepEqual(choices(start({...cases[5],team:[]})),[])
  assert.equal(start(cases[7]).diagnosis.certainty,'Uncertain')
  assert.throws(()=>replay(cases[5],['close']))
})
test('health is fail-closed for missing or invalid fields',()=>{
  for (const key of Object.keys(healthy)) assert.equal(isHealthy({...healthy,[key]:null}),false,key)
  for (const age of [-1,121,Infinity]) assert.equal(isHealthy({...healthy,age}),false)
  assert.equal(isHealthy({...healthy,age:120}),true)
})
test('routing respects distance, queued demand, stale and offline sites',()=>{
  for (const seed of cases) {
    const {stops,remaining}=route([...seed.sites].reverse(),seed.demand)
    assert.ok(stops.every((s,i)=>s.count<=slots(s) && s.count>0 && (!i||stops[i-1].km<=s.km)))
    assert.equal(stops.reduce((n,s)=>n+s.count,remaining),seed.demand)
    assert.ok(stops.every(s=>s.name!=='MG Road'))
  }
  assert.deepEqual(route(cases[6].sites,5),{stops:[],remaining:5})
  assert.deepEqual(route(cases[0].sites,7).stops.map(s=>s.count),[3,3,1])
})
test('fixed benchmark is repeatable and reconciles',()=>{
  const a=evaluate()
  assert.deepEqual(a,evaluate())
  assert.equal(a.demand,47)
  assert.equal(a.manual,20)
  assert.equal(a.agent,38)
})
