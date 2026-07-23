#!/usr/bin/env node
import { parseArgs } from 'node:util';
import {
  buildFilters,
  FilterError,
  parseAddress,
  parseTopics,
  parseWindow,
} from './filter.ts';

const USAGE = 'Usage: evfilter <from>-<to> [options]\n\nOptions:\n  --chunk <n>       Maximum blocks per filter (default: 1000)\n  --topic <hex>     Topic filter; repeat or comma-separate\n  --address <hex>   Restrict to a 20-byte contract address\n  --pretty          Indent JSON output\n  -h, --help        Show this help\n';

function report(message: string): void {
  process.stderr.write(`evfilter: ${message}\n`);
}

function main(argv: string[]): number {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        chunk: { type: 'string', default: '1000' },
        topic: { type: 'string', multiple: true, default: [] },
        address: { type: 'string' },
        pretty: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });

    if (values.help) {
      process.stdout.write(USAGE);
      return 0;
    }
    if (positionals.length !== 1) {
      throw new FilterError('expected exactly one block window');
    }

    const chunkText = values.chunk as string;
    if (!/^[0-9]+$/.test(chunkText)) {
      throw new FilterError(`invalid chunk size: ${chunkText}`);
    }
    const chunkSize = Number.parseInt(chunkText, 10);
    const topics = parseTopics((values.topic as string[]) ?? []);
    const address = parseAddress(values.address as string | undefined);
    const window = parseWindow(positionals[0]);
    const filters = buildFilters(window, { chunkSize, topics, address });
    const indent = values.pretty ? 2 : 0;
    process.stdout.write(`${JSON.stringify(filters, null, indent)}\n`);
    return 0;
  } catch (error) {
    if (error instanceof FilterError) {
      report(error.message);
      return 2;
    }
    const message = error instanceof Error ? error.message : String(error);
    report(message);
    return 3;
  }
}

process.exitCode = main(process.argv.slice(2));
