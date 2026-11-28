declare const module: { exports: any };
declare function require(id: string): any;
declare const __dirname: string;

// The part of Hammerspoon 2's built-in `util` module that spoons use.
declare module "util" {
  export function inspect(value: unknown): string;
}
