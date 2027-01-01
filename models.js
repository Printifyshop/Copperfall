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


// Scenic landmarks: layered mountain peaks and a large stone palace.
export function createLandmarks(THREE, scene, heightAt, material) {
  const group = new THREE.Group();
  scene.add(group);

  function addMountain(x, z, radius, height, seed) {
    const rings = 9;
    const segments = 28;
    const positions = [];
    const colors = [];
    const indices = [];
    const baseY = heightAt(x, z) - 2;
    const palette = [
      new THREE.Color(0x555b59),
      new THREE.Color(0x777b73),
      new THREE.Color(0x99978a),
      new THREE.Color(0xaaa99e)
    ];

    for (let ring = 0; ring <= rings; ring++) {
      const t = ring / rings;
      for (let seg = 0; seg <= segments; seg++) {
        const angle = seg / segments * Math.PI * 2;
        const noise = Math.sin(angle * 3 + seed) * .10 +
                      Math.sin(angle * 7 + seed * 2) * .045;
        const r = radius * t * (1 + noise);
        const peakVariation = 1 + .10 * Math.sin(angle * 5 + seed);
        const y = baseY + height * Math.pow(t, 1.45) * peakVariation;
        positions.push(x + Math.cos(angle) * r, height * Math.pow(t, 1.45) * peakVariation, z + Math.sin(angle) * r);
        const shade = .76 + .2 * Math.sin(angle * 4 + seed) + .08 * (1 - t);
        const c = palette[Math.min(3, Math.max(0, Math.floor((1-t)*3)))].clone().multiplyScalar(shade);
        colors.push(c.r, c.g, c.b);
      }
    }

    for (let ring = 0; ring < rings; ring++) {
      for (let seg = 0; seg < segments; seg++) {
        const a = ring * (segments + 1) + seg;
        const b = a + segments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, flatShading: false
    }));
    mesh.position.y = baseY;
    group.add(mesh);
  }

  // A distant mountain wall frames the valley without blocking the playable area.
  [
    [-470,-300,115,105,1],[-300,-480,145,145,2],[-70,-510,130,120,3],
    [190,-480,155,155,4],[430,-300,125,120,5],
    [-500,40,130,135,6],[500,80,145,145,7],
    [-420,390,155,150,8],[-170,500,130,125,9],
    [160,500,150,145,10],[430,390,125,125,11]
  ].forEach(v => addMountain(...v));

  // Palace at the far end of the starting valley.
  const px = 72, pz = -115, py = heightAt(px, pz);
  const stone = material(0xd8c9a9);
  const pale = material(0xeee2c6);
  const roof = material(0x4c7180);
  const gold = material(0xd6a84b);

  function block(x,y,z,w,h,d,mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
    mesh.position.set(px+x,py+y,pz+z);
    group.add(mesh);
    return mesh;
  }
  function column(x,z,h=12) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.65,.85,h,12), pale);
    c.position.set(px+x,py+h/2,pz+z);
    group.add(c);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.55,12), gold);
    cap.position.set(px+x,py+h-.2,pz+z);
    group.add(cap);
  }

  // Broad plinth and ceremonial staircase.
  block(0,1,0,48,2,34,stone);
  for(let step=0;step<7;step++) block(0,.25+step*.32,18-step*2.2,32-step*2.2,.35,2.4,pale);

  // Main hall and side wings.
  block(0,8,-2,34,12,22,pale);
  block(-22,6,0,12,9,25,stone);
  block(22,6,0,12,9,25,stone);
  block(0,15,-2,38,2,26,gold);

  // Tall front columns, architrave and blue roof.
  for(let x=-13;x<=13;x+=6.5) column(x,10,12);
  block(0,13,10,32,1.4,2,pale);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8,24,16,0,Math.PI*2,0,Math.PI/2),roof);
  dome.position.set(px,py+17,pz-2);
  group.add(dome);

  // Four corner towers with tapered roofs.
  for(const [x,z] of [[-21,-13],[21,-13],[-21,13],[21,13]]) {
    block(x,9,z,7,18,7,pale);
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(5.5,8,8),roof);
    towerRoof.position.set(px+x,py+22,pz+z);
    group.add(towerRoof);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(.8,12,8),gold);
    finial.position.set(px+x,py+26,pz+z);
    group.add(finial);
  }

  // Recessed-looking windows and a grand entrance.
  for(let x=-10;x<=10;x+=5) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.8,4,.18),roof);
    win.position.set(px+x,py+8,pz+9.15);
    group.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3,4.5,.25),gold);
    frame.position.set(px+x,py+8,pz+9.28);
    group.add(frame);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(4,7,.35),material(0x49382d));
  door.position.set(px,py+4.5,pz+11.2);
  group.add(door);

  // Decorative vertical ribs make the facade less like a plain box.
  for(let x=-16;x<=16;x+=4) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(.35,11,.5),gold);
    rib.position.set(px+x,py+8,pz+11.3);
    group.add(rib);
  }
}
