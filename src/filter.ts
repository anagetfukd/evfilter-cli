export interface BlockWindow {
  fromBlock: bigint;
  toBlock: bigint;
}

export interface FilterOptions {
  chunkSize?: number;
  topics?: string[];
  address?: string;
}

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  address?: string;
  topics?: string[];
}

const DECIMAL_BLOCK = /^[0-9]+$/;
const HEX_BLOCK = /^0x[0-9a-fA-F]+$/;
const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const TOPIC_PATTERN = /^0x[0-9a-fA-F]{1,64}$/;

export class FilterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FilterError';
  }
}

export function parseBlockNumber(input: string): bigint {
  const value = input.trim();
  if (DECIMAL_BLOCK.test(value)) {
    return BigInt(value);
  }
  if (HEX_BLOCK.test(value)) {
    return BigInt(value);
  }
  throw new FilterError(`invalid block number: ${input}`);
}

export function parseWindow(spec: string): BlockWindow {
  const value = spec.trim();
  const match = /^([0-9]+|0x[0-9a-fA-F]+)(?:-([0-9]+|0x[0-9a-fA-F]+))?$/.exec(value);
  if (!match) {
    throw new FilterError(`invalid block window: ${spec}`);
  }
  const fromBlock = parseBlockNumber(match[1]);
  const toBlock = match[2] ? parseBlockNumber(match[2]) : fromBlock;
  if (fromBlock > toBlock) {
    throw new FilterError('window start must not exceed window end');
  }
  return { fromBlock, toBlock };
}

export function toQuantity(value: bigint): string {
  if (value < 0n) {
    throw new FilterError('block quantities cannot be negative');
  }
  return `0x${value.toString(16)}`;
}

export function parseTopics(values: string[]): string[] {
  const seen = new Set<string>();
  for (const raw of values) {
    for (const part of raw.split(',')) {
      const topic = part.trim();
      if (topic === '') {
        continue;
      }
      if (!TOPIC_PATTERN.test(topic)) {
        throw new FilterError(`invalid topic: ${topic}`);
      }
      seen.add(topic);
    }
  }
  return [...seen];
}

export function parseAddress(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const address = value.trim();
  if (!ADDRESS_PATTERN.test(address)) {
    throw new FilterError(`invalid address: ${value}`);
  }
  return address;
}

export function buildFilters(window: BlockWindow, options: FilterOptions = {}): LogFilter[] {
  const chunkSize = options.chunkSize ?? 1000;
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new FilterError('chunk size must be a positive integer');
  }
  const topics = options.topics ?? [];
  const address = options.address;
  const filters: LogFilter[] = [];
  let start = window.fromBlock;
  const step = BigInt(chunkSize);

  while (start <= window.toBlock) {
    const candidate = start + step - 1n;
    const end = candidate < window.toBlock ? candidate : window.toBlock;
    const filter: LogFilter = {
      fromBlock: toQuantity(start),
      toBlock: toQuantity(end),
    };
    if (address !== undefined) {
      filter.address = address;
    }
    if (topics.length > 0) {
      filter.topics = topics;
    }
    filters.push(filter);
    if (end === window.toBlock) {
      break;
    }
    start = end + 1n;
  }

  return filters;
}
