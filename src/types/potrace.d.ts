declare module "potrace" {
  type Opts = { color?: string; background?: string; turdSize?: number; optTolerance?: number; threshold?: number };
  const potrace: { trace(input: Buffer | string, opts: Opts, cb: (err: Error | null, svg: string) => void): void };
  export default potrace;
}
