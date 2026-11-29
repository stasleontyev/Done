declare module "opentype.js" {
  export interface Path { toPathData(decimals?: number): string }
  export interface Glyph { advanceWidth?: number; getPath(x: number, y: number, fontSize: number): Path }
  export interface Font { unitsPerEm: number; ascender: number; descender: number; stringToGlyphs(s: string): Glyph[]; charToGlyph(c: string): Glyph; getKerningValue(a: Glyph, b: Glyph): number }
  export function parse(buf: ArrayBuffer): Font;
}
