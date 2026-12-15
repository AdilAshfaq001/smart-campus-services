// The buildings of the 3D campus: position (x, z), size (w, d, h) and the words that match a location

export interface Building {
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  match: RegExp;
  lift?: number; // raises the label, so that labels do not overlap
}

export const BUILDINGS: Building[] = [
  { name: 'Cafeteria', x: 3, z: 17, w: 15, d: 8, h: 4, match: /cafe|canteen/i },
  { name: 'Library', x: -20, z: -5, w: 14, d: 11, h: 7, match: /library/i },
  { name: 'Transport Office', x: 23, z: 17, w: 10, d: 6, h: 4, match: /route|transport|bus|parking/i },
  { name: 'Lecture Halls', x: -18, z: -23, w: 14, d: 14, h: 6, match: /hall|auditorium/i, lift: 7 },
  { name: 'Computer Labs', x: -19, z: 14, w: 13, d: 9, h: 9, match: /lab|online/i },
  { name: 'Block A', x: 22, z: -20, w: 13, d: 8, h: 12, match: /block a|\ba-\d/i },
  { name: 'Block B', x: 22, z: -1, w: 13, d: 8, h: 9, match: /block b|\bb-\d/i, lift: -2 },
  { name: 'Block C', x: 3, z: -24, w: 14, d: 8, h: 15, match: /block c|\bc-\d/i },
  { name: 'Admin Office', x: 1, z: -3, w: 9, d: 9, h: 13, match: /./ }, // everything else
];

// Finds the building for a typed location, e.g. "Room C-204" -> Block C
export function findBuilding(location: string): Building {
  return BUILDINGS.find((b) => b.match.test(location)) ?? BUILDINGS[BUILDINGS.length - 1];
}
