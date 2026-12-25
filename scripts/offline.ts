import { DefaultLoadingManager } from 'three'

// build.mjs supplies every public/models/**/*.glb, including files whose names
// are computed at runtime. Use normal GLTFLoader.load('/models/name.glb', …)
// with Three's default manager. FileLoader then reads a data URI, never file://.
// Keep textures/buffers inside the GLB. Missing files follow the loader error path.
declare const __MODELS__: Record<string, string>
const models = __MODELS__
export function embedded(url: string) {
  const path = decodeURI(new URL(url, location.href).pathname)
  return models[path]
}
DefaultLoadingManager.setURLModifier(url => {
  if (/^(data|blob):/i.test(url)) return url
  return embedded(url) ?? 'data:application/octet-stream;base64,'
})
