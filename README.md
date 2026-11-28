# Webpack

Wire format for JavaScript primitives

```bash
npm install @hazae41/webpack
```

[**📦 NPM**](https://www.npmjs.com/package/@hazae41/webpack)

## Features

- WebAssembly-compatible
- Fails on self-reference

## Usage 

```tsx
type Packable =
  | null
  | number
  | Uint8Array
  | string
  | bigint
  | Array<Packable>
  | { [k: string]: Packable }
```

```tsx
import { Packed } from "@hazae41/packed"

const uncoded = { a: null, b: 123, c: 123n, d: "hello", e: Uint8Array.fromHex("deadbeef"), f: ["a", "b", "c"], g: { x: 123.456, y: 789 }, h: [{ name: "John", age: 30 }] }

const encoded = Packed.encode(uncoded)
const decoded = Packed.decode(encoded)

console.log(encoded) // Uint8Array[180]
console.log(decoded) // { a: null, b: 123, ... }
```