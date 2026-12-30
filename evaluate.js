import {cases} from './fixtures.js'
import {route, slots} from './engine.js'

// Manual desk policy: look up one nearest eligible alternate, fill it, hold the rest.
export function evaluate(seeds=cases) {
  const rows=seeds.map(({id,sites,demand})=>{
    const nearest=sites.filter(slots).sort((a,b)=>a.km-b.km)[0]
    const manual=nearest ? Math.min(demand,slots(nearest)) : 0
    const agent=demand-route(sites,demand).remaining
    return {id,demand,manual,agent}
  })
  const total=key=>rows.reduce((sum,row)=>sum+row[key],0)
  return {rows,demand:total('demand'),manual:total('manual'),agent:total('agent')}
}

if (typeof process!=='undefined' && process.argv[1]?.endsWith('evaluate.js')) {
  const {rows,...totals}=evaluate()
  console.log('Synthetic drivers with a proposed slot • eight independent cases')
  console.table(rows)
  console.log(totals)
}
