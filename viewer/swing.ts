import * as T from 'three'

// Grounded ball centres (X, Z) tangent to the exported faces at impact.
// The rig faces +Z, shots travel along +X. Both GLBs are already Y-up.
const contact: Record<string, [number, number]> = {
  Driver: [.05723, .726], Wood: [.05618, .725], Iron: [.03267, .722],
  Wedge: [.03518, .725], Putter: [.03935, .715],
}
const radius = .02135
const ball = new T.Mesh(new T.SphereGeometry(radius, 32, 20), new T.MeshStandardMaterial({color:0xffffff}))
const get = (id: string) => document.getElementById(id)!
const club = get('club') as HTMLSelectElement
const speed = get('speed') as HTMLSelectElement
const scrub = get('scrub') as HTMLInputElement
const smooth = T.MathUtils.smoothstep

export function swingPlayer(root:T.Group, clips:T.AnimationClip[], clubs:T.Group, initial:string,
                            label:(id:string)=>string, wireframe:()=>void) {
  const socket = root.getObjectByName('club_socket')!
  const left = root.getObjectByName('handL')!
  const grip = new T.Vector3()
  root.children[0].add(ball)
  const mixer = new T.AnimationMixer(root)
  const actions = new Map(clips.map(c=>[c.name,mixer.clipAction(c).setLoop(T.LoopOnce,1)]))
  const address = actions.get('Address')!
  let held: T.Object3D
  let active: T.AnimationAction
  let paused = false, clock = 0, duration = 0
  let stroke = false, putt = false
  const lead = .65, hold = .65, fade = .55

  function pause(value:boolean) {
    paused = value
    get('pause').textContent = paused ? '▶ Tęsti' : 'Ⅱ Pauzė'
  }
  get('pause').onclick = () => pause(!paused)
  speed.onchange = () => get('slow').setAttribute('aria-pressed',String(speed.value==='0.25'))
  get('slow').onclick = () => {
    speed.value = speed.value==='0.25' ? '1×' : '0.25'
    speed.dispatchEvent(new Event('change'))
  }
  scrub.oninput = () => {
    pause(true)
    clock = scrub.valueAsNumber
    pose()
  }

  // Sample both actions and ball from one playhead, including during seeks.
  function pose() {
    const t = T.MathUtils.clamp(clock,0,duration)
    active.time = t
    if (stroke) {
      const blend = 1 - smooth(clock,-.22,0) + smooth(clock,duration+hold,duration+hold+fade)
      address.time = clock < 0 ? clock + lead : 0
      address.setEffectiveWeight(blend)
      active.setEffectiveWeight(1-blend)
    }
    mixer.update(0)
    // Local bone interpolation can pull the second paw off the grip during
    // a crossfade. Constrain its centre in the socket space used by beaver.py.
    if (held.visible) {
      socket.localToWorld(grip.set(.034,-.039,0))
      left.position.copy(left.parent!.worldToLocal(grip))
    }
    scrub.valueAsNumber = t
    get('time').textContent = (t.toFixed(2)+' / '+duration.toFixed(2)+' s').replaceAll('.',',')
    const elapsed = stroke ? Math.max(0,t-(putt ? 17 : 22)/30) : 0
    const [x,z] = contact[club.value]
    const travel = putt ? elapsed*(1.55-.42*elapsed) : 13*elapsed
    ball.visible = active === address || (stroke && travel < 3)
    ball.position.set(x+travel,radius+(putt ? 0 : elapsed*(5-4.905*elapsed)),z)
    ball.rotation.z = -travel/radius
  }

  club.replaceChildren(...Object.keys(contact).map(id=>new Option(label(id),id)))
  function attach() {
    held?.removeFromParent()
    held = clubs.getObjectByName(club.value)!.clone(true)
    socket.add(held)
    held.visible = !['Celebrate','Sad'].includes(active.getClip().name)
    wireframe()
    pose()
  }
  club.onchange = attach

  const buttons = ['Swing','Putt','Address','Idle','Celebrate','Sad'].map(name=>{
    const button = document.createElement('button')
    button.dataset.clip = name
    button.textContent = (name==='Swing' ? '▶  ' : '')+label(name)
    button.onclick = () => start(name)
    return button
  })
  get('clips').replaceChildren(...buttons)
  function start(name:string) {
    mixer.stopAllAction()
    active = actions.get(name)!.reset().setEffectiveWeight(1).play()
    duration = active.getClip().duration
    scrub.max = String(duration)
    putt = name==='Putt'
    stroke = putt || name==='Swing'
    clock = stroke ? -lead : 0
    if (stroke) address.reset().play()
    if (putt) club.value = 'Putter'
    else if (stroke && club.value==='Putter') club.value = 'Driver'
    for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.clip===name))
    pause(false)
    attach()
  }
  start(actions.has(initial) ? initial : 'Swing')
  return {
    update(dt:number) {
      if (paused) return
      clock += dt*parseFloat(speed.value)
      const end = duration+(stroke ? hold+fade : 0)
      if (clock>=end) clock -= end+(stroke ? lead : 0)
      pose()
    },
    dispose() {
      mixer.stopAllAction()
      held.removeFromParent()
      ball.removeFromParent()
    }
  }
}
