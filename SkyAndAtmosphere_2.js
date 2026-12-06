import * as THREE from 'three';
import { CITY_CONFIG } from './CityConfig.js';

export function createSkyAndAtmosphere(scene, options = {}) {
  const group = new THREE.Group();
  group.name = 'SkyAndAtmosphere_Expanded';

  const zenith = new THREE.Color(options.zenithColor ?? CITY_CONFIG.sky.zenithColor);
  const horizon = new THREE.Color(options.horizonColor ?? CITY_CONFIG.sky.horizonColor);
  const fogColor = new THREE.Color(options.fogColor ?? CITY_CONFIG.sky.fogColor);

  scene.fog = new THREE.FogExp2(fogColor.getHex(), options.fogDensity ?? CITY_CONFIG.sky.fogDensity);
  scene.background = fogColor.clone();

  const skyGeo = new THREE.SphereGeometry(2600, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: zenith },
      bottomColor: { value: horizon },
      sunDir: { value: new THREE.Vector3(0.45, 0.68, 0.35).normalize() },
      sunColor: { value: new THREE.Color(CITY_CONFIG.sky.sunColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(pow(max(dir.y, 0.0), 0.55), 0.0, 1.0);
        vec3 col = mix(bottomColor, topColor, h);
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunColor * pow(sunAmt, 64.0) * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.82,
  });
  const clouds = [];
  for (let i = 0; i < 28; i++) {
    const cloudGroup = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 26 + ((i * 7 + p * 11) % 24);
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), cloudMat);
      puff.scale.set(1.5, 0.45, 1.1);
      puff.position.set((p - 1) * 28, (p % 2) * 4, ((p * 13) % 19) - 9);
      cloudGroup.add(puff);
    }
    const angle = (i / 28) * Math.PI * 2;
    const radius = 240 + (i % 6) * 160;
    cloudGroup.position.set(
      Math.cos(angle) * radius,
      230 + (i % 5) * 32,
      Math.sin(angle) * radius
    );
    group.add(cloudGroup);
    clouds.push({ mesh: cloudGroup, speed: 1.8 + (i % 4) * 0.6 });
  }

  const hemi = new THREE.HemisphereLight(0xeef6ff, 0x7b746b, 1.05);
  hemi.position.set(0, 300, 0);
  group.add(hemi);

  const dirLight = new THREE.DirectionalLight(0xfff4dc, 1.85);
  dirLight.position.set(220, 340, 170);
  if (options.enableShadows !== false) {
    dirLight.castShadow = true;
    dirLight.mapSize.width = 2048;
    dirLight.mapSize.height = 2048;
    const d = 260;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.camera.near = 20;
    dirLight.shadow.camera.far = 950;
    dirLight.shadow.bias = -0.0005;
  }
  group.add(dirLight);
  group.add(dirLight.target);

  function update(dt, focusPos = null) {
    for (const c of clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 1300) c.mesh.position.x = -1300;
    }
    if (focusPos) {
      dirLight.position.set(focusPos.x + 220, 340, focusPos.z + 170);
      dirLight.target.position.copy(focusPos);
      dirLight.target.updateMatrixWorld();
    }
  }

  return { group, dirLight, hemi, update };
}
