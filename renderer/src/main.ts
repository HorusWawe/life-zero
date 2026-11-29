import * as THREE from 'three';
import './style.css';
import { advanceTime, formatTime, loadState, saveState, type PlayerState } from './game/state';

const mountElement = document.querySelector<HTMLDivElement>('#world');
if (!mountElement) throw new Error('World mount element was not found');
const mount = mountElement;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c5d5');
scene.fog = new THREE.Fog('#a9c5d5', 24, 100);
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe4f3ff, 0x65705c, 2.1));
const sun = new THREE.DirectionalLight(0xffe6c2, 2.5);
sun.position.set(-12, 20, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
function box(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: '#687c62', roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
for (let i = 0; i < 5; i++) {
  const x = (i - 2) * 11, height = 8 + (i % 3) * 2;
  box(x, height / 2, -22, 8, height, 7, ['#b8b2a7', '#c4c0b7', '#a8b2b4'][i % 3]);
  for (let floor = 0; floor < Math.floor(height / 2.5); floor++)
    for (let col = 0; col < 3; col++) box(x - 2.4 + col * 2.4, 1.8 + floor * 2.5, -18.42, 0.8, 1.15, 0.08, '#7896a3');
}
box(0, 0.08, 0, 7, 0.16, 65, '#777b79'); box(-9, 0.09, -8, 7, 0.18, 30, '#777b79');
for (let i = 0; i < 18; i++) {
  const x = (i % 6) * 7 - 18, z = Math.floor(i / 6) * 9 - 5;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.8, 7), new THREE.MeshStandardMaterial({ color: '#66503d' }));
  trunk.position.set(x, 0.9, z); trunk.castShadow = true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshStandardMaterial({ color: '#547957', flatShading: true }));
  crown.position.set(x, 2.5, z); crown.castShadow = true; scene.add(crown);
}
// Courtyard job board: first usable point of interest.
box(3.2, 1.15, 1.5, 1.25, 2.3, 0.18, '#76583e');
box(3.2, 1.25, 1.39, 1.02, 1.15, 0.04, '#e8dfc8');
box(3.2, 1.93, 1.35, 1.08, 0.12, 0.05, '#3c594c');
const cleanupPoints = [
  new THREE.Vector3(-4, 0, 3),
  new THREE.Vector3(7, 0, -2),
  new THREE.Vector3(-7, 0, -4)
];
const cleanupMarkers = cleanupPoints.map((point) => {
  const marker = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24), new THREE.MeshBasicMaterial({ color: '#78d6a0' }));
  marker.rotation.x = Math.PI / 2;
  marker.position.set(point.x, 0.12, point.z);
  scene.add(marker);
  return marker;
});
const jobMarker = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 8, 32), new THREE.MeshBasicMaterial({ color: '#f3c96b' }));
jobMarker.rotation.x = Math.PI / 2; jobMarker.position.set(3.2, 0.08, 1.5); scene.add(jobMarker);
const player = new THREE.Group();
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.8, 4, 8), new THREE.MeshStandardMaterial({ color: '#334d70' }));
body.position.y = 0.95; body.castShadow = true; player.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: '#d8ad8d' }));
head.position.y = 1.75; head.castShadow = true; player.add(head);
player.position.set(0, 0, 5); scene.add(player);
const state: PlayerState = loadState();
const keys = new Set<string>();
let yaw = 0, pitch = -0.12, dragging = false, lastX = 0, lastY = 0;
const moneyLabel = document.querySelector<HTMLElement>('#money');
const energyLabel = document.querySelector<HTMLElement>('#energy');
const hungerLabel = document.querySelector<HTMLElement>('#hunger');
const clockLabel = document.querySelector<HTMLElement>('#clock');
const dayLabel = document.querySelector<HTMLElement>('#day');
const promptLabel = document.querySelector<HTMLElement>('#interaction-prompt');
const jobPanel = document.querySelector<HTMLElement>('#job-panel');
const noticeLabel = document.querySelector<HTMLElement>('#notice');
const objectiveLabel = document.querySelector<HTMLElement>('#objective');
const acceptButton = document.querySelector<HTMLButtonElement>('#accept-job');
const finishButton = document.querySelector<HTMLButtonElement>('#finish-job');
const progressLabel = document.querySelector<HTMLElement>('#job-progress');
function notify(message: string) {
  if (!noticeLabel) return;
  noticeLabel.textContent = message; noticeLabel.classList.add('visible');
  window.setTimeout(() => noticeLabel.classList.remove('visible'), 2600);
}
function renderHud() {
  if (moneyLabel) moneyLabel.textContent = `₽ ${Math.floor(state.money).toLocaleString('ru-RU')}`;
  if (energyLabel) energyLabel.textContent = `${Math.round(state.energy)}%`;
  if (hungerLabel) hungerLabel.textContent = `${Math.round(state.hunger)}%`;
  if (clockLabel) clockLabel.textContent = formatTime(state.minutes);
  if (dayLabel) dayLabel.textContent = `ДЕНЬ ${state.day}`;
  const energyMeter = document.querySelector<HTMLElement>('#energy-meter');
  const hungerMeter = document.querySelector<HTMLElement>('#hunger-meter');
  if (energyMeter) energyMeter.style.width = `${state.energy}%`;
  if (hungerMeter) hungerMeter.style.width = `${state.hunger}%`;
  if (objectiveLabel) objectiveLabel.textContent = state.activeJob ? 'Выполнить небольшое поручение и получить оплату.' : 'Найти способ заработать первые деньги.';
  if (acceptButton) acceptButton.hidden = state.activeJob;
  if (finishButton) finishButton.hidden = !state.activeJob || state.jobProgress < 3;
  if (progressLabel) progressLabel.textContent = state.activeJob ? `Собрано: ${state.jobProgress}/3` : 'Задание ещё не принято';
  cleanupMarkers.forEach((marker, index) => { marker.visible = state.activeJob && index >= state.jobProgress; });
}
function interact() {
  if (state.activeJob) {
    const targetIndex = cleanupPoints.findIndex((point, index) => index === state.jobProgress && player.position.distanceTo(point) <= 2.2);
    if (targetIndex >= 0) {
      state.jobProgress += 1;
      saveState(state);
      renderHud();
      notify(`Собрано: ${state.jobProgress}/3`);
      return;
    }
  }
  if (player.position.distanceTo(new THREE.Vector3(3.2, 0, 1.5)) > 3.1) {
    notify('Подойди к отмеченному месту или доске объявлений.');
    return;
  }
  jobPanel?.classList.add('open');
  promptLabel?.classList.remove('visible');
}
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase(); keys.add(key);
  if (key === 'e' && !event.repeat && !jobPanel?.classList.contains('open')) interact();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
renderer.domElement.addEventListener('pointerdown', (event) => {
  dragging = true; lastX = event.clientX; lastY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointerup', () => { dragging = false; });
renderer.domElement.addEventListener('pointercancel', () => { dragging = false; });
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  yaw -= (event.clientX - lastX) * 0.004;
  pitch = THREE.MathUtils.clamp(pitch - (event.clientY - lastY) * 0.003, -0.75, 0.35);
  lastX = event.clientX; lastY = event.clientY;
});
acceptButton?.addEventListener('click', () => {
  state.activeJob = true; state.jobProgress = 0; saveState(state); renderHud(); notify('Поручение принято. Найди три отмеченных места во дворе.');
});
finishButton?.addEventListener('click', () => {
  if (!state.activeJob) return;
  if (state.energy < 5) { notify('Слишком мало энергии. Немного передохни.'); return; }
  state.activeJob = false; state.jobProgress = 0; state.completedJobs += 1; state.money += 450; state.energy = Math.max(0, state.energy - 8);
  saveState(state); renderHud(); notify('Поручение выполнено: +450 ₽'); jobPanel?.classList.remove('open');
});
document.querySelector('#close-job')?.addEventListener('click', () => jobPanel?.classList.remove('open'));
function resize() {
  const width = mount.clientWidth, height = mount.clientHeight;
  camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix(); renderer.setSize(width, height);
}
window.addEventListener('resize', resize); resize(); renderHud();
const clock = new THREE.Clock();
let saveElapsed = 0, hudElapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const direction = new THREE.Vector3(Number(keys.has('d')) - Number(keys.has('a')), 0, Number(keys.has('s')) - Number(keys.has('w')));
  if (direction.lengthSq() > 0) {
    direction.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    player.position.addScaledVector(direction, delta * (state.energy > 0 ? 4.2 : 2.2));
    player.position.x = THREE.MathUtils.clamp(player.position.x, -35, 35);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -38, 38);
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }
  const nearBoard = player.position.distanceTo(new THREE.Vector3(3.2, 0, 1.5)) <= 3.1;
  const nearTask = state.activeJob && cleanupPoints.some((point, index) => index >= state.jobProgress && player.position.distanceTo(point) <= 2.2);
  if (promptLabel) {
    promptLabel.textContent = nearTask ? '[E] Выполнить поручение' : nearBoard ? '[E] Доска объявлений' : '';
    promptLabel.classList.toggle('visible', (nearBoard || nearTask) && !jobPanel?.classList.contains('open'));
  }
  jobMarker.rotation.z += delta * 0.5;
  const offset = new THREE.Vector3(Math.sin(yaw) * 7, 3.2 + pitch * 2, Math.cos(yaw) * 7);
  camera.position.lerp(player.position.clone().add(offset), 1 - Math.pow(0.001, delta));
  camera.lookAt(player.position.x, player.position.y + 1.1, player.position.z);
  advanceTime(state, delta); saveElapsed += delta; hudElapsed += delta;
  if (saveElapsed >= 15) { saveState(state); saveElapsed = 0; }
  if (hudElapsed >= 1) { renderHud(); hudElapsed = 0; }
  renderer.render(scene, camera);
}
animate();
window.addEventListener('beforeunload', () => saveState(state));
