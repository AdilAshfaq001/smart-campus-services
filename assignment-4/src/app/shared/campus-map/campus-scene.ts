import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BUILDINGS, Building } from './campus';

const NIGHT = 0x131925; // on screen this becomes the page colour, so the scene melts into it

// Small random generator with a fixed seed: the campus looks the same every time
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Draws the campus with three.js. The Angular component only calls the public methods.
export class CampusScene {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 1, 400);
  private towers = new Map<string, THREE.Group>();
  private beams = new THREE.Group();
  private buses: THREE.Group[] = [];
  private frame = 0;
  private start = performance.now();
  private close = false; // true when the camera is at one building
  private visible = true;
  private observer = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting));
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // where the camera looks, and from how far / how high
  private goal = { x: 0, y: 3, z: -3, distance: 92, height: 34 };
  private now = { x: 0, y: 0, z: -3, distance: 130, height: 70 };
  private pointer = { x: 0, y: 0 };

  constructor(
    private canvas: HTMLCanvasElement,
    private shift: number, // moves the campus to the right (0.2 = 20% of the width)
    private drop: number, // moves it down (0.2 = 20% of the height)
    private zoom: number, // 1 = normal, smaller = further away
    private onFrame: () => void
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.shadowMap.enabled = true;

    this.scene.background = new THREE.Color(NIGHT);
    this.scene.fog = new THREE.Fog(NIGHT, 90 / zoom, 200 / zoom);

    this.addLights();
    this.addGround();
    BUILDINGS.forEach((b) => this.addBuilding(b));
    this.addTrees();
    this.addCity();
    this.addBuses();
    this.scene.add(this.beams);

    // bloom makes windows, lamps and beams glow
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.7, 0.8));
    this.composer.addPass(new OutputPass());

    this.resize();
    this.animate();
    this.observer.observe(canvas); // no drawing while the campus is scrolled out of view
  }

  // ---------- called by the component ----------

  // One light beam per building that has requests
  setBeams(items: { building: Building; color: string }[]): void {
    this.beams.clear();
    for (const { building: b, color } of items) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.7, 16, 24, 1, true),
        glow(color, beamTexture, 0.9)
      );
      beam.position.set(b.x, b.h + 8, b.z);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), glow(color, null, 0.9));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(b.x, 0.25, b.z);
      ring.userData['size'] = Math.max(b.w, b.d) * 0.78;
      this.beams.add(beam, ring);
    }
  }

  // Flies to a building, or back to the whole campus
  focus(b: Building | null): void {
    const campus = { x: 0, y: 3, z: -3, distance: 92 / this.zoom, height: 34 / this.zoom };
    // a zoomed-out map stays as it is, so that the other buildings can still be clicked
    this.close = !!b && this.zoom === 1;
    this.buses.forEach((bus) => (bus.visible = !this.close)); // they would drive behind the page title
    this.goal = b && this.close ? { x: b.x, y: b.h * 0.6, z: b.z, distance: 52, height: 22 } : campus;
    this.resize();
  }

  point(x: number, y: number): void {
    this.pointer = { x, y };
  }

  // Screen position of the label above a building (in CSS pixels)
  labelPosition(b: Building): { x: number; y: number } {
    const p = new THREE.Vector3(b.x, b.h + 5 + (b.lift ?? 0), b.z).project(this.camera);
    return { x: ((p.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - p.y) / 2) * this.canvas.clientHeight };
  }

  resize(): void {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    // a narrow canvas needs a wider lens to fit the campus
    this.camera.fov = w / h < 1 ? 50 : w / h < 1.5 ? 40 : 32;
    // wide screen: campus beside the text. Narrow screen: campus below the text (or above it, at one building)
    const wide = w > 900;
    const drop = wide || this.zoom !== 1 ? this.drop : this.close ? -0.1 : 0.15;
    this.camera.setViewOffset(w, h, wide ? -this.shift * w : 0, -drop * h, w, h);
    this.camera.updateProjectionMatrix();
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      [mesh.material].flat().forEach((m) => m?.dispose());
    });
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // ---------- animation ----------

  private animate = (): void => {
    this.frame = requestAnimationFrame(this.animate);
    if (!this.visible) return;
    const t = this.still ? 10 : (performance.now() - this.start) / 1000;

    // the buildings rise out of the ground one after the other
    let i = 0;
    for (const tower of this.towers.values()) {
      const p = Math.min(1, Math.max(0, (t - 0.1 - i++ * 0.09) / 0.9));
      tower.scale.y = Math.max(0.001, 1 - Math.pow(1 - p, 4));
    }

    // the buildings stand still now, so the shadows do not have to be drawn again
    if (t > 3) this.renderer.shadowMap.autoUpdate = false;

    // the camera moves smoothly towards its goal and sways a little
    const speed = this.still ? 1 : 0.045;
    for (const key of ['x', 'y', 'z', 'distance', 'height'] as const) {
      this.now[key] += (this.goal[key] - this.now[key]) * speed;
    }
    const angle = 0.5 + (this.still ? 0 : Math.sin(t * 0.1) * 0.22 + this.pointer.x * 0.12);
    this.camera.position.set(
      this.now.x + Math.sin(angle) * this.now.distance,
      this.now.height - this.pointer.y * 3,
      this.now.z + Math.cos(angle) * this.now.distance
    );
    this.camera.lookAt(this.now.x, this.now.y, this.now.z);

    // rings spread out around the buildings with requests
    for (const child of this.beams.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]) {
      const size = child.userData['size'];
      if (!size) continue;
      const p = (t * 0.45) % 1;
      child.scale.setScalar(size * (0.75 + p * 0.5));
      child.material.opacity = 1 - p;
    }

    // the buses drive around the ring road
    this.buses.forEach((bus, n) => placeOnRoad(bus, (t * 0.018 + n * 0.5) % 1));

    this.composer.render();
    this.onFrame();
  };

  // ---------- building the scene ----------

  private addLights(): void {
    this.scene.add(new THREE.HemisphereLight(0xa3bbe6, 0x0b1018, 1));
    const moon = new THREE.DirectionalLight(0xd3e0f7, 2);
    moon.position.set(-40, 60, 25);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.bias = -0.0005;
    moon.shadow.normalBias = 0.05;
    Object.assign(moon.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 160 });
    this.scene.add(moon);
  }

  private addGround(): void {
    const flat = (w: number, d: number, x: number, z: number, y: number, color: number) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      return mesh;
    };
    flat(600, 600, 0, 0, -0.1, 0x0c121c); // land
    flat(78, 70, 0, -3, 0, 0x2a3442); // ring road
    flat(71, 63, 0, -3, 0.05, 0x14281f); // lawn

    // a path from the main square to every building
    for (const b of BUILDINGS) {
      const length = Math.hypot(b.x - 1, b.z + 3);
      const path = flat(2.2, length, (b.x + 1) / 2, (b.z - 3) / 2, 0.08, 0x46566b);
      path.rotation.z = Math.atan2(b.x - 1, b.z + 3);
    }
    const square = new THREE.Mesh(new THREE.CircleGeometry(10, 64), new THREE.MeshStandardMaterial({ color: 0x46566b }));
    square.rotation.x = -Math.PI / 2;
    square.position.set(1, 0.1, -3);
    square.receiveShadow = true;
    this.scene.add(square);

    // street lamps along the ring road
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), 44);
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 3), new THREE.MeshStandardMaterial({ color: 0x3a4658 }), 44);
    const lamp = new THREE.Object3D();
    for (let i = 0; i < 44; i++) {
      placeOnRoad(lamp, i / 44, 35);
      lamp.position.y = 3;
      lamp.updateMatrix();
      lamps.setMatrixAt(i, lamp.matrix);
      lamp.position.y = 1.5;
      lamp.updateMatrix();
      poles.setMatrixAt(i, lamp.matrix);
    }
    this.scene.add(lamps, poles);
  }

  private addBuilding(b: Building): void {
    const group = new THREE.Group();
    group.position.set(b.x, 0, b.z);
    const wall = new THREE.MeshStandardMaterial({ color: 0x66707f, roughness: 0.8 });
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    };
    // a box with lit windows on its four sides and a plain roof
    const block = (w: number, h: number, d: number, x = 0, y = 0, z = 0, lit = 0.45) => {
      const front = windows(w, h, lit);
      const side = windows(d, h, lit);
      add(new THREE.BoxGeometry(w, h, d), [side, side, wall, wall, front, front], x, y + h / 2, z);
      add(new THREE.BoxGeometry(w + 0.5, 0.35, d + 0.5), wall, x, y + h + 0.17, z); // roof edge
    };

    switch (b.name) {
      case 'Library': // dome on top
        block(b.w, b.h, b.d, 0, 0, 0, 0.75);
        add(new THREE.CylinderGeometry(4, 4, 1.4, 40), windows(25, 1.4, 1), 0, b.h + 0.9, 0);
        add(new THREE.SphereGeometry(3.9, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), wall, 0, b.h + 1.6, 0);
        break;
      case 'Lecture Halls': // two round halls
        add(new THREE.CylinderGeometry(6, 6, b.h, 48), windows(36, b.h, 0.6), 0, b.h / 2, 0);
        add(new THREE.CylinderGeometry(6.3, 6.3, 0.4, 48), wall, 0, b.h + 0.2, 0);
        add(new THREE.CylinderGeometry(3.4, 3.4, 2, 48), wall, 0, b.h + 1.2, 0);
        break;
      case 'Admin Office': // clock tower
        block(b.w, 6, b.d);
        block(4.6, b.h - 2, 4.6, 0, 6, 0, 0.3);
        add(new THREE.ConeGeometry(3.6, 4, 4).rotateY(Math.PI / 4), wall, 0, b.h + 6.2, 0);
        for (const turn of [0, Math.PI / 2]) {
          const clock = new THREE.BoxGeometry(2.6, 2.6, 4.7).rotateY(turn);
          add(clock, new THREE.MeshBasicMaterial({ map: clockFace() }), 0, b.h + 1.8, 0);
        }
        break;
      case 'Cafeteria': // low glass building with a terrace roof
      case 'Transport Office':
        block(b.w, b.h, b.d, 0, 0, 0, 0.95);
        add(new THREE.BoxGeometry(b.w + 2, 0.3, 4), wall, 0, b.h - 0.6, b.d / 2 + 1.6);
        break;
      default: // teaching blocks and labs: a main part and a lower wing
        block(b.w, b.h, b.d);
        block(5, b.h * 0.6, 6, b.w / 2 - 2.5, 0, b.d / 2 + 2.6);
        add(new THREE.BoxGeometry(2.4, 1.2, 2), wall, -2, b.h + 0.9, 0);
        add(new THREE.BoxGeometry(1.4, 0.9, 1.4), wall, 2, b.h + 0.8, 1);
    }
    this.towers.set(b.name, group);
    this.scene.add(group);
  }

  private addTrees(): void {
    const spots: THREE.Vector3[] = [];
    while (spots.length < 190) {
      const p = new THREE.Vector3(random() * 68 - 34, 0, random() * 60 - 33);
      const free = BUILDINGS.every((b) => Math.abs(p.x - b.x) > b.w / 2 + 2.5 || Math.abs(p.z - b.z) > b.d / 2 + 5);
      if (free && Math.hypot(p.x - 1, p.z + 3) > 11 && !nearPath(p)) spots.push(p);
    }
    const leaves = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: 0x2f6b4c, roughness: 1, flatShading: true }),
      spots.length
    );
    const tree = new THREE.Object3D();
    spots.forEach((p, i) => {
      const size = 0.7 + random() * 0.8;
      tree.position.set(p.x, size * 1.5, p.z);
      tree.scale.set(size, size * 1.5, size);
      tree.updateMatrix();
      leaves.setMatrixAt(i, tree.matrix);
    });
    leaves.castShadow = true;
    this.scene.add(leaves);
  }

  // lights of the town behind the campus, and the stars
  private addCity(): void {
    const dots = (count: number, color: number, size: number, place: (a: number) => [number, number, number]) => {
      const points = Array.from({ length: count }, () => place(random() * Math.PI * 2)).flat();
      const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      this.scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.9, fog: false })));
    };
    dots(900, 0xffc98a, 0.5, (a) => {
      const r = 60 + random() * 150;
      return [Math.cos(a) * r, random() * 3, Math.sin(a) * r];
    });
    dots(500, 0xcfe0ff, 0.6, (a) => [Math.cos(a) * 230, 25 + random() * 120, Math.sin(a) * 230]);
  }

  private addBuses(): void {
    for (let i = 0; i < 2; i++) {
      const bus = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 5), new THREE.MeshStandardMaterial({ color: 0xf0b429, emissive: 0x6b4a08 }));
      body.position.y = 1.2;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 4.4), new THREE.MeshBasicMaterial({ color: 0xfff1cf }));
      glass.position.y = 1.5;
      bus.add(body, glass);
      this.buses.push(bus);
      this.scene.add(bus);
    }
  }
}

// ---------- helpers ----------

// Puts an object on the ring road. p goes from 0 to 1 around the campus.
function placeOnRoad(object: THREE.Object3D, p: number, half = 37.2): void {
  const halfZ = half - 4;
  const side = Math.floor(p * 4);
  const s = (p * 4 - side) * 2 - 1; // -1 ... 1 along this side
  const spots = [
    [half, s * halfZ, 0], [-s * half, halfZ, -Math.PI / 2], [-half, -s * halfZ, Math.PI], [s * half, -halfZ, Math.PI / 2],
  ];
  const [x, z, turn] = spots[side % 4];
  object.position.set(x, object.position.y, z - 3);
  object.rotation.y = turn;
}

// true when a point lies on a path between the main square and a building
function nearPath(p: THREE.Vector3): boolean {
  const square = new THREE.Vector3(1, 0, -3);
  return BUILDINGS.some((b) => {
    const line = new THREE.Line3(square, new THREE.Vector3(b.x, 0, b.z));
    return line.closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p) < 2.6;
  });
}

// Wall material with a grid of windows; "lit" is the share of windows with the light on
function windows(width: number, height: number, lit: number): THREE.MeshStandardMaterial {
  const cols = Math.max(1, Math.round(width / 1.1));
  const rows = Math.max(1, Math.round(height / 1.4));
  const canvas = document.createElement('canvas');
  canvas.width = cols * 16;
  canvas.height = rows * 20;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#05070b';
  c.fillRect(0, 0, canvas.width, canvas.height);
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      c.fillStyle = random() < lit ? ['#ffcf8a', '#ffb65c', '#ffe6bd', '#e9a24d'][Math.floor(random() * 4)] : '#141d2b';
      c.fillRect(x * 16 + 3, y * 20 + 4, 10, 12);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ color: 0x4b5b73, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.15 });
}

// A clock that shows the real time
function clockFace(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#1a2130';
  c.fillRect(0, 0, 128, 128);
  c.translate(64, 64);
  c.fillStyle = '#e8c896';
  c.beginPath();
  c.arc(0, 0, 58, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#10151f';
  const line = (turn: number, from: number, to: number, width: number) => {
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(Math.sin(turn) * from, -Math.cos(turn) * from);
    c.lineTo(Math.sin(turn) * to, -Math.cos(turn) * to);
    c.stroke();
  };
  for (let i = 0; i < 12; i++) line((i / 6) * Math.PI, 46, 55, 5);
  const now = new Date();
  line(((now.getHours() + now.getMinutes() / 60) / 6) * Math.PI, 0, 28, 9);
  line((now.getMinutes() / 30) * Math.PI, 0, 44, 6);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Texture for the beams: bright at the bottom, fading out at the top
const beamTexture = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const fade = c.createLinearGradient(0, 0, 0, 128);
  fade.addColorStop(0, 'rgba(255,255,255,0)');
  fade.addColorStop(1, 'rgba(255,255,255,1)');
  c.fillStyle = fade;
  c.fillRect(0, 0, 1, 128);
  return new THREE.CanvasTexture(canvas);
})();

// See-through material that adds light to what is behind it
function glow(color: string, map: THREE.Texture | null, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color, map, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
}
