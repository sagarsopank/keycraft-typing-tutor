import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  HAND_KEYS,
  HIGHLIGHT_NAMES,
  HighlightFinger,
  HandSide,
  KeyCenter,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  STAGE_WORLD_SCALE,
  WorldPoseOffset,
  computePoseGroupOffset,
  easeInOutCubic,
  fitLinearLeastSquares,
  keyPose,
  resolveDualHandPoses
} from './hands3dMapping';

export interface HandsRenderState {
  activeKey: string | null;
  pressedKey: string | null;
  pressSeq: number;
  keyCenters: Record<string, KeyCenter>;
  visible: boolean;
  skinTintHex: number;
  reducedMotion: boolean;
}

export interface HandsEngineOptions {
  host: HTMLElement;
  initialState: HandsRenderState;
  onUnavailable: () => void;
}

interface TransformSnapshot {
  obj: THREE.Object3D;
  p: THREE.Vector3;
  q: THREE.Quaternion;
  s: THREE.Vector3;
}

interface TipAnchor {
  bone: THREE.Bone;
  point: THREE.Vector3;
}

interface CachedTrackSample {
  binding: THREE.PropertyBinding;
  value: ArrayLike<number>;
}

interface HandUniforms {
  highlightMap: { value: THREE.Texture };
  highlightStrength: { value: number };
}

interface PoseTransition {
  from: TransformSnapshot[];
  to: TransformSnapshot[];
  elapsed: number;
  duration: number;
}

interface OffsetTransition {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  elapsed: number;
  duration: number;
}

const FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'] as const;

function resolveAssetRoot(): string {
  const base = import.meta.env?.BASE_URL || '/';
  return `${base.replace(/\/?$/, '/')}hands/`;
}

function snapshotHierarchy(root: THREE.Object3D): TransformSnapshot[] {
  const result: TransformSnapshot[] = [];
  root.traverse((obj) => {
    result.push({
      obj,
      p: obj.position.clone(),
      q: obj.quaternion.clone(),
      s: obj.scale.clone()
    });
  });
  return result;
}

function restoreHierarchy(values: TransformSnapshot[]): void {
  for (const { obj, p, q, s } of values) {
    obj.position.copy(p);
    obj.quaternion.copy(q);
    obj.scale.copy(s);
  }
}

function prepareTexture(texture: THREE.Texture): THREE.Texture {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.y = -1;
  texture.offset.y = 1;
  return texture;
}

function createHandMaterial(
  skinTexture: THREE.Texture,
  zeroTexture: THREE.Texture,
  skinTintHex: number
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    map: skinTexture,
    roughness: 0.55,
    metalness: 0,
    color: skinTintHex,
    side: THREE.DoubleSide,
    toneMapped: false
  });

  const uniforms: HandUniforms = {
    highlightMap: { value: zeroTexture },
    highlightStrength: { value: 0 }
  };

  material.userData.highlight = uniforms;
  material.customProgramCacheKey = () => 'keycraft-keyflow-hand-highlight-v1';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      '#include <common>\nuniform sampler2D highlightMap;\nuniform float highlightStrength;'
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\nvec4 fingerColor = texture2D(highlightMap, vMapUv);\ndiffuseColor.rgb = mix(diffuseColor.rgb, fingerColor.rgb, fingerColor.a * highlightStrength * .95);'
    );
  };
  return material;
}

function disposeObjectGeometries(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
    }
  });
  geometries.forEach((g) => g.dispose());
}

class ArticulatedHand {
  readonly side: HandSide;
  readonly root: THREE.Object3D;
  readonly group: THREE.Group;
  readonly materials: THREE.MeshStandardMaterial[] = [];
  baseX = 0;
  baseZ = 0;

  private readonly clips: Map<string, THREE.AnimationClip>;
  private readonly cachedSamples = new Map<string, CachedTrackSample[]>();
  private readonly highlights: Record<HighlightFinger, THREE.Texture>;
  private readonly zeroTexture: THREE.Texture;
  private mesh: THREE.SkinnedMesh | null = null;
  private readonly tips: Partial<Record<(typeof FINGERS)[number], TipAnchor | null>> = {};
  private readonly poseOffsets = new Map<string, WorldPoseOffset>();
  private poseName = '';
  private targetKey: string | null = null;
  private highlightName: HighlightFinger | null = null;
  private motion: PoseTransition | null = null;
  private offsetMotion: OffsetTransition | null = null;
  private currentOffset: WorldPoseOffset = { x: 0, z: 0 };

  constructor(
    gltf: GLTF,
    side: HandSide,
    skinTexture: THREE.Texture,
    highlights: Record<HighlightFinger, THREE.Texture>,
    zeroTexture: THREE.Texture,
    skinTintHex: number
  ) {
    this.side = side;
    this.root = clone(gltf.scene);
    if (side === 'right') {
      this.root.scale.x = -1;
    }

    this.group = new THREE.Group();
    this.group.add(this.root);
    this.clips = new Map(gltf.animations.map((a) => [a.name, a]));
    this.highlights = highlights;
    this.zeroTexture = zeroTexture;

    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = createHandMaterial(skinTexture, zeroTexture, skinTintHex);
        mesh.material = mat;
        mesh.frustumCulled = false;
        this.materials.push(mat);
      }
      if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
        this.mesh = obj as THREE.SkinnedMesh;
      }
    });

    for (const finger of FINGERS) {
      this.tips[finger] = this.findTip(finger);
    }

    this.pose(`default-${side}`, null, true, true);
  }

  private findTip(finger: (typeof FINGERS)[number]): TipAnchor | null {
    const mesh = this.mesh;
    if (!mesh?.skeleton) return null;

    const skeleton = mesh.skeleton;
    const index = skeleton.bones.findIndex(
      (b) => b.name.replace(/[._]/g, '').toLowerCase() === `${finger}1`
    );
    const bone = skeleton.bones[index];
    if (!bone) return null;

    const geometry = mesh.geometry;
    const posAttr = geometry.attributes.position;
    const skinIndexAttr = geometry.attributes.skinIndex;
    const skinWeightAttr = geometry.attributes.skinWeight;
    const samples: THREE.Vector3[] = [];
    const point = new THREE.Vector3();

    for (let i = 0; i < posAttr.count; i++) {
      let weight = 0;
      for (let j = 0; j < 4; j++) {
        if (skinIndexAttr.getComponent(i, j) === index) {
          weight += skinWeightAttr.getComponent(i, j);
        }
      }
      if (weight < 0.65) continue;

      point
        .fromBufferAttribute(posAttr, i)
        .applyMatrix4(mesh.bindMatrix)
        .applyMatrix4(skeleton.boneInverses[index]);
      samples.push(point.clone());
    }

    if (!samples.length) {
      return { bone, point: new THREE.Vector3(0, 0.35, 0) };
    }

    let min = Infinity;
    let max = -Infinity;
    for (const sample of samples) {
      if (sample.y < min) min = sample.y;
      if (sample.y > max) max = sample.y;
    }

    const threshold = max - (max - min) * 0.35;
    const end = samples.filter((p) => p.y > threshold);
    const center = end
      .reduce((acc, v) => acc.add(v), new THREE.Vector3())
      .multiplyScalar(1 / Math.max(1, end.length));

    return { bone, point: center };
  }

  private tipWorldPosition(finger: string): THREE.Vector3 {
    const baseFinger = finger.replace('-full', '') as (typeof FINGERS)[number];
    const tip = this.tips[baseFinger];
    return tip ? tip.bone.localToWorld(tip.point.clone()) : new THREE.Vector3();
  }

  private getSamplesForClip(clipName: string): CachedTrackSample[] | null {
    const cached = this.cachedSamples.get(clipName);
    if (cached) return cached;

    const clip = this.clips.get(clipName);
    if (!clip) return null;

    const samples: CachedTrackSample[] = [];
    for (const track of clip.tracks) {
      const binding = new THREE.PropertyBinding(this.root, track.name);
      binding.bind();
      const values = Float32Array.from(track.createInterpolant().evaluate(0));
      samples.push({ binding, value: values });
    }
    this.cachedSamples.set(clipName, samples);
    return samples;
  }

  private applySample(clipName: string): void {
    const samples = this.getSamplesForClip(clipName);
    if (!samples) return;
    for (const { binding, value } of samples) {
      binding.setValue(value, 0);
    }
  }

  apply(name: string): void {
    this.applySample('base');
    const resolvedName = this.clips.has(name) ? name : `default-${this.side}`;
    this.applySample(resolvedName);
    this.root.updateMatrixWorld(true);
  }

  pose(
    name: string,
    highlight: HighlightFinger | null,
    immediate = false,
    reducedMotion = false,
    targetKey: string | null = null
  ): void {
    if (name !== this.poseName) {
      const from = snapshotHierarchy(this.root);
      this.apply(name);
      const to = snapshotHierarchy(this.root);
      if (!immediate && !reducedMotion) {
        restoreHierarchy(from);
      }

      this.motion =
        immediate || reducedMotion
          ? null
          : {
              from,
              to,
              elapsed: 0,
              duration: 0.2
            };
      this.poseName = name;
    } else if (immediate || reducedMotion) {
      this.motion = null;
    }

    this.targetKey = targetKey;
    const nextOffset =
      (targetKey && this.poseOffsets.get(targetKey)) || { x: 0, z: 0 };
    if (immediate || reducedMotion) {
      this.currentOffset = { ...nextOffset };
      this.offsetMotion = null;
      this.applyPositionWithPulse(0);
    } else if (
      Math.abs(nextOffset.x - this.currentOffset.x) > 1e-5 ||
      Math.abs(nextOffset.z - this.currentOffset.z) > 1e-5
    ) {
      this.offsetMotion = {
        fromX: this.currentOffset.x,
        fromZ: this.currentOffset.z,
        toX: nextOffset.x,
        toZ: nextOffset.z,
        elapsed: 0,
        duration: 0.2
      };
    } else if (this.offsetMotion) {
      this.offsetMotion = null;
    }

    this.highlightName = highlight;
    for (const material of this.materials) {
      const uniforms = material.userData.highlight as HandUniforms;
      uniforms.highlightMap.value =
        (highlight && this.highlights[highlight]) || this.zeroTexture;
      uniforms.highlightStrength.value = highlight ? 1 : 0;
    }
  }

  calibrate(centers: Record<string, KeyCenter>): void {
    this.group.position.set(0, 0, 0);
    this.group.scale.set(1, 1, 1);

    const xs: Array<readonly [number, number]> = [];
    const zs: Array<readonly [number, number]> = [];

    for (const [key, mapping] of Object.entries(HAND_KEYS)) {
      if (!/^[a-z]$/.test(key) || mapping.side !== this.side || !centers[key]) {
        continue;
      }
      this.apply(mapping.pose);
      this.group.updateMatrixWorld(true);
      const p = this.tipWorldPosition(mapping.finger);
      xs.push([p.x, centers[key].x]);
      zs.push([p.z, centers[key].y]);
    }

    const fitX = fitLinearLeastSquares(xs);
    const fitZ = fitLinearLeastSquares(zs);
    if (fitX && fitZ) {
      const [ax, bx] = fitX;
      const [az, bz] = fitZ;
      const sx = ax / STAGE_WORLD_SCALE;
      const sz = az / STAGE_WORLD_SCALE;

      this.group.scale.set(sx, (Math.abs(sx) + Math.abs(sz)) / 2, sz);
      this.group.position.set(
        (bx - STAGE_WIDTH / 2) / STAGE_WORLD_SCALE,
        0,
        (bz - STAGE_HEIGHT / 2) / STAGE_WORLD_SCALE
      );
    }

    this.baseX = this.group.position.x;
    this.baseZ = this.group.position.z;
    this.poseOffsets.clear();

    for (const [key, mapping] of Object.entries(HAND_KEYS)) {
      if (key === ' ' || mapping.side !== this.side || !centers[key]) {
        continue;
      }
      if (!this.clips.has(mapping.pose)) {
        continue;
      }
      this.group.position.set(this.baseX, 0, this.baseZ);
      this.apply(mapping.pose);
      this.group.updateMatrixWorld(true);
      const p = this.tipWorldPosition(mapping.finger);
      const tipStage: KeyCenter = {
        x: p.x * STAGE_WORLD_SCALE + STAGE_WIDTH / 2,
        y: p.z * STAGE_WORLD_SCALE + STAGE_HEIGHT / 2
      };
      this.poseOffsets.set(key, computePoseGroupOffset(tipStage, centers[key]));
    }

    const activePose = this.poseName || `default-${this.side}`;
    this.apply(activePose);
    this.pose(activePose, this.highlightName, true, true, this.targetKey);
  }

  setSkinTint(skinTintHex: number): void {
    for (const material of this.materials) {
      material.color.setHex(skinTintHex);
    }
  }

  applyPositionWithPulse(pulseZ: number): void {
    this.group.position.x = this.baseX + this.currentOffset.x;
    this.group.position.z = this.baseZ + this.currentOffset.z + pulseZ;
  }

  update(delta: number): void {
    if (this.motion) {
      const m = this.motion;
      m.elapsed += delta;
      const t = m.duration ? Math.min(1, m.elapsed / m.duration) : 1;
      const e = easeInOutCubic(t);

      for (let i = 0; i < m.from.length; i++) {
        const a = m.from[i];
        const b = m.to[i];
        a.obj.position.lerpVectors(a.p, b.p, e);
        a.obj.quaternion.slerpQuaternions(a.q, b.q, e);
        a.obj.scale.lerpVectors(a.s, b.s, e);
      }
      this.root.updateMatrixWorld(true);
      if (t === 1) {
        this.motion = null;
      }
    }

    if (this.offsetMotion) {
      const om = this.offsetMotion;
      om.elapsed += delta;
      const t = om.duration ? Math.min(1, om.elapsed / om.duration) : 1;
      const e = easeInOutCubic(t);
      this.currentOffset.x = om.fromX + (om.toX - om.fromX) * e;
      this.currentOffset.z = om.fromZ + (om.toZ - om.fromZ) * e;
      if (t === 1) {
        this.offsetMotion = null;
      }
    }
  }

  hasActiveMotion(): boolean {
    return this.motion !== null || this.offsetMotion !== null;
  }

  dispose(): void {
    this.materials.forEach((m) => m.dispose());
    this.cachedSamples.clear();
  }
}

export class Hands3DSceneController {
  private readonly host: HTMLElement;
  private readonly onUnavailable: () => void;
  private state: HandsRenderState;
  private destroyed = false;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;
  private observer: ResizeObserver | null = null;
  private hands: ArticulatedHand[] = [];
  private gltfScene: THREE.Object3D | null = null;
  private readonly textures: THREE.Texture[] = [];
  private zeroTexture: THREE.DataTexture | null = null;
  private pressAt = -1000;
  private pressSide: HandSide | null = null;
  private lastPressSeq = -1;
  private needsStaticRender = true;
  private lastSkinTint: number;

  constructor(options: HandsEngineOptions) {
    this.host = options.host;
    this.onUnavailable = options.onUnavailable;
    this.state = options.initialState;
    this.lastPressSeq = options.initialState.pressSeq;
    this.lastSkinTint = options.initialState.skinTintHex;

    void this.init();
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    if (this.destroyed) return;
    this.destroy();
    this.onUnavailable();
  };

  private async init(): Promise<void> {
    if (typeof WebGLRenderingContext === 'undefined') {
      this.onUnavailable();
      return;
    }

    try {
      const scene = new THREE.Scene();
      const halfW = STAGE_WIDTH / (STAGE_WORLD_SCALE * 2);
      const halfH = STAGE_HEIGHT / (STAGE_WORLD_SCALE * 2);
      const camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 100);
      camera.position.set(0, 5, 0);
      camera.up.set(0, 0, -1);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power'
      });

      if (!renderer.getContext()) {
        renderer.dispose();
        if (!this.destroyed) this.onUnavailable();
        return;
      }

      if (this.destroyed) {
        renderer.dispose();
        return;
      }

      this.scene = scene;
      this.camera = camera;
      this.renderer = renderer;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0, 0);
      renderer.domElement.setAttribute('aria-hidden', 'true');
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.pointerEvents = 'none';
      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

      // Guard against duplicate canvases on rapid mounts
      this.host.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
      this.host.appendChild(renderer.domElement);

      const syncRendererSize = () => {
        if (!this.renderer || this.destroyed) return;
        const w = this.host.clientWidth;
        const h = this.host.clientHeight;
        if (w > 0 && h > 0) {
          this.renderer.setSize(w, h, false);
          this.needsStaticRender = true;
        }
      };

      this.observer = new ResizeObserver(syncRendererSize);
      this.observer.observe(this.host);
      syncRendererSize();

      scene.add(new THREE.HemisphereLight(0xffffff, 6320264, 1.83));
      const target = new THREE.Vector3(0, 0, -0.825);
      const directionalSpecs: Array<[number, number, [number, number, number]]> = [
        [0xffffff, 2.28, [0, 0.8, -3]],
        [0xb8d4ff, 0.78, [0, 0.45, 1.9]]
      ];
      for (const [color, intensity, position] of directionalSpecs) {
        const light = new THREE.DirectionalLight(color, intensity);
        const dir = new THREE.Vector3(...position).sub(target);
        dir.setLength(dir.length() + 1);
        light.position.copy(target).add(dir);
        light.target.position.copy(target);
        scene.add(light, light.target);
      }

      const zeroTexture = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
      zeroTexture.needsUpdate = true;
      this.zeroTexture = zeroTexture;

      const assetRoot = resolveAssetRoot();
      const textureLoader = new THREE.TextureLoader();
      const gltfLoader = new GLTFLoader();

      const [gltf, skinTexture, ...highlightMaps] = await Promise.all([
        gltfLoader.loadAsync(`${assetRoot}hand.gltf`),
        textureLoader.loadAsync(`${assetRoot}base-1.webp`),
        ...HIGHLIGHT_NAMES.map((name) =>
          textureLoader.loadAsync(`${assetRoot}highlight-${name}.png`)
        )
      ]);

      this.textures.push(skinTexture, ...highlightMaps);
      this.gltfScene = gltf.scene;

      if (this.destroyed) {
        this.disposeResourcesOnly();
        return;
      }

      prepareTexture(skinTexture);
      const highlights = Object.fromEntries(
        HIGHLIGHT_NAMES.map((name, idx) => [name, prepareTexture(highlightMaps[idx])])
      ) as Record<HighlightFinger, THREE.Texture>;

      const hands = (['left', 'right'] as const).map(
        (side) =>
          new ArticulatedHand(
            gltf,
            side,
            skinTexture,
            highlights,
            zeroTexture,
            this.state.skinTintHex
          )
      );

      this.hands = hands;
      for (const hand of hands) {
        scene.add(hand.group);
        hand.calibrate(this.state.keyCenters);
      }

      this.applyCurrentPoses(true);

      const clock = new THREE.Clock();
      renderer.setAnimationLoop(() => {
        if (this.destroyed || !this.renderer || !this.scene || !this.camera) return;
        const delta = Math.min(clock.getDelta(), 0.05);
        if (!this.state.visible) return;

        const age = performance.now() - this.pressAt;
        const tapActive = !this.state.reducedMotion && this.pressSide !== null && age < 180;

        for (const hand of this.hands) {
          hand.update(delta);
          const pulse =
            tapActive && this.pressSide === hand.side
              ? Math.sin((Math.PI * age) / 180) * 0.008
              : 0;
          hand.applyPositionWithPulse(pulse);
        }

        const anyHandMoving = this.hands.some((hand) => hand.hasActiveMotion());
        if (this.needsStaticRender || tapActive || anyHandMoving) {
          this.renderer.render(this.scene, this.camera);
          this.needsStaticRender = false;
        }
      });
    } catch (error) {
      if (!this.destroyed) {
        console.warn('3D hand renderer unavailable, switching to SVG fallback.', error);
        this.destroy();
        this.onUnavailable();
      }
    }
  }

  private applyCurrentPoses(immediate = false): void {
    if (!this.hands.length) return;
    const targets = resolveDualHandPoses(this.state.activeKey);
    for (const hand of this.hands) {
      const target = targets[hand.side];
      hand.pose(
        target.poseName,
        target.highlight,
        immediate,
        this.state.reducedMotion,
        target.targetKey
      );
    }
    this.needsStaticRender = true;
  }

  setState(next: HandsRenderState, recalibrate = false): void {
    if (this.destroyed) return;

    const prevActive = this.state.activeKey;
    const prevVisible = this.state.visible;
    const pressTriggered =
      next.pressSeq !== this.lastPressSeq ||
      (next.pressedKey !== null && next.pressedKey !== this.state.pressedKey);

    this.state = next;

    if (next.skinTintHex !== this.lastSkinTint) {
      this.lastSkinTint = next.skinTintHex;
      this.hands.forEach((hand) => hand.setSkinTint(next.skinTintHex));
      this.needsStaticRender = true;
    }

    if (recalibrate && this.hands.length) {
      this.hands.forEach((hand) => hand.calibrate(next.keyCenters));
      this.applyCurrentPoses(true);
    } else if (next.activeKey !== prevActive || (next.visible && !prevVisible)) {
      this.applyCurrentPoses(false);
    }

    if (pressTriggered) {
      this.lastPressSeq = next.pressSeq;
      if (next.pressedKey) {
        const parsed = keyPose(next.pressedKey);
        this.pressSide = parsed.pose?.side ?? null;
        this.pressAt = this.pressSide ? performance.now() : -1000;
      }
      this.needsStaticRender = true;
    }
  }

  private disposeResourcesOnly(): void {
    this.hands.forEach((hand) => {
      disposeObjectGeometries(hand.root);
      hand.dispose();
    });
    this.hands = [];

    if (this.gltfScene) {
      disposeObjectGeometries(this.gltfScene);
      this.gltfScene = null;
    }

    this.textures.forEach((t) => t.dispose());
    this.textures.length = 0;

    if (this.zeroTexture) {
      this.zeroTexture.dispose();
      this.zeroTexture = null;
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    this.observer?.disconnect();
    this.observer = null;

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.setAnimationLoop(null);
      this.disposeResourcesOnly();
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    } else {
      this.disposeResourcesOnly();
    }

    this.scene = null;
    this.camera = null;
  }
}
