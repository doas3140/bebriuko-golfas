import { swingPlayer } from './swing'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { beaver } from '../src/render/models'
import { embedded } from '../scripts/offline'

const element = (id: string) => document.getElementById(id)!
const select = (id: string) => element(id) as HTMLSelectElement
const model = select('model'), node = select('node')
const canvas = document.querySelector('canvas')!
const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(36)
const controls = new OrbitControls(camera, canvas)
controls.autoRotateSpeed = 1.4
const key = new T.DirectionalLight(0xffefd8, 2.1)
key.position.set(3,5,4)
scene.add(key, new T.HemisphereLight(0xffffff,0xffe7d2,1.8))
const grid = new T.GridHelper(16, 32, 0x578477, 0x739c91)
grid.material.transparent = true
grid.material.opacity = .35
scene.add(grid)

const bounds = new T.Box3()
const center = new T.Vector3(), size = new T.Vector3()
let view = 'front'
const directions: Record<string,T.Vector3> = {
  front:new T.Vector3(0,.12,1), side:new T.Vector3(1,.13,.28), back:new T.Vector3(0,.12,-1)
}
for (const id of Object.keys(directions)) element(id).onclick = () => {
  view = id
  if (controls.autoRotate) element('spin').click()
  frame()
}
function frame() {
  const width = canvas.clientWidth, height = canvas.clientHeight
  if (!width || !height) return
  renderer.setSize(width,height,false)
  camera.aspect = width/height
  if (!bounds.isEmpty()) {
    const radius = Math.max(size.length()/2,.001)
    const direction = player ? directions[view].clone().normalize() : new T.Vector3(size.x > 2*size.y ? 0 : .29,.19,1).normalize()
    if (player) {
      for (const id of Object.keys(directions)) element(id).setAttribute('aria-pressed',String(id===view))
      current!.children[0].localToWorld(center.set(0,.51,.10))
    }
    camera.position.copy(center).add(direction)
    camera.lookAt(center)
    // Fit all eight corners, including the near side of deep objects.
    const inverse = camera.quaternion.clone().invert()
    const slope = Math.tan(T.MathUtils.degToRad(camera.fov/2))
    // The full swing extends ±0.87 m across the stance and 0.67 m forward.
    let distance = player ? .66 + Math.max(.65,.94/camera.aspect)/slope : 0
    if (!player) {
      for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) {
        const p = new T.Vector3(x,y,z).multiply(size).multiplyScalar(.5).applyQuaternion(inverse)
        distance = Math.max(distance,p.z + 1.26*Math.max(Math.abs(p.x)/camera.aspect,Math.abs(p.y))/slope)
      }
    }
    camera.near = radius/1000
    camera.far = radius*150
    controls.maxDistance = radius*80
    controls.target.copy(center)
    camera.position.copy(center).addScaledVector(direction,distance)
    controls.update()
  }
  camera.updateProjectionMatrix()
}
new ResizeObserver(frame).observe(canvas)
element('reset').onclick = frame

type Asset = { scene: T.Group, animations: T.AnimationClip[] }
const assets = new Map<string,Promise<Asset>>()
function load(id: string) {
  if (!assets.has(id)) {
    if (id === 'beaver-code') {
      const body = beaver().body
      body.name = 'Bebriukas'
      assets.set(id, Promise.resolve({scene:new T.Group().add(body), animations:[]}))
    } else {
      const url = '/models/'+id+'.glb'
      if (!embedded(url)) return
      assets.set(id,new GLTFLoader().loadAsync(url))
    }
  }
  return assets.get(id)!
}

let current: T.Group | undefined
let player: ReturnType<typeof swingPlayer> | undefined
function wireframe() {
  current?.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return
    for (const material of [obj.material].flat()) material.wireframe = pressed('wire')
  })
}
const pressed = (id:string) => element(id).getAttribute('aria-pressed') === 'true'
for (const id of ['spin','wire']) element(id).onclick = () => {
  element(id).setAttribute('aria-pressed',String(!pressed(id)))
  controls.autoRotate = pressed('spin')
  wireframe()
}

const labels: Record<string,string> = {
  Idle:'Ramybė', Address:'Pasiruošimas', Swing:'Svingas', Putt:'Ridenimas',
  Celebrate:'Džiaugsmas', Sad:'Liūdesys',
  Driver:'Starto lazda', Wood:'Medinė lazda', Iron:'Geležinė lazda',
  Wedge:'Pleištas', Putter:'Ridenimo lazda',
  Pine_A:'Pušis A', Pine_B:'Pušis B', Pine_C:'Pušis C', XmasTree:'Kalėdų eglutė',
  Gift_Red:'Raudona dovana', Gift_Green:'Žalia dovana', Gift_Gold:'Auksinė dovana',
  Flag:'Vėliavėlė', Cup:'Duobutė', TeeMarker_White:'Baltas starto žymeklis',
  TeeMarker_Yellow:'Geltonas starto žymeklis', TeeMarker_Red:'Raudonas starto žymeklis',
  Bench:'Suolas', Rake:'Grėblys', Ball:'Kamuoliukas', Lantern:'Žibintas', CandyCane:'Saldainis'
}
function label(name:string) {
  return labels[name] ?? name.replace(/^DistanceMarker_(\d+)$/, 'Atstumo žymeklis · $1 m')
}

// Keep the rig and its animation targets together. Each exported root gets
// a separate offset parent so animated local transforms remain untouched.
function layout(root:T.Group, name:string) {
  if (!root.userData.laidOut) {
    for (const [index,part] of [...root.children].entries()) {
      const offset = new T.Group()
      offset.userData.label = part.userData.name || part.name || 'Objektas '+(index+1)
      root.add(offset.add(part))
    }
    root.userData.laidOut = true
  }
  node.replaceChildren(new Option('Visi',''), ...root.children.map(o=>new Option(label(o.userData.label)+' · '+o.userData.label,o.userData.label)))
  node.value = name
  element('parts').hidden = root.children.length < 2 && !name
  if (node.selectedIndex < 0) throw Error('Nežinomas objektas „'+name+'“')
  let cursor = 0, triangles = 0
  for (const part of root.children) {
    part.visible = !name || part.userData.label === name
    if (!part.visible) continue
    part.position.set(0,0,0)
    part.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(part,true)
    if (box.isEmpty()) continue
    const extent = box.getSize(new T.Vector3())
    part.position.set(cursor-box.min.x,-box.min.y,-(box.min.z+box.max.z)/2)
    bounds.union(box.translate(part.position))
    cursor += extent.x + extent.length()*.14
    part.traverseVisible(obj=>{
      if (obj instanceof T.Mesh) {
        const g = obj.geometry
        triangles += (g.index ?? g.attributes.position).count/3 * (obj instanceof T.InstancedMesh ? obj.count : 1)
      }
    })
  }
  if (bounds.isEmpty()) throw Error('Modelyje nėra geometrijos')
  bounds.getCenter(center)
  bounds.getSize(size)
  grid.position.set(center.x,-size.length()*.001,center.z)
  grid.scale.setScalar(size.length()/5)
  grid.visible = true
  element('triangles').textContent = triangles.toLocaleString('lt-LT')
  element('dimensions').textContent = size.toArray().map(n=>n.toLocaleString('lt-LT',{maximumFractionDigits:3})).join(' × ')+' m'
  element('stats').hidden = false
}

let revision = 0
async function show() {
  const request = ++revision
  player?.dispose()
  player = undefined
  if (current) scene.remove(current)
  current = undefined
  bounds.makeEmpty()
  grid.visible = false
  for (const id of ['stats','parts','animation']) element(id).hidden = true
  const params = new URLSearchParams(location.hash.slice(1))
  const id = params.get('model') ?? 'beaver'
  model.value = id
  const status = element('status')
  if (model.selectedIndex < 0) { status.textContent = 'Nežinomas modelis „'+id+'“'; return }
  status.textContent = 'Kraunama…'
  try {
    const [asset,clubs] = await Promise.all([load(id),id==='beaver' ? load('clubs') : undefined])
    if (revision !== request) return
    if (!asset) { status.textContent = 'Dar nesukurtas'; return }
    layout(asset.scene, params.get('node') ?? '')
    scene.add(current = asset.scene)
    wireframe()
    if (clubs) {
      element('animation').hidden = false
      player = swingPlayer(asset.scene,asset.animations,clubs.scene,params.get('anim') ?? '',label,wireframe)
      view = 'front'
    }
    frame()
    status.textContent = ''
  } catch (error) {
    if (revision === request) status.textContent = error instanceof Error && error.message.startsWith('Nežinomas')
      ? error.message : 'Nepavyko atverti modelio'
    console.error(error)
  }
}
model.onchange = () => { location.hash = 'model='+model.value }
node.onchange = () => { location.hash = 'model='+model.value+(node.value ? '&node='+encodeURIComponent(node.value) : '') }
window.addEventListener('hashchange',show)
show()
let last = performance.now()
renderer.setAnimationLoop(time=>{
  const delta = Math.min(.1,(time-last)/1000)
  last = time
  player?.update(delta)
  controls.update(delta)
  renderer.render(scene,camera)
})
