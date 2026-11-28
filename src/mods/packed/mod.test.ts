// deno-lint-ignore-file no-explicit-any

import { Packed } from "@/mods/packed/mod.ts";
import { test } from "@hazae41/phobos";

test("#1", () => {
  const uncoded: any = { a: null, b: 123, c: 123n, d: "hello", e: Uint8Array.fromHex("deadbeef"), f: ["a", "b", "c"], g: { x: 123.456, y: 789 }, h: [{ name: "John", age: 30 }] }

  // uncoded["z"] = {}
  // uncoded["z"]["x"] = uncoded["z"]

  const encoded = Packed.encode(uncoded)
  const decoded = Packed.decode(encoded)

  console.log(encoded)
  console.log(decoded)
})