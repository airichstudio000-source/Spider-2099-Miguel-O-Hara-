import * as THREE from 'three';
import { CITY_CONFIG } from '../city_modules/CityConfig.js';
import { createSkyAndAtmosphere } from '../city_modules/SkyAndAtmosphere_2.js';
import { createCitySystem } from '../city_modules/City_2.js';
import { createTreesSystem } from '../city_modules/Trees_2.js';
import { createVehiclesSystem } from '../city_modules/Vehicles_2.js';
import { createEnemiesSystem } from '../city_modules/Enemies_2.js';


const container = document.getElementById('app');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.5,
  4000
);
camera.position.set(0, 58, 120);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CITY_CONFIG.mobile.defaultPixelRatioCap));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = CITY_CONFIG.mobile.enableShadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const colliders = [];
const sky = createSkyAndAtmosphere(scene, { enableShadows: CITY_CONFIG.mobile.enableShadows });
const city = createCitySystem(scene, colliders, { enableShadows: CITY_CONFIG.mobile.enableShadows });
const trees = createTreesSystem(scene, { enableShadows: CITY_CONFIG.mobile.enableShadows });
const vehicles = createVehiclesSystem(scene, { maxVehicles: CITY_CONFIG.mobile.maxActiveVehicles });
const enemies = createEnemiesSystem(scene, { count: 12 });

const keys = new Set();
window.addEventListener('keydown', (e) => keys.add(e.code));
window.addEventListener('keyup', (e) => keys.delete(e.code));

let yaw = 0;
let pitch = -0.28;
let dragging = false;
let prevX = 0;
let prevY = 0;

renderer.domElement.addEventListener('pointerdown', (e) => {
  dragging = true;
  prevX = e.clientX;
  prevY = e.clientY;
});
window.addEventListener('pointerup', () => (dragging = false));
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - prevX;
  const dy = e.clientY - prevY;
  prevX = e.clientX;
  prevY = e.clientY;
  yaw -= dx * 0.004;
  pitch = Math.max(-1.25, Math.min(0.65, pitch - dy * 0.004));
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 140 : 65) * dt;
  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

  if (keys.has('KeyW') || keys.has('ArrowUp')) camera.position.addScaledVector(forward, speed);
  if (keys.has('KeyS') || keys.has('ArrowDown')) camera.position.addScaledVector(forward, -speed);
  if (keys.has('KeyA') || keys.has('ArrowLeft')) camera.position.addScaledVector(right, -speed);
  if (keys.has('KeyD') || keys.has('ArrowRight')) camera.position.addScaledVector(right, speed);
  if (keys.has('KeyE')) camera.position.y += speed * 0.8;
  if (keys.has('KeyQ')) camera.position.y = Math.max(4, camera.position.y - speed * 0.8);

  const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
  camera.quaternion.setFromEuler(euler);

  sky.update(dt, camera.position);
  vehicles.update(dt);
  enemies.update(elapsed);

  renderer.render(scene, camera);
}
animate();
