
export function createForest(THREE, scene, trees, material) {
  const positions = trees.map(tree => tree.p);
  const parts = [];

  function addPart(geometry, color, x, y, z) {
    geometry.translate(x, y, z);

    const mesh = new THREE.InstancedMesh(
      geometry,
      material(color),
      positions.length
    );

    const dummy = new THREE.Object3D();

    positions.forEach((position, i) => {
      dummy.position.set(...position);
      dummy.scale.setScalar(trees[i].s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    parts.push(mesh);
  }

  // Boomstammen
  addPart(
    new THREE.CylinderGeometry(0.3, 0.5, 4, 8),
    0x68452b, 0, 2, 0
  );

  // Takken
  addPart(
    new THREE.ConeGeometry(0.22, 1.8, 6),
    0x68452b, 0.7, 0.15, 0
  );

  addPart(
    new THREE.ConeGeometry(0.22, 1.8, 6),
    0x68452b, -0.6, 0.15, 0.4
  );

  // Bladeren
  addPart(
    new THREE.SphereGeometry(1.8, 14, 10),
    0x315f32, 0, 5, 0
  );

  addPart(
    new THREE.SphereGeometry(1.4, 14, 10),
    0x477b3d, 1.5, 4.4, 0.2
  );

  addPart(
    new THREE.SphereGeometry(1.3, 14, 10),
    0x396b35, -1.4, 4, 0.3
  );

  return parts;
}
