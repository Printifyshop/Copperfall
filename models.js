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


// Natural mountain ranges: irregular rock silhouettes, layered shelves and scree.
export function createLandmarks(THREE, scene, heightAt, material) {
  const group = new THREE.Group();
  scene.add(group);

  function seeded(seed) {
    const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  function addPeak(cx, cz, radius, height, seed) {
    const rings = 12, segments = 40;
    const positions = [], colors = [], indices = [];
    const baseY = heightAt(cx, cz) - 3;
    const palette = [0x444b4c, 0x626765, 0x777b76, 0x96968b, 0xb2b0a3];
    for (let ring = 0; ring <= rings; ring++) {
      const t = ring / rings;
      for (let seg = 0; seg <= segments; seg++) {
        const a = seg / segments * Math.PI * 2;
        const n = Math.sin(a * 3 + seed) * .13 + Math.sin(a * 7 + seed * 1.7) * .055;
        const radial = radius * t * (1 + n);
        const ridge = 1 + .14 * Math.sin(a * 5 + seed) + .07 * Math.cos(a * 9 + seed * 2);
        const shoulder = Math.sin(t * Math.PI) * .11;
        const y = height * Math.pow(t, 1.35) * ridge + height * shoulder * (1-t);
        positions.push(Math.cos(a) * radial, y, Math.sin(a) * radial);
        const band = Math.min(4, Math.floor((1-t) * 4.5));
        const shade = .78 + .16 * Math.sin(a * 6 + seed) + seeded(seed + ring * 51 + seg) * .09;
        const c = new THREE.Color(palette[band]).multiplyScalar(shade);
        colors.push(c.r, c.g, c.b);
      }
    }
    for (let ring = 0; ring < rings; ring++) {
      for (let seg = 0; seg < segments; seg++) {
        const a = ring * (segments + 1) + seg, b = a + segments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: .96, flatShading: true
    }));
    rock.position.set(cx, baseY, cz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    // Broken ledges and angular boulders at the foot of each mountain.
    for (let i = 0; i < 13; i++) {
      const a = seeded(seed * 19 + i) * Math.PI * 2;
      const d = radius * (.55 + seeded(seed * 23 + i) * .55);
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const y0 = heightAt(x, z);
      const size = 3 + seeded(seed * 29 + i) * 7;
      const boulder = new THREE.Mesh(
        new THREE.DodecahedronGeometry(size, 1),
        material(i % 3 === 0 ? 0x777970 : 0x5d625f)
      );
      boulder.position.set(x, y0 + size * .42, z);
      boulder.rotation.set(seeded(i+seed)*.5, a, seeded(i*3+seed)*.35);
      boulder.scale.set(1.25, .75 + seeded(i+9)*.35, 1);
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      group.add(boulder);
    }
  }

  // A broken mountain wall frames the valley; gaps preserve distant views.
  [
    [-500,-330,135,125,1],[-330,-500,155,165,2],[-70,-535,145,145,3],
    [205,-505,165,170,4],[475,-330,135,135,5],
    [-535,40,145,150,6],[535,85,155,160,7],
    [-445,410,165,165,8],[-165,535,145,145,9],
    [175,535,160,160,10],[455,405,140,145,11]
  ].forEach(v => addPeak(...v));
}
