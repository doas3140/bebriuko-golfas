export type Row=[number,number,number] // image y, left edge, right edge
export type Tee = 'white'|'yellow'|'red'
export type Surface = 'ferveis'|'rafas'|'greenas'|'bunkeris'|'viržiai'|'miškas'|'vanduo'|'tiltas'
export type Point = {x:number,z:number}

export function projection(scale:number,controls:number[][]){
  const origin=controls[0][1]
  const lineOfPlay=controls.map(([metres,u,v])=>({metres,v,x:(u-origin)/scale,z:0}))
  for(let i=1;i<lineOfPlay.length;i++){
    const a=lineOfPlay[i-1],b=lineOfPlay[i]
    b.z=a.z+Math.sqrt((b.metres-a.metres)**2-(b.x-a.x)**2)
  }
  function plan(u:number,v:number){
    const x=(u-origin)/scale
    for(let i=1;i<lineOfPlay.length;i++){
      const a=lineOfPlay[i-1],b=lineOfPlay[i]
      if(v<=b.v)return {x,z:a.z+(v-a.v)*(b.z-a.z)/(b.v-a.v)}
    }
    const last=lineOfPlay.at(-1)!
    return {x,z:last.z+(v-last.v)/scale}
  }
  function trace(rows:Row[]){
    const points=rows.map(([v,l,r])=>({z:plan(0,v).z,left:plan(l,v).x,right:plan(r,v).x}))
    // Cache the last strip for the rasterizer and successive physics ticks.
    let i=1
    const bounds={left:0,right:0}
    function at(z:number){
      if(z<points[0].z||z>points[points.length-1].z)return
      while(z<points[i-1].z)i--
      while(z>points[i].z)i++
      const a=points[i-1],b=points[i],t=(z-a.z)/(b.z-a.z)
      bounds.left=a.left+t*(b.left-a.left)
      bounds.right=a.right+t*(b.right-a.right)
      return bounds
    }
    function contains(x:number,z:number){
      const row=at(z)
      return !!row&&x>=row.left&&x<=row.right
    }
    return {at,contains}
  }
  return {lineOfPlay,plan,trace}
}

// Include the ends and the inside corner of the dogleg in the buffer.
export function treeBoundary(margin:(x:number,z:number)=>number){
 return (x:number,z:number)=>{
  if(margin(x,z)<=23)return false
  for(let dz=-23;dz<=23;dz+=2){
    if(margin(x,z+dz)<=Math.sqrt(529-dz*dz))return false
  }
  return true
}
}
