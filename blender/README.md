# Bebriuko kalėdinis žaidimas · 3D assets

From the repository root, run

```sh
bash blender/build_all.sh
```

The script uses /usr/bin/blender 4.0.2 in background mode with factory settings. No downloads or image files are required. The three stages are also runnable individually, for example `/usr/bin/blender -b --factory-startup --python blender/verify.py`.

1. `build.py` generates the meshes, materials, skin and NLA tracks and writes four uncompressed GLBs to `public/models/`. The builder computes vertex weights by anatomical region and position, including smooth transitions at joints.
2. `verify.py` resets Blender before each import, prints names, sizes and indexed triangle counts, and checks clip lengths, the right-hand socket and triangle budgets.
3. `preview.py` loads those exports and checks Swing clearance and renders six transparent 1024 × 1024 Eevee PNGs and a 1500 × 920 swing sheet to `public/models/previews/`. The lineup scales items individually for visibility. The miniature landscape and studio lights exist only in the previews.

## Three.js

Use metres at scale 1. glTF uses +Y up. The character faces +Z and swings toward +X. Each prop's origin is at its base. Each club starts at the grip and extends down local −Y. All the named objects within a club or prop library share the origin. Pick individual nodes with `getObjectByName` and clone the whole node, including its material submeshes.

```js
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
const [player, clubs, props] = await Promise.all(
  ['beaver', 'clubs', 'props'].map(id => loader.loadAsync('/models/' + id + '.glb'))
)
const socket = player.scene.getObjectByName('club_socket')
const driver = clubs.scene.getObjectByName('Driver').clone(true)
socket.add(driver)
const mixer = new AnimationMixer(player.scene)
mixer.clipAction(player.animations.find(c => c.name === 'Address')).play()
const ball = props.scene.getObjectByName('Ball').clone(true)
ball.position.set(0.043, 0, 0.733)
scene.add(player.scene, ball)
// Call mixer.update(elapsedSecondsSinceLastFrame) in the game loop.
```

The ball coordinates above are relative to the player's ground origin before any heading rotation. Use a common parent for both when aiming. Remove the old club from the socket before adding another. For multiple skinned characters use SkeletonUtils.clone.

## beaver.glb

`Bebriukas` is the armature and `BebriukasMesh` the skinned character. The beaver stands about 1 m tall including the hat. The shaft grip attaches directly to `club_socket`, a child of `hand.R`, with no additional rotation. Blender bone names are `root`, `spine`, `chest`, `neck`, `head`, `hat_tip`, `tail_1`, `tail_2` and paired `shoulder`, `upper_arm`, `lower_arm`, `cuff`, `sleeve`, `hand`, `upper_leg`, `lower_leg`, `foot` with .L and .R suffixes. Three.js may strip punctuation from bone names.

| GLB clip | Seconds | Playback |
| --- | ---: | --- |
| Idle | 2 | Loop |
| Address | 2 | Loop |
| Swing | 1.6 | Once, impact at 22/30 s (45.8%) |
| Putt | 1.2 | Once, shorter stroke |
| Celebrate | 1.5 | Once |
| Sad | 1.5 | Once |

The Blender importer appends the armature name to action names. Use the exact GLB names above for AnimationMixer. Set one-shot actions to LoopOnce and blend back to Idle or Address.

In `swing_sheet.png`, the columns show the top (frame 15), impact (22) and finish (48). The front view is above the target-side view. The backswing turns the shoulders about 86° and the hips 41°. The cuff and sleeve bones let the arms extend independently of wrist rotation. The preview script checks all five clubs against the ground and the skinned character (excluding arms and hands) every quarter frame.

## tee_sign.glb

Place `TeeSign` at ground level with local +Z toward the viewer. The roof is 1.36 m wide and 1.72 m above ground. Its child `SignFace` is a flat 0.96 × 0.54 m rectangle with **16:9** aspect ratio and full 0–1 UVs. The separate `SignFace` material is plain green. For a canvas with a painted background, clone the material per hole, set its color to white, assign a 1024 × 576 CanvasTexture with `flipY = false` and `colorSpace = THREE.SRGBColorSpace`, and set the material's `needsUpdate` flag. The hole 10 lettering and dots exist only in the preview, which uses the installed DejaVu Sans Bold font.

## clubs.glb and props.glb

| Nodes | Dimensions at scale 1 |
| --- | --- |
| Driver, Wood, Iron, Wedge, Putter | About 0.55 m grip origin to head |
| Pine_A, Pine_B, Pine_C | 8, 11, 14 m tall |
| XmasTree | About 3.18 m including star |
| Gift_Red, Gift_Green, Gift_Gold | 0.29–0.38 m box widths |
| Flag, Cup | 2.2 m pin, 0.108 m cup opening |
| TeeMarker_White, TeeMarker_Yellow, TeeMarker_Red | About 0.18 m tall |
| DistanceMarker_100, DistanceMarker_150, DistanceMarker_200, DistanceMarker_300 | 0.62 m tall, red, yellow, white and blue respectively |
| Bench, Rake | 1.6 m wide, 1.52 m tall respectively |
| Ball | 0.0427 m diameter, centre 0.02135 m above origin |
| Lantern, CandyCane | About 0.52 and 0.76 m tall |

The lights use emissive materials. A visible halo depends on the game's bloom settings.
