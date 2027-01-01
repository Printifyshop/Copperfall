
export function createGroundSpots(count, radius, heightAt, flats) {
  const spots = [];

  while (spots.length < count) {
    const x = (Math.random() - 0.5) * radius;
    const z = (Math.random() - 0.5) * radius;
    const y = heightAt(x, z);

    const nearBuilding = flats.some(
      f => Math.hypot(x - f[0], z - f[1]) < f[2]
    );

    if (y > 0.7 && y < 24 && !nearBuilding) {
      spots.push([x, y, z]);
    }
  }

  return spots;
}
