// deno-lint-ignore-file no-namespace

import { Readable, Writable } from "@hazae41/binary";
import type { Cursor } from "@hazae41/cursor";

export class Packed {

  constructor(
    readonly data: unknown
  ) { }

  size() {
    return Packed.size(this.data)
  }

  write(cursor: Cursor) {
    return Packed.write(this.data, cursor)
  }

  encode() {
    return Packed.encode(this.data)
  }

}

export namespace Packed {

  export function encode(data: unknown) {
    return Writable.writeToBytes(new Packed(data))
  }

  export function decode(blob: Uint8Array): unknown {
    return Readable.readFromBytes(Packed, blob)
  }

  export function read(cursor: Cursor): unknown {
    const type = cursor.readUint8()

    if (type === 0)
      return null

    if (type === 1)
      return Boolean(cursor.readUint8())

    if (type === 2)
      return Number(cursor.readFloat64())

    if (type === 3) {
      const size = cursor.readUint32()
      const blob = cursor.read(size)

      return blob
    }

    if (type === 4) {
      const size = cursor.readUint32()
      const blob = cursor.read(size)
      const text = new TextDecoder().decode(blob)

      return text
    }

    if (type === 5) {
      const sign = cursor.readUint8()
      const size = cursor.readUint32()
      const blob = cursor.read(size)

      const absolute = BigInt("0x" + blob.toHex())
      const relative = sign ? -absolute : absolute

      return relative
    }

    if (type === 6) {
      const length = cursor.readUint32()
      const values = new Array<unknown>(length)

      for (let i = 0; i < length; i++)
        values[i] = read(cursor)

      return values
    }

    if (type === 7) {
      const length = cursor.readUint32()
      const record = {} as Record<string, unknown>

      for (let i = 0; i < length; i++) {
        const subsize = cursor.readUint32()
        const subblob = cursor.read(subsize)
        const subtext = new TextDecoder().decode(subblob)

        record[subtext] = read(cursor)
      }

      return record
    }

    throw new Error("Non-decodable type")
  }

  export function size(data: unknown) {
    if (data == null)
      return 1

    if (typeof data === "boolean")
      return 1 + 1

    if (typeof data === "number")
      return 1 + 8

    if (data instanceof Uint8Array)
      return 1 + 4 + data.length

    if (typeof data === "string")
      return 1 + 4 + new TextEncoder().encode(data).length

    if (typeof data === "bigint") {
      const absolute = data < 0n ? -data : data

      const text = absolute.toString(16)
      const blob = Uint8Array.fromHex(text.length % 2 === 1 ? "0" + text : text)

      return 1 + 1 + 4 + blob.length
    }

    if (Array.isArray(data)) {
      let total = 0

      total += 1

      total += 4

      for (const subdata of data)
        total += size(subdata)

      return total
    }

    if (typeof data === "object") {
      const entries = Object.entries(data)

      let total = 0

      total += 1

      total += 4

      for (const [subtext, subdata] of entries) {
        const subblob = new TextEncoder().encode(subtext)

        total += 4
        total += subblob.length

        total += size(subdata)
      }

      return total
    }

    throw new Error("Non-encodable data")
  }

  export function write(data: unknown, cursor: Cursor) {
    if (data == null) {
      cursor.writeUint8(0)

      return
    }

    if (typeof data === "boolean") {
      cursor.writeUint8(1)

      cursor.writeUint8(data ? 1 : 0)

      return
    }

    if (typeof data === "number") {
      cursor.writeUint8(2)

      cursor.writeFloat64(data)

      return
    }

    if (data instanceof Uint8Array) {
      cursor.writeUint8(3)

      cursor.writeUint32(data.length)
      cursor.write(data)

      return
    }

    if (typeof data === "string") {
      cursor.writeUint8(4)

      const blob = new TextEncoder().encode(data)

      cursor.writeUint32(blob.length)
      cursor.write(blob)

      return
    }

    if (typeof data === "bigint") {
      cursor.writeUint8(5)

      const [negative, absolute] = data < 0n ? [1, -data] : [0, data]

      const text = absolute.toString(16)
      const blob = Uint8Array.fromHex(text.length % 2 === 1 ? "0" + text : text)

      cursor.writeUint8(negative)

      cursor.writeUint32(blob.length)
      cursor.write(blob)

      return
    }

    if (Array.isArray(data)) {
      cursor.writeUint8(6)

      cursor.writeUint32(data.length)

      for (const subdata of data)
        write(subdata, cursor)

      return
    }

    if (typeof data === "object") {
      const entries = Object.entries(data)

      cursor.writeUint8(7)

      cursor.writeUint32(entries.length)

      for (const [subtext, subdata] of entries) {
        const subblob = new TextEncoder().encode(subtext)

        cursor.writeUint32(subblob.length)
        cursor.write(subblob)

        write(subdata, cursor)
      }

      return
    }

    throw new Error("Non-encodable data")
  }

}