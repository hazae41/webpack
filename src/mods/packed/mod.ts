// deno-lint-ignore-file no-namespace

import { Readable, Writable } from "@hazae41/binary";
import type { Cursor } from "@hazae41/cursor";

export type Packable =
  | null
  | number
  | Uint8Array
  | string
  | bigint
  | Array<Packable>
  | { [k: string]: Packable }

export class Packed {

  constructor(
    readonly value: Packable
  ) { }

  size() {
    return Packed.size(this.value)
  }

  write(cursor: Cursor) {
    return Packed.write(this.value, cursor)
  }

  encode() {
    return Packed.encode(this.value)
  }

}

export namespace Packed {

  export function encode(value: Packable) {
    return Writable.writeToBytes(new Packed(value))
  }

  export function decode(bytes: Uint8Array): Packable {
    return Readable.readFromBytes(Packed, bytes)
  }

  export function read(cursor: Cursor): Packable {
    const type = cursor.readUint8()

    if (type === 0)
      return null

    if (type === 1)
      return cursor.readFloat64()

    if (type === 2) {
      const size = cursor.readUint32()
      const data = cursor.read(size)

      return data
    }

    if (type === 3) {
      const size = cursor.readUint32()
      const data = cursor.read(size)
      const text = new TextDecoder().decode(data)

      return text
    }

    if (type === 4) {
      const sign = cursor.readUint8()
      const size = cursor.readUint32()
      const data = cursor.read(size)

      const absolute = BigInt("0x" + data.toHex())
      const relative = sign ? -absolute : absolute

      return relative
    }

    if (type === 5) {
      const length = cursor.readUint32()
      const values = new Array<Packable>(length)

      for (let i = 0; i < length; i++)
        values[i] = read(cursor)

      return values
    }

    if (type === 6) {
      const length = cursor.readUint32()
      const record = {} as Record<string, Packable>

      for (let i = 0; i < length; i++) {
        const subsize = cursor.readUint32()
        const subdata = cursor.read(subsize)
        const subtext = new TextDecoder().decode(subdata)

        record[subtext] = read(cursor)
      }

      return record
    }

    throw new Error("Non-decodable type")
  }

  export function size(value: Packable) {
    if (value == null)
      return 1

    if (typeof value === "number")
      return 1 + 8

    if (value instanceof Uint8Array)
      return 1 + 4 + value.length

    if (typeof value === "string")
      return 1 + 4 + new TextEncoder().encode(value).length

    if (typeof value === "bigint") {
      const absolute = value < 0n ? -value : value

      const text = absolute.toString(16)
      const data = Uint8Array.fromHex(text.length % 2 === 1 ? "0" + text : text)

      return 1 + 1 + 4 + data.length
    }

    if (Array.isArray(value)) {
      let total = 0

      total += 1

      total += 4

      for (const subvalue of value)
        total += size(subvalue)

      return total
    }

    if (typeof value === "object") {
      let total = 0

      total += 1

      total += 4

      for (const subtext in value) {
        const subdata = new TextEncoder().encode(subtext)

        total += 4
        total += subdata.length

        total += size(value[subtext])
      }

      return total
    }

    throw new Error("Non-encodable value")
  }

  export function write(value: Packable, cursor: Cursor) {
    if (value == null) {
      cursor.writeUint8(0)

      return
    }

    if (typeof value === "number") {
      cursor.writeUint8(1)

      cursor.writeFloat64(value)

      return
    }

    if (value instanceof Uint8Array) {
      cursor.writeUint8(2)

      cursor.writeUint32(value.length)
      cursor.write(value)

      return
    }

    if (typeof value === "string") {
      cursor.writeUint8(3)

      const data = new TextEncoder().encode(value)

      cursor.writeUint32(data.length)
      cursor.write(data)

      return
    }

    if (typeof value === "bigint") {
      cursor.writeUint8(4)

      const [negative, absolute] = value < 0n ? [1, -value] : [0, value]

      const text = absolute.toString(16)
      const data = Uint8Array.fromHex(text.length % 2 === 1 ? "0" + text : text)

      cursor.writeUint8(negative)

      cursor.writeUint32(data.length)
      cursor.write(data)

      return
    }

    if (Array.isArray(value)) {
      cursor.writeUint8(5)

      cursor.writeUint32(value.length)

      for (const subvalue of value)
        write(subvalue, cursor)

      return
    }

    if (typeof value === "object") {
      const keys = Object.keys(value)

      cursor.writeUint8(6)

      cursor.writeUint32(keys.length)

      for (const subtext of keys) {
        const subdata = new TextEncoder().encode(subtext)

        cursor.writeUint32(subdata.length)
        cursor.write(subdata)

        write(value[subtext], cursor)
      }

      return
    }

    throw new Error("Non-encodable value")
  }

}