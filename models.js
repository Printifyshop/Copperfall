export function createForest(THREE, scene, trees, material) {
  const count = trees.length;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const parts = [];

  function random(index, salt) {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  function addInstances(geometry, color, transform) {
    const mesh = new THREE.InstancedMesh(geometry, material(color), count);
    for (let i = 0; i < count; i++) {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      transform(dummy, trees[i], i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    parts.push(mesh);
  }

  // Tapered trunk with a broad root flare.
  const trunk = new THREE.CylinderGeometry(.22, .58, 6.2, 11, 4);
  const trunkPos = trunk.attributes.position;
  for (let i = 0; i < trunkPos.count; i++) {
    const y = trunkPos.getY(i);
    const f = Math.max(0, (1.1 - y) / 2.2);
    trunkPos.setX(i, trunkPos.getX(i) * (1 + f * .55));
    trunkPos.setZ(i, trunkPos.getZ(i) * (1 + f * .55));
  }
  trunk.computeVertexNormals();
  addInstances(trunk, 0x68452f, (d, tree, i) => {
    d.position.set(tree.p[0], tree.p[1] + 3.1 * tree.s, tree.p[2]);
    d.scale.setScalar(tree.s);
    d.rotation.y = random(i, 1) * Math.PI * 2;
  });

  // Exposed roots make the base sit into the ground instead of ending as a pole.
  const rootGeo = new THREE.CylinderGeometry(.035, .16, 1, 7);
  for (let root = 0; root < 4; root++) {
    addInstances(rootGeo, 0x5b3b2a, (d, tree, i) => {
      const a = root * Math.PI / 2 + random(i, 10 + root) * .35;
      const len = (.8 + random(i, 20 + root) * .8) * tree.s;
      const dir = new THREE.Vector3(Math.cos(a) * len, -.12 * tree.s, Math.sin(a) * len);
      d.position.set(tree.p[0] + dir.x * .48, tree.p[1] + .12 * tree.s, tree.p[2] + dir.z * .48);
      d.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      d.scale.set(1, dir.length(), 1);
    });
  }

  // Main boughs angle outward and upward from different heights.
  const branchGeo = new THREE.CylinderGeometry(.035, .13, 1, 8, 1);
  for (let branch = 0; branch < 7; branch++) {
    addInstances(branchGeo, 0x765038, (d, tree, i) => {
      const a = random(i, 30 + branch) * Math.PI * 2;
      const start = (2.5 + (branch % 4) * .55) * tree.s;
      const len = (1.35 + random(i, 40 + branch) * 1.15) * tree.s;
      const rise = (.55 + random(i, 50 + branch) * .85) * tree.s;
      const dir = new THREE.Vector3(Math.cos(a) * len, rise, Math.sin(a) * len);
      d.position.set(tree.p[0], tree.p[1] + start, tree.p[2]).addScaledVector(dir, .5);
      d.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      d.scale.set(1, dir.length(), 1);
    });
  }

  // Leaf clusters use irregular, slightly pointed ellipsoids rather than round blobs.
  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  const leafColors = [0x294f2c,0x356333,0x416f37,0x4b7c3d,0x5a8845,0x315a30,0x47763a,0x386b36,0x527f3d];
  for (let cluster = 0; cluster < 11; cluster++) {
    addInstances(leafGeo, leafColors[cluster % leafColors.length], (d, tree, i) => {
      const a = random(i, 60 + cluster) * Math.PI * 2;
      const ring = cluster === 0 ? 0 : .55 + random(i, 70 + cluster) * 1.45;
      const layer = cluster < 4 ? 0 : cluster < 8 ? 1 : 2;
      const y = (4.8 + layer * .72 + random(i, 80 + cluster) * 1.25) * tree.s;
      const width = (1.0 + random(i, 90 + cluster) * .55) * tree.s;
      d.position.set(
        tree.p[0] + Math.cos(a) * ring * tree.s,
        tree.p[1] + y,
        tree.p[2] + Math.sin(a) * ring * tree.s
      );
      d.rotation.set(random(i, 100 + cluster) * .5, a, random(i, 110 + cluster) * .5);
      d.scale.set(width * (1.05 + random(i, 120 + cluster) * .35),
        width * (.72 + random(i, 130 + cluster) * .28),
        width * (.8 + random(i, 140 + cluster) * .35));
    });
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
        const radial = radius * (1 - t) * (1 + n);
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
