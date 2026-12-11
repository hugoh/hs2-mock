// biome-ignore lint/suspicious/noExplicitAny: a spoon's exports and the modules it requires have no known shape
declare const module: { exports: any };
// biome-ignore lint/suspicious/noExplicitAny: a spoon's exports and the modules it requires have no known shape
declare function require(id: string): any;
declare const __dirname: string;

// The part of Hammerspoon 2's built-in `util` module that spoons use.
declare module "util" {
  export function inspect(value: unknown): string;
}
