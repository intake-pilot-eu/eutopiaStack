/**
 * Map data for the 3D scene. The outline comes from Natural Earth (public domain, 1:50m), simplified.
 * Places are [longitude, latitude].
 */
type Place = readonly [number, number];

// prettier-ignore
const OUTLINE: Place[] = [[23.54,51.62],[23.55,51.71],[23.63,51.81],[23.61,51.88],[23.65,52.04],[23.6,52.1],[23.18,52.29],[23.41,52.52],[23.9,52.7],[23.91,52.91],[23.79,53.27],[23.6,53.6],[23.48,53.96],[23.48,54.08],[23.45,54.14],[23.37,54.2],[23.04,54.3],[22.98,54.37],[22.82,54.4],[22.73,54.35],[22.17,54.36],[19.6,54.46],[19.41,54.39],[18.98,54.35],[18.67,54.43],[18.59,54.51],[18.44,54.75],[18.8,54.63],[18.76,54.68],[18.32,54.84],[17.84,54.82],[17.26,54.73],[16.89,54.6],[16.56,54.55],[16.19,54.29],[15.29,54.14],[14.38,53.92],[14.21,53.95],[14.2,53.92],[14.21,53.87],[14.56,53.82],[14.58,53.64],[14.26,53.73],[14.42,53.28],[14.41,53.22],[14.37,53.1],[14.14,52.93],[14.13,52.88],[14.51,52.64],[14.62,52.53],[14.55,52.36],[14.61,52.28],[14.68,52.25],[14.7,52.11],[14.75,52.08],[14.68,51.91],[14.6,51.83],[14.74,51.63],[14.73,51.52],[14.91,51.46],[15.02,51.25],[14.96,51.09],[14.81,50.86],[14.98,50.89],[14.99,51.01],[15.13,50.99],[15.26,50.96],[15.28,50.88],[15.4,50.8],[15.73,50.74],[15.95,50.67],[16.01,50.61],[16.28,50.66],[16.41,50.58],[16.38,50.52],[16.21,50.42],[16.34,50.37],[16.64,50.1],[16.99,50.24],[16.88,50.43],[17.15,50.38],[17.42,50.25],[17.7,50.31],[17.74,50.23],[17.71,50.19],[17.59,50.16],[17.83,49.98],[17.98,50],[18.03,50.04],[18.3,49.91],[18.56,49.88],[18.6,49.76],[18.81,49.61],[18.83,49.51],[18.94,49.5],[18.97,49.4],[19.15,49.4],[19.25,49.51],[19.44,49.6],[19.63,49.41],[19.77,49.37],[19.79,49.27],[19.76,49.2],[19.8,49.19],[19.92,49.22],[20.06,49.18],[20.16,49.32],[20.42,49.39],[20.62,49.39],[20.87,49.32],[21,49.34],[21.08,49.42],[21.64,49.41],[21.89,49.34],[21.97,49.3],[22.02,49.21],[22.81,49.02],[22.85,49.08],[22.71,49.17],[22.73,49.29],[22.65,49.54],[23.03,49.9],[23.41,50.17],[23.71,50.38],[23.97,50.41],[24.09,50.53],[24.09,50.62],[23.98,50.79],[24.1,50.84],[24.1,50.87],[23.99,50.94],[23.86,51.13],[23.66,51.31],[23.68,51.4],[23.6,51.52]];

// prettier-ignore
const VISTULA: Place[] = [[18.95,49.65],[19.2,50.04],[19.94,50.05],[20.7,50.22],[21.45,50.52],[21.8,50.75],[21.85,51.1],[21.95,51.42],[21.6,51.6],[21.25,51.95],[21.03,52.25],[20.7,52.4],[20.2,52.45],[19.68,52.54],[19.1,52.65],[18.75,52.9],[18.6,53.01],[18.2,53.15],[18.45,53.35],[18.75,53.48],[18.8,53.8],[18.85,54.1],[18.95,54.34]];

/** The studio's city first, then the Polish tech cities, then where the light arcs lead. */
export const CITIES = [
  { id: "warsaw", at: [21.01, 52.23] },
  { id: "krakow", at: [19.94, 50.06] },
  { id: "wroclaw", at: [17.03, 51.11] },
  { id: "gdansk", at: [18.65, 54.35] },
  { id: "poznan", at: [16.93, 52.41] },
  { id: "berlin", at: [13.4, 52.52] },
  { id: "paris", at: [2.35, 48.86] },
] as const;
export type CityId = (typeof CITIES)[number]["id"];

const CENTRE: Place = [19.2, 51.95];
const SCALE = 4.4;
const RADIANS = Math.PI / 180;
/** Paris is far off the map, so its marker stands closer, in the right direction. */
const REACH: Partial<Record<CityId, number>> = { paris: 0.44 };

/** A place on the ground of the scene: x to the east, z to the south. */
export function toGround([longitude, latitude]: Place) {
  return { x: (longitude - CENTRE[0]) * Math.cos(CENTRE[1] * RADIANS) * SCALE, z: (CENTRE[1] - latitude) * SCALE };
}

export const SPOTS = CITIES.map(({ id, at }) => {
  const { x, z } = toGround(at);
  const reach = REACH[id] ?? 1;
  return { id, x: x * reach, z: z * reach };
});
export const HUB = SPOTS[0];
export const BORDER = OUTLINE.map(toGround);
export const RIVER = VISTULA.map(toGround);

/** Straight-line distance from Warsaw in kilometres. */
export function distanceFromWarsaw(id: CityId) {
  const [lon1, lat1] = CITIES[0].at;
  const [lon2, lat2] = CITIES.find((city) => city.id === id)!.at;
  const a =
    Math.sin(((lat2 - lat1) * RADIANS) / 2) ** 2 +
    Math.cos(lat1 * RADIANS) * Math.cos(lat2 * RADIANS) * Math.sin(((lon2 - lon1) * RADIANS) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(a)));
}

/** True when a point with some space around it is inside the border. */
export function isInside(x: number, z: number, margin = 0) {
  const within = (px: number, pz: number) => {
    let inside = false;
    for (let i = 0, j = BORDER.length - 1; i < BORDER.length; j = i++) {
      const a = BORDER[i];
      const b = BORDER[j];
      if (a.z > pz !== b.z > pz && px < ((b.x - a.x) * (pz - a.z)) / (b.z - a.z) + a.x) inside = !inside;
    }
    return inside;
  };
  return [-margin, margin].every((dx) => [-margin, margin].every((dz) => within(x + dx, z + dz)));
}
