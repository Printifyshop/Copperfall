// World placement helpers. Keep foliage on walkable ground and out of the river channel.
export function createGroundSpots(count, radius, heightAt, flats) {
  const spots = [];
  const cells = new Map();
  let attempts = 0;
  const maxAttempts = count * 120;
  const cellSize = count > 5000 ? 1.15 : count > 1000 ? 1.8 : 2.8;

  while (spots.length < count && attempts < maxAttempts) {
    attempts++;
    const x = (Math.random() - 0.5) * radius;
    const z = (Math.random() - 0.5) * radius;
    const y = heightAt(x, z);

    // Reject steep slopes so trunks and grass do not float or cut through cliffs.
    const slopeX = Math.abs(heightAt(x + 3, z) - heightAt(x - 3, z));
    const slopeZ = Math.abs(heightAt(x, z + 3) - heightAt(x, z - 3));
    if (y <= 0.7 || y >= 24 || slopeX + slopeZ > 8) continue;

    // Leave a clear strip around the river for its banks and water.
    const riverCenter = 95 + 55 * Math.sin(z / 80);
    if (Math.abs(x - riverCenter) < 27) continue;

    const nearBuilding = flats.some(
      f => Math.hypot(x - f[0], z - f[1]) < f[2] + 4
    );
    if (nearBuilding) continue;

    // Spatial hash keeps dense grass placement fast.
    const gx = Math.floor(x / cellSize), gz = Math.floor(z / cellSize);
    let crowded = false;
    for (let dx = -1; dx <= 1 && !crowded; dx++) {
      for (let dz = -1; dz <= 1 && !crowded; dz++) {
        const bucket = cells.get((gx + dx) + "," + (gz + dz));
        if (bucket && bucket.some(p => Math.hypot(x - p[0], z - p[1]) < cellSize)) crowded = true;
      }
    }
    if (crowded) continue;

    const point = [x, y, z];
    spots.push(point);
    const key = gx + "," + gz;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(point);
  }

  return spots;
}
