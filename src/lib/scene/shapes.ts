/**
 * Pictures that the blocks build beside each section title. One character is one block:
 * B blue, L light blue, G green, W the theme's text colour, Y amber, R brick, K dark.
 */
const PICTURES = {
  cross: ["...GGG...", "...GGG...", "...GGG...", "GGGGGGGGG", "GGGGGGGGG", "GGGGGGGGG", "...GGG...", "...GGG...", "...GGG..."],
  bowl: ["..L..L..L..", ".L..L..L...", "..L..L..L..", "...........", "WWWWWWWWWWW", ".RRRRRRRRR.", ".RRRRRRRRR.", "..RRRRRRR..", "...WWWWW..."],
  house: [".....B.....", "....BBB....", "...BBBBB...", "..BBBBBBB..", ".BBBBBBBBB.", "..WWWWWWW..", "..WYYWGGW..", "..WYYWGGW..", "..WWWWGGW.."],
  browser: ["RYGWWWWWWWWW", "W..........W", "W.BBBB.LLL.W", "W.BBBB.LLL.W", "W......LLL.W", "W.GG...LLL.W", "W..........W", "WWWWWWWWWWWW"],
  crane: ["...Y........", ".YYYYYYYYYYY", "...Y......W.", "...Y......W.", "...Y.....BBB", "...Y.....BBB", "...Y........", "...Y.WWWWW..", "...Y.WLWLW..", "..YYYWWWWW.."],
  gear: [".....BBB.....", ".....BBB.....", "..BB.BBB.BB..", "..BBBBBBBBB..", "...BBWWWBB...", "BBBBW...WBBBB", "BBBBW...WBBBB", "BBBBW...WBBBB", "...BBWWWBB...", "..BBBBBBBBB..", "..BB.BBB.BB..", ".....BBB.....", ".....BBB....."],
  calculator: ["WWWWWWW", "WLLLLLW", "WLLLLLW", "WWWWWWW", "WBWBWGW", "WWWWWWW", "WBWBWGW", "WWWWWWW", "WBWBWGW", "WWWWWWW"],
  stairs: [".........GGG", ".........GGG", "......BBBGGG", "......BBBGGG", "...BBBBBBGGG", "...BBBBBBGGG", "BBBBBBBBBGGG", "BBBBBBBBBGGG"],
  question: [".BBBBB.", "BBBBBBB", "BB...BB", ".....BB", "....BBB", "...BBB.", "...BB..", ".......", "...GG..", "...GG.."],
};

export type Shape = keyof typeof PICTURES | "logo";
export type Voxel = { x: number; y: number; z: number; ink: string };

/** Every block position of a picture, centred on zero, as many layers deep as the blocks allow. */
export function voxels(shape: keyof typeof PICTURES, blocks: number): { list: Voxel[]; reach: number } {
  const rows = PICTURES[shape];
  const width = rows[0].length;
  const flat = rows.flatMap((row, y) => Array.from(row).flatMap((ink, x) => (ink === "." ? [] : [{ x: x - (width - 1) / 2, y: (rows.length - 1) / 2 - y, ink }])));
  const depth = Math.min(3, Math.floor(blocks / flat.length));
  const list = Array.from({ length: depth }, (_, z) => flat.map((voxel) => ({ ...voxel, z: ((depth - 1) / 2 - z) * 1 }))).flat();
  return { list, reach: Math.max(width, rows.length) };
}
