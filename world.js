// Efficient, terrain-aware placement for grass, trees and ground details.
export function createGroundSpots(count, radius, heightAt, flats) {
  const spots = [];
  const side = Math.ceil(Math.sqrt(count));
  const step = radius / side;
  let seed = count * 17 + Math.round(radius * 13);
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Jittered grid gives natural spacing without millions of rejected random samples.
  for (let iz = 0; iz < side && spots.length < count; iz++) {
    for (let ix = 0; ix < side && spots.length < count; ix++) {
      const x = (ix - side / 2 + random()) * step;
      const z = (iz - side / 2 + random()) * step;
      const y = heightAt(x, z);
      if (y <= 0.7 || y >= 24) continue;

      const slopeX = Math.abs(heightAt(x + 3, z) - heightAt(x - 3, z));
      const slopeZ = Math.abs(heightAt(x, z + 3) - heightAt(x, z - 3));
      if (slopeX + slopeZ > 8) continue;

      // Keep river banks, roads, plazas and building footprints clear.
      const riverCenter = 95 + 55 * Math.sin(z / 80);
      if (Math.abs(x - riverCenter) < 27) continue;
      if (flats.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + 4)) continue;

      spots.push([x, y, z]);
    }
  }
  return spots;
}
