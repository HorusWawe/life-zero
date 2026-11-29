import * as THREE from 'three';
import './style.css';

const mount = document.querySelector<HTMLDivElement>('#world');
if (!mount) throw new Error('World mount element was not found');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c5d5');
scene.fog = new THREE.Fog('#a9c5d5', 24, 100);

const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 200);
camera.position.set(0, 2.2, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f3ff, 0x65705c, 2.1));
const sun = new THREE.DirectionalLight(0xffe6c2, 2.5);
sun.position.set(-12, 20, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180),
  new THREE.MeshStandardMaterial({ color: '#687c62', roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function box(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    new THREE.MeshStandardMaterial({ color, roughness: 0.88 })
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// Grey apartment blocks form a small, deliberately lightweight first neighbourhood.
for (let i = 0; i < 5; i++) {
  const x = (i - 2) * 11;
  const height = 8 + (i % 3) * 2;
  box(x, height / 2, -22, 8, height, 7, ['#b8b2a7', '#c4c0b7', '#a8b2b4'][i % 3]);
  for (let floor = 0; floor < Math.floor(height / 2.5); floor++) {
    for (let col = 0; col < 3; col++) {
      box(x - 2.4 + col * 2.4, 1.8 + floor * 2.5, -18.42, 0.8, 1.15, 0.08, '#7896a3');
    }
  }
}
box(0, 0.08, 0, 7, 0.16, 65, '#777b79');
box(-9, 0.09, -8, 7, 0.18, 30, '#777b79');

for (let i = 0; i < 18; i++) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.8, 7), new THREE.MeshStandardMaterial({ color: '#66503d' }));
  trunk.position.set((i % 6) * 7 - 18, 0.9, Math.floor(i / 6) * 9 - 5);
  trunk.castShadow = true;
  scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshStandardMaterial({ color: '#547957', flatShading: true }));
  crown.position.set(trunk.position.x, 2.5, trunk.position.z);
  crown.castShadow = true;
  scene.add(crown);
}

const player = new THREE.Group();
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.8, 4, 8), new THREE.MeshStandardMaterial({ color: '#334d70' }));
body.position.y = 0.95;
body.castShadow = true;
player.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: '#d8ad8d' }));
head.position.y = 1.75;
head.castShadow = true;
player.add(head);
player.position.set(0, 0, 5);
scene.add(player);

const keys = new Set<string>();
window.addEventListener('keydown', (event) => keys.add(event.key.toLowerCase()));
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

let yaw = 0;
let pitch = -0.12;
let dragging = false;
let lastX = 0;
let lastY = 0;
renderer.domElement.addEventListener('pointerdown', (event) => {
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointerup', () => { dragging = false; });
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  yaw -= (event.clientX - lastX) * 0.004;
  pitch = THREE.MathUtils.clamp(pitch - (event.clientY - lastY) * 0.003, -0.75, 0.35);
  lastX = event.clientX;
  lastY = event.clientY;
});

function resize() {
  const width = mount.clientWidth;
  const height = mount.clientHeight;
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const direction = new THREE.Vector3(
    Number(keys.has('d')) - Number(keys.has('a')),
    0,
    Number(keys.has('s')) - Number(keys.has('w'))
  );
  if (direction.lengthSq() > 0) {
    direction.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    player.position.addScaledVector(direction, delta * 4.2);
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }
  const offset = new THREE.Vector3(Math.sin(yaw) * 7, 3.2 + pitch * 2, Math.cos(yaw) * 7);
  camera.position.lerp(player.position.clone().add(offset), 1 - Math.pow(0.001, delta));
  camera.lookAt(player.position.x, player.position.y + 1.1, player.position.z);
  renderer.render(scene, camera);
}
animate();

const start = Date.now();
const clockLabel = document.querySelector<HTMLElement>('#clock');
window.setInterval(() => {
  if (clockLabel) {
    const elapsed = Math.floor((Date.now() - start) / 1000);
    clockLabel.textContent = `${String(8 + Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  }
}, 1000);
