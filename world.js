// World placement helpers. Keep foliage on walkable ground and out of the river channel.
export function createGroundSpots(count, radius, heightAt, flats) {
  const spots = [];
  let attempts = 0;
  const maxAttempts = count * 120;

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

    // Avoid placing too many props almost on top of each other.
    if (spots.some(p => Math.hypot(x - p[0], z - p[2]) < 2.8)) continue;
    spots.push([x, y, z]);
  }

  return spots;
}
