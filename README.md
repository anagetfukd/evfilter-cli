# evfilter-cli

Builds `eth_getLogs` filter objects from an inclusive block window and an optional topic list. The CLI splits long windows into bounded chunks so each request stays within a provider range limit.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd --chunk 500
```

Output is a JSON array. Every filter uses hex block quantities because JSON-RPC `eth_getLogs` expects them.

## Filter model

The positional argument is either a single block or `from-to`. A single block produces one filter. Ranges are inclusive on both ends. Chunking starts at `fromBlock` and advances by the requested chunk size until `toBlock` is covered.

Topics are preserved in the order supplied. Repeat `--topic` or pass comma-separated values. The tool does not interpret topic positions; each value is copied into the generated `topics` array.

## Flags

| Flag | Type | Default | Description |
| --- | --- | --- | --- |
| positional | string | required | Block number or `from-to` window |
| `--chunk` | integer | `1000` | Maximum blocks per filter |
| `--topic` | string | none | Topic filter; repeatable or comma-separated |
| `--address` | string | none | Restrict results to one contract address |
| `--pretty` | flag | off | Indent JSON output |
| `--help` | flag | off | Print usage |

Block numbers accept decimal or `0x`-prefixed hexadecimal. Topics must start with `0x` and contain hexadecimal characters. The address must start with `0x` and contain 40 hexadecimal characters.

## Example

Input:

```sh
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd,0xbeef --chunk 500 --pretty
```

Output:

```json
[
  {
    "fromBlock": "0x112a880",
    "toBlock": "0x112aa73",
    "topics": ["0xdd", "0xbeef"]
  },
  {
    "fromBlock": "0x112aa74",
    "toBlock": "0x112ac67",
    "topics": ["0xdd", "0xbeef"]
  },
  {
    "fromBlock": "0x112ac68",
    "toBlock": "0x112ac68",
    "topics": ["0xdd", "0xbeef"]
  }
]
```

The example window contains 1001 blocks. With `--chunk 500` it produces three filters.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Filters printed |
| `2` | Invalid argument or range |
| `3` | Internal serialization failure |

## Tests

```sh
npm test
```

The test suite covers decimal and hex parsing, inclusive chunk boundaries, topic validation, and address validation. No network access is required.
