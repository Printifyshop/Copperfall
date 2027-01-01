export function createForest(THREE, scene, trees, material) {
  const count = trees.length;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const parts = [];

  // Een vaste willekeurige waarde per boom: de vorm blijft stabiel
  // wanneer de wereld opnieuw wordt opgebouwd.
  function random(index, salt) {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  function addInstances(geometry, color, makeTransform) {
    const mesh = new THREE.InstancedMesh(geometry, material(color), count);

    for (let i = 0; i < count; i++) {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);

      makeTransform(dummy, trees[i], i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    parts.push(mesh);
  }

  // Stam: iets taps toelopend en met meer zijden dan de oude stam.
  addInstances(
    new THREE.CylinderGeometry(0.24, 0.43, 5.4, 9),
    0x68452f,
    (d, tree, i) => {
      d.position.set(tree.p[0], tree.p[1] + 2.7 * tree.s, tree.p[2]);
      d.scale.setScalar(tree.s);
      d.rotation.y = random(i, 1) * Math.PI * 2;
    }
  );

  // Vijf takken per boom, in verschillende richtingen.
  const branchGeometry = new THREE.CylinderGeometry(0.045, 0.12, 1, 7);
  for (let branch = 0; branch < 5; branch++) {
    addInstances(
      branchGeometry,
      0x765038,
      (d, tree, i) => {
        const angle = random(i, 10 + branch) * Math.PI * 2;
        const startY = (2.1 + branch * 0.48) * tree.s;
        const length = (1.25 + random(i, 30 + branch) * 0.65) * tree.s;
        const rise = (0.45 + random(i, 40 + branch) * 0.35) * tree.s;
        const direction = new THREE.Vector3(
          Math.cos(angle) * length,
          rise,
          Math.sin(angle) * length
        );
        const base = new THREE.Vector3(
          tree.p[0],
          tree.p[1] + startY,
          tree.p[2]
        );

        d.position.copy(base).addScaledVector(direction, 0.5);
        d.quaternion.setFromUnitVectors(up, direction.clone().normalize());
        d.scale.set(1, direction.length(), 1);
      }
    );
  }

  // Bladerkroon: meerdere overlappende clusters geven een vollere,
  // minder bolvormige kroon. Elke boom krijgt kleine vormverschillen.
  const leafGeometry = new THREE.SphereGeometry(1, 11, 8);
  const leafColors = [
    0x315f32, 0x3c7138, 0x477b3d, 0x356b35,
    0x568844, 0x2d592f, 0x416f35
  ];

  for (let cluster = 0; cluster < 7; cluster++) {
    addInstances(
      leafGeometry,
      leafColors[cluster],
      (d, tree, i) => {
        const angle = random(i, 60 + cluster) * Math.PI * 2;
        const radius = cluster === 0
          ? 0
          : (0.65 + random(i, 80 + cluster) * 0.9) * tree.s;
        const height = (4.8 + random(i, 100 + cluster) * 1.8) * tree.s;
        const width = (1.05 + random(i, 120 + cluster) * 0.42) * tree.s;

        d.position.set(
          tree.p[0] + Math.cos(angle) * radius,
          tree.p[1] + height,
          tree.p[2] + Math.sin(angle) * radius
        );
        d.rotation.set(
          random(i, 140 + cluster) * 0.35,
          angle,
          random(i, 160 + cluster) * 0.35
        );
        d.scale.set(
          width,
          width * (0.85 + random(i, 180 + cluster) * 0.3),
          width * (0.9 + random(i, 200 + cluster) * 0.35)
        );
      }
    );
  }

  return parts;
}
