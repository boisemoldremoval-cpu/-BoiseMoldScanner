import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";

/** Units are metres. Floor is y=0, underside of the house is y=1.5. */
export type CrawlSpaceProps = {
  /** "before" is dark, damp and moldy. "after" is clean, lit and lined. */
  state: "before" | "after";
};

const ease = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
  easing: Easing.inOut(Easing.cubic),
} as const;

type Vec = [number, number, number];
// Shared by both states so the before/after wipe lines up exactly.
const TIMES = [0, 60, 112, 146, 192, 206, 252, 266, 312, 335, 465];
const path = (frame: number, points: Vec[]): Vec =>
  [0, 1, 2].map((axis) =>
    interpolate(
      frame,
      TIMES,
      points.map((p) => p[axis]),
      ease,
    ),
  ) as Vec;

const CAMERA: Vec[] = [
  [0, 0.62, 0.9],
  [0, 0.64, 0.5],
  [0, 0.66, 0.2],
  [0.1, 0.72, -0.35],
  [0.12, 0.74, -0.5],
  [-0.1, 0.8, -0.5],
  [-0.12, 0.78, -0.65],
  [0.2, 0.6, -0.9],
  [0.24, 0.58, -1.05],
  [0, 0.66, 0.3],
  [0, 0.66, -0.1],
];
const LOOK: Vec[] = [
  [0, 0.72, -3],
  [0.05, 0.75, -3],
  [0, 0.75, -3],
  [0.5, 0.95, -2.4],
  [0.52, 0.95, -2.4],
  [-0.25, 0.05, -2.6],
  [-0.25, 0.05, -2.6],
  [0.75, 0.25, -3.2],
  [0.75, 0.25, -3.2],
  [0, 0.72, -3],
  [0, 0.72, -3],
];
const BEAM: Vec[] = [
  [-0.7, 1.3, -2.3],
  [0.7, 1.3, -2.5],
  [0, 1.15, -3.1],
  [0.72, 1.35, -2.1],
  [0.72, 1.35, -2.35],
  [-0.3, 0, -2.45],
  [-0.25, 0, -2.6],
  [0.9, 0.42, -3.2],
  [0.9, 0.5, -3.2],
  [0, 1.1, -3],
  [0, 1.1, -3],
];

const FILES = {
  wood: "oak_wood_planks_diff",
  woodN: "oak_wood_planks_nor_gl",
  block: "concrete_block_wall_diff",
  blockN: "concrete_block_wall_nor_gl",
  dirt: "dirt_floor_diff",
  dirtN: "dirt_floor_nor_gl",
} as const;
type Textures = Record<keyof typeof FILES, THREE.Texture>;

/** Holds the render until every texture is ready, so no frame comes out blank. */
const useTextures = () => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading textures"));
  const [textures, setTextures] = useState<Textures | null>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    Promise.all(
      Object.entries(FILES).map(async ([key, file]) => {
        const t = await loader.loadAsync(staticFile(`textures/${file}.jpg`));
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
        if (file.endsWith("_diff")) t.colorSpace = THREE.SRGBColorSpace;
        if (key.startsWith("block")) t.repeat.set(3, 1);
        if (key.startsWith("dirt")) t.repeat.set(3, 5);
        return [key, t] as const;
      }),
    )
      .then((entries) => setTextures(Object.fromEntries(entries) as Textures))
      .catch(cancelRender);
  }, [cancelRender]);

  useEffect(() => {
    if (textures) continueRender(handle);
  }, [textures, handle, continueRender]);

  return textures;
};

/** A board running along local X, with grain following its length on all faces. */
const board = (length: number, height: number, depth: number, seed: string) => {
  const g = new THREE.BoxGeometry(length, height, depth);
  const uv = g.attributes.uv;
  const pos = g.attributes.position;
  const normal = g.attributes.normal;
  const ou = random(`${seed}u`);
  const ov = random(`${seed}v`);
  for (let i = 0; i < uv.count; i++) {
    const across = Math.abs(normal.getY(i)) > 0.5 ? pos.getZ(i) : pos.getY(i);
    uv.setXY(i, pos.getX(i) / 1.3 + ou, across / 1.3 + ov);
  }
  return g;
};

const canvasTexture = (
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Colonies: a soft stain, then thousands of specks clustered around centres. */
const moldTexture = (seed: string, w: number, h: number) =>
  canvasTexture(w, h, (ctx) => {
    const r = (k: string) => random(seed + k);
    const unit = Math.min(w, h);
    for (let c = 0; c < 16; c++) {
      const cx = w * (0.12 + 0.76 * r(`cx${c}`));
      const cy = h * (0.15 + 0.7 * r(`cy${c}`));
      const size = unit * (0.12 + 0.24 * r(`s${c}`));
      const stain = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 1.25);
      stain.addColorStop(0, "rgba(22,24,17,0.62)");
      stain.addColorStop(1, "rgba(30,30,20,0)");
      ctx.fillStyle = stain;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const a = r(`a${c}-${i}`) * Math.PI * 2;
        const d = Math.pow(r(`d${c}-${i}`), 0.75) * size * 1.5;
        const dot =
          (1 - d / (size * 1.8)) * unit * 0.017 * (0.3 + r(`r${c}-${i}`));
        const pale = r(`p${c}-${i}`) > 0.86;
        ctx.fillStyle = pale ? "rgba(140,150,125,0.55)" : "rgba(13,15,11,0.8)";
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(a) * d * 1.4,
          cy + Math.sin(a) * d,
          Math.max(0.6, dot),
          0,
          7,
        );
        ctx.fill();
      }
    }
    // Fade the borders so a patch never ends in a straight line.
    ctx.globalCompositeOperation = "destination-in";
    ctx.filter = `blur(${unit * 0.07}px)`;
    ctx.fillStyle = "#000";
    ctx.fillRect(
      w > h ? unit * 0.15 : -unit,
      h > w ? unit * 0.15 : -unit,
      w > h ? w - unit * 0.3 : w + unit * 2,
      h > w ? h - unit * 0.3 : h + unit * 2,
    );
  });

const puddleTexture = () =>
  canvasTexture(512, 512, (ctx) => {
    ctx.filter = "blur(16px)";
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const d = 95 + 45 * random(`pd${i}`);
      ctx.beginPath();
      ctx.arc(
        256 + Math.cos(a) * d,
        256 + Math.sin(a) * d * 0.8,
        45 + 45 * random(`pr${i}`),
        0,
        7,
      );
      ctx.fill();
    }
    ctx.fillRect(170, 180, 172, 152);
  });

const Decal: React.FC<{
  seed: string;
  size: [number, number];
  position: Vec;
  rotation?: Vec;
}> = ({ seed, size, position, rotation }) => {
  const [width, height] = size;
  const map = useMemo(() => {
    const scale = 1024 / Math.max(width, height);
    return moldTexture(
      seed,
      Math.round(width * scale),
      Math.round(height * scale),
    );
  }, [seed, width, height]);
  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial
        map={map}
        transparent
        roughness={1}
        depthWrite={false}
      />
    </mesh>
  );
};

const JOISTS = [
  -2.25, -1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75, 2.25,
];

const Room: React.FC<CrawlSpaceProps & { textures: Textures }> = ({
  state,
  textures,
}) => {
  const before = state === "before";
  const { wood, woodN, block, blockN, dirt, dirtN } = textures;
  const puddle = useMemo(puddleTexture, []);

  const materials = useMemo(() => {
    return {
      wood: new THREE.MeshStandardMaterial({
        map: wood,
        normalMap: woodN,
        color: before ? "#8f938c" : "#dfe3dc",
        roughness: 0.85,
      }),
      block: new THREE.MeshStandardMaterial({
        map: block,
        normalMap: blockN,
        color: before ? "#e4e4e4" : new THREE.Color(2.2, 2.2, 2.15),
        roughness: 0.95,
      }),
      floor: before
        ? new THREE.MeshStandardMaterial({
            map: dirt,
            normalMap: dirtN,
            normalScale: new THREE.Vector2(1.8, 1.8),
            color: "#7d6655",
            roughness: 0.95,
          })
        : new THREE.MeshStandardMaterial({
            normalMap: dirtN,
            normalScale: new THREE.Vector2(0.25, 0.25),
            color: "#e8ebe8",
            roughness: 0.42,
          }),
    };
  }, [before, wood, woodN, block, blockN, dirt, dirtN]);

  const geo = useMemo(
    () => ({
      joists: JOISTS.map((x) => board(8, 0.27, 0.075, `joist${x}`)),
      girder: board(5, 0.24, 0.17, "girder"),
      post: board(1, 0.17, 0.17, "post"),
      subfloor: board(8, 0.02, 5, "sub"),
    }),
    [],
  );

  return (
    <>
      <mesh
        geometry={geo.subfloor}
        material={materials.wood}
        position={[0, 1.51, -3]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      />
      {JOISTS.map((x, i) => (
        <mesh
          key={x}
          geometry={geo.joists[i]}
          material={materials.wood}
          position={[x, 1.365, -3]}
          rotation={[0, Math.PI / 2, 0]}
          castShadow
          receiveShadow
        />
      ))}
      <mesh
        geometry={geo.girder}
        material={materials.wood}
        position={[0, 1.11, -3.3]}
        castShadow
        receiveShadow
      />
      {[-0.9, 0.9].map((x) => (
        <group key={x}>
          <mesh
            geometry={geo.post}
            material={materials.wood}
            position={[x, 0.5, -3.3]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            receiveShadow
          />
          <mesh
            material={materials.block}
            position={[x, 0.04, -3.3]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.4, 0.1, 0.4]} />
          </mesh>
        </group>
      ))}
      <mesh
        material={materials.floor}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -3]}
        receiveShadow
      >
        <planeGeometry args={[5, 8]} />
      </mesh>
      <mesh material={materials.block} position={[0, 0.75, -6.5]} receiveShadow>
        <planeGeometry args={[5, 1.5]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          material={materials.block}
          position={[s * 2.45, 0.75, -3]}
          rotation={[0, -s * (Math.PI / 2), 0]}
          receiveShadow
        >
          <planeGeometry args={[8, 1.5]} />
        </mesh>
      ))}
      {/* Foundation vent with daylight behind it */}
      <mesh position={[0, 0.8, -6.49]}>
        <planeGeometry args={[0.5, 0.24]} />
        <meshBasicMaterial color={before ? "#6d8794" : "#dcecf2"} />
      </mesh>
      {[-0.09, -0.045, 0, 0.045, 0.09].map((y) => (
        <mesh key={y} position={[0, 0.8 + y, -6.47]}>
          <boxGeometry args={[0.52, 0.016, 0.02]} />
          <meshStandardMaterial color="#22282b" />
        </mesh>
      ))}

      {before ? (
        <>
          {/* Joist faces that point toward the camera */}
          <Decal
            seed="a"
            size={[1.7, 0.27]}
            position={[0.71, 1.365, -2.2]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          <Decal
            seed="b"
            size={[1.5, 0.27]}
            position={[-0.71, 1.365, -2.3]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Decal
            seed="c"
            size={[1.3, 0.27]}
            position={[0.21, 1.365, -2.5]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          <Decal
            seed="d"
            size={[1.4, 0.27]}
            position={[1.21, 1.365, -2.6]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          <Decal
            seed="e"
            size={[0.4, 1.3]}
            position={[0.5, 1.498, -2.4]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Decal
            seed="f"
            size={[0.42, 1.2]}
            position={[-0.5, 1.498, -2.5]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Decal seed="g" size={[1.3, 0.24]} position={[0.35, 1.11, -3.213]} />
          <Decal seed="h" size={[0.17, 0.6]} position={[0.9, 0.42, -3.213]} />
          <Decal seed="i" size={[0.17, 0.4]} position={[-0.9, 0.32, -3.213]} />
          <mesh
            rotation={[-Math.PI / 2, 0, 0.4]}
            position={[-0.3, 0.006, -2.55]}
            receiveShadow
          >
            <planeGeometry args={[1.5, 1.7]} />
            <meshPhysicalMaterial
              alphaMap={puddle}
              transparent
              color="#1d1713"
              roughness={0.16}
              clearcoat={1}
              clearcoatRoughness={0.08}
              opacity={0.88}
              depthWrite={false}
            />
          </mesh>
        </>
      ) : (
        // Taped seams in the ground liner
        [-1.7, -3.9].map((z) => (
          <mesh
            key={z}
            position={[0, 0.004, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[5, 0.07]} />
            <meshStandardMaterial color="#bfc6c6" roughness={0.3} />
          </mesh>
        ))
      )}
    </>
  );
};

const Rig: React.FC<CrawlSpaceProps> = ({ state }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const target = useMemo(() => new THREE.Object3D(), []);
  const before = state === "before";

  const [cx, cy, cz] = path(frame, CAMERA);
  const [lx, ly, lz] = path(frame, LOOK);
  const [bx, by, bz] = path(frame, BEAM);
  // Slight hand movement
  const sx = Math.sin(frame / 17) * 0.012 + Math.sin(frame / 7.3) * 0.004;
  const sy = Math.cos(frame / 21) * 0.01;

  useLayoutEffect(() => {
    camera.position.set(cx + sx, cy + sy, cz);
    camera.lookAt(lx, ly, lz);
    camera.updateMatrixWorld();
    target.position.set(bx + sx * 4, by + sy * 4, bz);
    target.updateMatrixWorld();
  });

  // Switch on, stutter, then hold.
  const on = interpolate(
    frame,
    [0, 7, 8, 11, 12, 15, 16],
    [0, 0, 1, 1, 0.1, 0.1, 1],
    {
      extrapolateRight: "clamp",
    },
  );
  // The whole room is easier to see during the comparison.
  const fill = interpolate(frame, [312, 340], [0, 1], ease);

  return (
    <>
      <primitive object={target} />
      <spotLight
        position={[cx + 0.16 + sx, cy - 0.12, cz + 0.05]}
        target={target}
        color="#fff0d2"
        intensity={before ? 80 * on : 12}
        angle={0.36 + fill * 0.2}
        penumbra={0.75}
        decay={1.7}
        distance={14}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.01}
      />
      <hemisphereLight
        args={
          before
            ? ["#8fa6b3", "#4a3a2c", 0.38 + fill * 0.5]
            : ["#ffffff", "#f1e9dd", 2.1]
        }
      />
      <pointLight
        position={[0, 0.9, -5.9]}
        color="#9fc0d0"
        intensity={before ? 0.7 : 3}
        decay={2}
      />
      {before ? null : (
        <>
          <pointLight
            position={[-0.5, 1.0, -1.2]}
            color="#fff3df"
            intensity={3.2}
            decay={1.6}
          />
          <pointLight
            position={[0.6, 1.0, -4.4]}
            color="#fff3df"
            intensity={4}
            decay={1.6}
          />
        </>
      )}
    </>
  );
};

export const CrawlSpace: React.FC<CrawlSpaceProps> = ({ state }) => {
  const { width, height } = useVideoConfig();
  const textures = useTextures();
  if (!textures) return null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#070605" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{ fov: 72, near: 0.05, far: 30 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <Room state={state} textures={textures} />
        <Rig state={state} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
