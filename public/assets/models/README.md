# Personalized 3D Character Asset Specification

Place the final approved, fully rigged 3D humanoid model here:

`public/assets/models/sipan-character.glb`

Once placed, update `public/assets/models/manifest.json` to `"ready": true`. `CharacterRig3D.tsx` will automatically load it, normalize height to match the 42U server rack (`2.29` scene units ≈ `1.76m`), ground the feet flush on the raised access floor (`Y = -1.35`), enable shadows, and bind skeletal animations.

## Required Reference Photos (for Likeness Accuracy)
Do not generate or guess facial features from a single portrait. Supply:
1. Front neutral portrait (even diffused lighting, eyes level, glasses optional/separate mesh).
2. Left and right 90° profile photos.
3. Three-quarter (45°) left and right photos.
4. Full-body front and side standing photo (for exact shoulder/torso/leg proportions).

## Appearance & Wardrobe
- Accurate facial likeness, natural short dark hair, realistic skin PBR (`baseColor`, `normal`, `roughness`).
- Thin silver round glasses (separate optional mesh).
- Fitted matte black technical shirt with small subtle cyan-turquoise `SD` logo on left chest.
- Dark charcoal trousers, professional black shoes.
- Rugged light/silver smartwatch on the **left** wrist.

## Technical Rig & Format Requirements
- **Format:** Binary glTF 2.0 (`.glb`), Draco/meshopt optional.
- **Scale & Orientation:** `Y`-up, facing `+Z`, feet sole exactly at `Y = 0`, real height `1.70–1.85m` (auto-normalized).
- **Polygon Budget:** `15,000 – 45,000` triangles total for smooth 60 FPS desktop / 30+ FPS mobile WebGL.
- **Textures:** Embedded PBR (`1024×1024` or `2048×2048` max, compressed PNG/WebP/KTX2).
- **Skeleton:** Standard humanoid armature (Mixamo / Ready Player Me / Unreal Manny / glTF Humanoid compatible) with fingers on right hand.

## Required Skeletal Animation Clips (exact or substring match)
1. `idle` (standing relaxed, subtle weight shift)
2. `breathing` (optional additive or blended into `idle`)
3. `walk` (in-place walk cycle, root motion disabled)
4. `stop` (decelerate to neutral stance)
5. `turn` (in-place turn toward workstation)
6. `look_monitor` (head/neck aim toward monitor)
7. `reach_right_arm` (right shoulder/elbow reaching toward desk)
8. `use_mouse` (right hand resting/moving slightly on mouse)

## Recommended Authoring Workflow
- Character Creator 4 + Headshot 2 (multi-angle photos → rigged export → Blender cleanup → `.glb`), **or**
- Blender + KeenTools FaceBuilder (multi-angle likeness) + Mixamo auto-rig/animations → export embedded `.glb`.
