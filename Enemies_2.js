import * as THREE from 'three';

export function createEnemiesSystem(scene, options = {}) {
  const group = new THREE.Group();
  group.name = 'Enemies_Expanded';

  const count = options.count ?? 12;
  const mat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  const enemies = [];

  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.1, 4, 8), mat);
    body.position.y = 1.0;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.35), accentMat);
    visor.position.set(0, 1.45, 0.35);
    g.add(body, visor);

    const angle = (i / count) * Math.PI * 2;
    const radius = 90 + (i % 4) * 75;
    const baseX = Math.cos(angle) * radius;
    const baseZ = Math.sin(angle) * radius;
    g.position.set(baseX, 0, baseZ);

    group.add(g);
    enemies.push({
      mesh: g,
      baseX,
      baseZ,
      phase: i * 1.1,
      patrolRadius: 14 + (i % 3) * 6,
    });
  }

  scene.add(group);

  function update(elapsed) {
    for (const e of enemies) {
      e.mesh.position.x = e.baseX + Math.cos(elapsed * 0.7 + e.phase) * e.patrolRadius;
      e.mesh.position.z = e.baseZ + Math.sin(elapsed * 0.7 + e.phase) * e.patrolRadius;
      e.mesh.rotation.y = -(elapsed * 0.7 + e.phase);
    }
  }

  return { group, update };
}
