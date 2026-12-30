// Each case is an independent replay of a fictional network at 09:00 IST.
export const healthy = {
  power:true, online:6, failures:0, charging:true, alert:false, swap:true, age:0
}
const pool = [
  {name:'Riya Sen', skill:'Safety', minutes:4, available:false},
  {name:'Kabir Rao', skill:'Service', minutes:6, available:true},
  {name:'Asha Das', skill:'Safety', minutes:12, available:true},
  {name:'Arun Roy', skill:'Safety', minutes:17, available:true}
]

function seed(id, name, report, demand, values, spots, busy = false) {
  const sites = ['Sector 29','Lake Road','City Centre','MG Road'].map((label,i)=>({
    name:label, km:[1.4,2.1,3.6,0.7][i], ready:spots[i] ?? 8,
    queue:[1,2,0,0][i], age:i===3 ? 370 : 20, up:i!==2 || spots[2]!==null
  }))
  return {
    id, name, report, demand, sites,
    team:pool.map(t=>({...t,available:t.available && !(busy && t.name==='Asha Das')})),
    sample:{...healthy,swap:false,...values}
  }
}

export const cases = [
  seed('GGM-042','Sector 14','Bay 04 stopped reporting',7,{online:5},[4,5,3]),
  seed('GGM-018','Udyog Vihar','Station power lost',9,{power:false,online:0,charging:false},[1,7,2],true),
  seed('GGM-057','Sushant Lok','Repeated charge failures',4,{failures:3,charging:false},[5,3,1]),
  seed('GGM-031','Civil Lines','Telemetry delayed',5,{age:540},[3,6,2]),
  seed('GGM-026','DLF Phase II','Meters disagree',6,{power:false,charging:true},[2,3,2]),
  seed('GGM-069','Palam Vihar','Battery temperature alarm',8,{alert:true,charging:false,age:145},[5,4,4]),
  seed('GGM-083','Sector 56','Charger down • no spare capacity',5,{online:4},[1,2,null]),
  seed('GGM-095','Railway Road','Unclassified interruption',3,{online:null,charging:null},[1,3,3])
]
