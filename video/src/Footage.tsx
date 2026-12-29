import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  Easing,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";

export type FootageProps = {
  /** Which path-traced view to film. See scripts/crawlspace_scene.py. */
  view: "wide" | "joist" | "water" | "post";
  /** Where the flashlight points, as [frame, x, y]; -1..1 across the picture. */
  beam: [number, number, number][];
  /** Frame the flashlight is switched on. Negative means it already is. */
  switchOn: number;
  /** Film the cleaned, lit crawl space instead. Only the wide view has one. */
  cleaned?: boolean;
};

// Matches the camera in scripts/crawlspace_scene.py
const HALF = Math.tan((76 / 2) * (Math.PI / 180));
const ASPECT = 1240 / 2204;
const GRID_X = 271;
const GRID_Y = 481;

type Assets = {
  flash: THREE.Texture;
  ambient: THREE.Texture;
  depth: Float32Array;
};

const useAssets = (view: string, cleaned: boolean) => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading footage"));
  const [assets, setAssets] = useState<Assets | null>(null);
  useEffect(() => {
    const load = async (name: string) => {
      const t = await new THREE.TextureLoader().loadAsync(
        staticFile(`shots/${name}.jpg`),
      );
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    Promise.all([
      load(`${view}-flash`),
      load(cleaned ? `${view}-after` : `${view}-ambient`),
      fetch(staticFile(`shots/${view}.depth`)).then((r) => r.arrayBuffer()),
    ])
      .then(([flash, ambient, d]) =>
        setAssets({ flash, ambient, depth: new Float32Array(d) }),
      )
      .catch(cancelRender);
  }, [view, cleaned, cancelRender]);
  useEffect(() => {
    if (assets) continueRender(handle);
  }, [assets, handle, continueRender]);
  return assets;
};

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

// The flashlight sits at the camera, so aiming it only moves the bright cone:
// the light layer is multiplied by the cone and added to the daylight layer.
const fragmentShader = /* glsl */ `
  uniform sampler2D flash, ambient;
  uniform vec3 aim, lamp;
  uniform float power, grain, day;
  varying vec2 vUv;
  varying vec3 vPos;
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  vec3 film(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }
  void main() {
    float a = degrees(acos(clamp(dot(normalize(vPos - lamp), aim), -1.0, 1.0)));
    float hot = exp(-pow(a / 9.0, 2.0));
    float cone = 1.0 - smoothstep(14.0, 27.0, a);
    float ring = 0.10 * exp(-pow((a - 17.0) / 3.0, 2.0));
    float beam = 0.9 * hot + 0.62 * cone + ring + 0.055;
    vec3 c = texture2D(flash, vUv).rgb * beam * power * 1.7;
    c += texture2D(ambient, vUv).rgb * day;
    // Light scattering off dust in the air
    c += vec3(0.95, 0.93, 0.85) * power * (0.012 * hot + 0.006);
    c = film(c * 1.05);
    c = pow(c, vec3(1.0 / 2.2));
    vec2 px = floor(gl_FragCoord.xy / 1.5);
    float n = hash(px + grain) + hash(px + grain + 71.7) - 1.0;
    c += n * mix(0.045, 0.018, dot(c, vec3(0.333)));
    gl_FragColor = vec4(c, 1.0);
  }`;

const useHand = (frame: number) => {
  // Layered slow sines: breathing, arm drift, and a small tremor
  const f = frame / 30;
  return {
    x:
      0.01 * Math.sin(f * 1.7) +
      0.004 * Math.sin(f * 4.1 + 1) +
      0.0012 * Math.sin(f * 11.3),
    y:
      0.008 * Math.sin(f * 2.2 + 2) +
      0.004 * Math.sin(f * 5.3) +
      0.0012 * Math.sin(f * 12.7 + 1),
    roll: 0.006 * Math.sin(f * 1.3 + 0.5) + 0.002 * Math.sin(f * 4.7),
  };
};

const Scene: React.FC<FootageProps & { assets: Assets }> = ({
  view,
  assets,
  beam,
  switchOn,
  cleaned,
}) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const hand = useHand(frame);

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, GRID_X - 1, GRID_Y - 1);
    const p = g.attributes.position;
    for (let j = 0; j < GRID_Y; j++) {
      for (let i = 0; i < GRID_X; i++) {
        const k = j * GRID_X + i;
        const z = Math.min(assets.depth[k], 8);
        p.setXYZ(
          k,
          ((2 * i) / (GRID_X - 1) - 1) * HALF * ASPECT * z,
          (1 - (2 * j) / (GRID_Y - 1)) * HALF * z,
          -z,
        );
      }
    }
    return g;
  }, [assets]);

  const uniforms = useMemo(
    () => ({
      flash: { value: assets.flash },
      ambient: { value: assets.ambient },
      aim: { value: new THREE.Vector3() },
      lamp: { value: new THREE.Vector3() },
      power: { value: 1 },
      grain: { value: 0 },
      day: { value: cleaned ? 2.1 : 0.55 },
    }),
    [assets, cleaned],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        side: THREE.DoubleSide,
      }),
    [uniforms],
  );

  // Dust drifting through the light, close to the lens
  const dust = useMemo(
    () =>
      new Array(130).fill(0).map((_, i) => ({
        x: random(`dx${i}`) * 1.4 - 0.7,
        y: random(`dy${i}`) * 2 - 1,
        z: -0.35 - random(`dz${i}`) * 1.3,
        s: 0.0006 + 0.0013 * random(`ds${i}`) ** 3,
        p: random(`dp${i}`) * 6.3,
      })),
    [],
  );

  const at = (axis: 1 | 2) =>
    beam.length === 1
      ? beam[0][axis]
      : interpolate(
          frame,
          beam.map((b) => b[0]),
          beam.map((b) => b[axis]),
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.inOut(Easing.sin),
          },
        );
  const aim = new THREE.Vector3(
    (at(1) + hand.x * 2.2) * HALF * ASPECT,
    (at(2) + hand.y * 2.2) * HALF,
    -1,
  ).normalize();
  const power = cleaned
    ? 0
    : switchOn < 0
      ? 1
      : interpolate(
          frame - switchOn,
          [-1, 0, 3, 4, 7, 8],
          [0, 1, 1, 0.08, 0.08, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        );
  // Same slow creep in every shot, however long it runs
  const push = frame * 0.00045;

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    // Slightly tighter than the render, which leaves room to move
    cam.fov = 66;
    cam.near = 0.02;
    cam.position.set(hand.x, hand.y, -push);
    cam.rotation.set(-hand.y * 0.35, hand.x * 0.5, hand.roll);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uniforms.aim.value.copy(aim);
    uniforms.lamp.value.set(hand.x + 0.05, hand.y - 0.05, -push);
    // Wet ground soaks up light, so that shot is exposed brighter
    uniforms.power.value = view === "water" ? power * 2.1 : power;
    uniforms.grain.value = (frame * 37.7) % 991;
  });

  return (
    <>
      <mesh geometry={geometry} material={material} frustumCulled={false} />
      {dust.map((d, i) => {
        const x = d.x * -d.z + 0.03 * Math.sin(frame / 50 + d.p);
        const y =
          d.y * -d.z * 0.8 +
          0.02 * Math.sin(frame / 38 + d.p * 2) -
          frame * 0.0002;
        const angle =
          new THREE.Vector3(x, y, d.z).angleTo(aim) * (180 / Math.PI);
        const lit =
          Math.exp(-((angle / 13) ** 2)) * power * Math.min(1, 0.6 / -d.z);
        return (
          <mesh key={i} position={[x, y, d.z]}>
            <circleGeometry args={[d.s, 10]} />
            <meshBasicMaterial
              color="#fff1d6"
              transparent
              opacity={lit * 0.5}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}
    </>
  );
};

export const Footage: React.FC<FootageProps> = (props) => {
  const { width, height } = useVideoConfig();
  const assets = useAssets(props.view, props.cleaned ?? false);
  if (!assets) return null;
  return (
    <ThreeCanvas width={width} height={height} flat gl={{ antialias: true }}>
      <Scene {...props} assets={assets} />
    </ThreeCanvas>
  );
};
