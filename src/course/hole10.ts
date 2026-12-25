import {bunker} from './bunker'
import card from './scorecard.json'
import {treeBoundary,projection,type Point,type Surface,type Row} from './plan'
const score = card.holes.find(h => h.n === 10)!
export type {Point,Surface,Tee} from './plan'
// WolfGolfLinks-hole-10-v6, 1200 × 2480. Keep plan coordinates separate
// from the scorecard stations. +x is right, +z is down the page.
const scale=2.78
// A station labels a cross-section. Its dot may be on the edge of a
// bunker or in the rough. Pick a line of play inside the fairway at each
// marked row, then solve dz from the measured segment length and dx.
// Interpolate the artwork between these rows, including both tree lines.
const controls=[
  [0,822,769],[100,620,966],[150,563,1105],[183,529,1204],
  [200,519,1245],[263,476,1430],[300,512,1515],
  [score.red,603,1743],[score.yellow,775,1932],[score.white,822,2032]
]
const {plan,trace,lineOfPlay}=projection(scale,controls)
export {lineOfPlay}
const fairway=trace([
 [701,851,851],[705,815,874],[724,775,894],[750,749,901],[781,724,890],
 [793,685,880],[813,648,858],[830,590,819],[842,575,750],[870,590,716],
 [904,587,687],[945,565,658],[982,546,641],[1015,515,626],[1050,523,622],
 [1091,526,633],[1119,515,634],[1160,497,620],[1210,485,607],[1260,468,594],
 [1300,461,587],[1324,446,582],[1360,387,574],[1387,363,568],[1410,361,565],
 [1450,398,567],[1500,428,574],[1545,457,587],[1590,477,605],[1620,496,626],
 [1667,545,650],[1704,615,657],[1719,638,652],[1723,646,646]
])
const clearing=trace([
 [676,844,864],[697,793,884],[721,734,897],[755,697,923],[779,652,963],
 [805,588,944],[830,559,925],[831,559,809],[847,568,763],[878,576,707],
 [913,566,674],[958,529,646],[988,486,634],[1035,483,624],[1052,480,699],
 [1090,472,717],[1136,473,712],[1184,461,685],[1205,455,650],[1224,447,606],
 [1289,445,588],[1320,413,577],[1360,358,569],[1395,338,563],[1440,372,569],
 [1500,411,579],[1570,451,604],[1610,462,638],[1660,499,650],[1713,564,673],
 [1744,578,704],[1785,623,716],[1820,639,742],[1880,673,799],[1935,700,862],
 [2000,747,866],[2050,790,886],[2075,812,852],[2085,830,830]
])
const green=trace([[723,829,829],[727,803,853],[739,793,873],[754,791,879],
 [771,788,878],[795,781,859],[808,787,842],[817,796,820],[819,808,808]])
const markers=[100,150,200,300]
const stations=[plan(608,966),plan(563,1105),plan(519,1245),plan(585,1515)]
function pit(depth:number,rows:Row[]){
 const outline=rows.map(([v,l])=>plan(l,v))
 for(const [v,l,r] of rows.slice().reverse())if(l!==r)outline.push(plan(r,v))
 return bunker(depth,outline,baseHeight)
}
export const hole={
 ...score,markers,stations,green,pin:plan(822,769),
 tees:{white:plan(822,2032),yellow:plan(775,1932),red:plan(603,1743)},
 bunkers:[
   pit(1.68,[[752,780,780],[757,770,787],[766,762,786],[783,753,780],[799,758,776],[805,768,768]]),
   pit(1.78,[[816,691,691],[820,665,699],[829,660,698],[841,668,694],[850,681,689],[852,685,685]]),
   pit(1.32,[[1198,556,556],[1207,546,568],[1226,542,562],[1240,531,557],[1249,529,544],[1251,537,537]]),
   pit(1.22,[[1426,514,514],[1433,503,525],[1444,507,533],[1459,516,532],[1464,525,525]])
 ],
 waste:[
   trace([[754,905,905],[770,894,962],[802,869,937],[822,835,913],[830,793,897],[869,825,865],[884,844,844]]),
   trace([[1051,681,681],[1062,645,707],[1100,649,717],[1146,647,702],[1190,659,676],[1201,663,663]])
 ]
}
// The 3D distance posts take a station number, not a world z.
function postRow(station:number){return fairway.at(stations[markers.indexOf(station)].z)!}
export function centre(station:number){const r=postRow(station);return (r.left+r.right)/2}
export function width(station:number){const r=postRow(station);return (r.right-r.left)/2}

export function margin(x:number,z:number){
  const row=clearing.at(z)
  let gap=row?Math.max(row.left-x,x-row.right):Infinity
  // The waste area behind the green shares rows with the approach,
  // with a wedge of trees between them.
  for(const w of hole.waste){
    const r=w.at(z)
    if(r)gap=Math.min(gap,Math.max(r.left-x,x-r.right))
  }
  return gap
}
export const beyondTrees=treeBoundary(margin)
export function surface(x:number,z:number):Surface{
  if(green.contains(x,z))return 'greenas'
  for(const b of hole.bunkers)if(b.contains(x,z))return 'bunkeris'
  for(const w of hole.waste)if(w.contains(x,z))return 'viržiai'
  if(fairway.contains(x,z))return 'ferveis'
  for(const t of tees){
    const dz=z-t.z
    if(Math.abs(dz)<(t===hole.tees.yellow?12:6)&&Math.abs(x-t.x-.49*dz)<4)return 'ferveis'
  }
  return margin(x,z)>0?'miškas':'rafas'
}
const tees=Object.values(hole.tees)
function baseHeight(x:number,z:number){
  const s=Math.sin
  const waves=1.1*s(z*.052)+.6*s(x*.09+z*.035)+.21*s(x*.19-z*.086)
  const t=Math.min(1,Math.max(0,(Math.hypot(x,z)-22)/28))
  const blend=t*t*(3-2*t)
  const original=waves*blend+(1-blend)*(.06*s(x*.14)+.045*s(z*.22))
  // Fade back to the original ground before the greenside bunker mesh.
  if(x<=-10||blend===1)return original
  const edge=Math.min(1,(x+10)/12)
  const bank=(u:number)=>u-4*Math.atan(u/4)
  const contour=.005*x+.003*z+.014*bank(x)+.009*bank(z)
  return original+(contour-original)*edge**2*(3-2*edge)*(1-blend)
}

export function height(x:number,z:number){
  for(const b of hole.bunkers)if(b.covers(x,z)&&!green.contains(x,z))return b.sample(x,z)
  return baseHeight(x,z)
}
export function distance(a:Point,b=hole.pin){return Math.hypot(a.x-b.x,a.z-b.z)}
let seed=103
export function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const trees:(Point & {h:number})[]=[]
for(let z=-49;z<495;z+=4.4){
  for(let x=-206;x<82;x+=4.6){
    const px=x+random()*3,pz=z+random()*3
    if(margin(px,pz)<1||surface(px,pz)!=='miškas')continue
    // Also cover the transverse tree lines across the two ends of the hole.
    for(let dz=-24;dz<=24;dz+=4){
      if(margin(px,pz+dz)>Math.sqrt(625-dz*dz))continue
      trees.push({x:px,z:pz,h:7+random()*10})
      break
    }
  }
}

// Ordered landing targets from the pin back towards the tee. Stay left
// of the fairway traps and leave room to turn right past the last trees.
export const route=[plan(622,895),plan(606,959),plan(566,1105),
 plan(512,1213),plan(492,1300),plan(455,1420),plan(502,1515),
 plan(571,1630),hole.tees.red,hole.tees.yellow,hole.tees.white]

const initialSeed=seed
export function reset(){seed=initialSeed}
