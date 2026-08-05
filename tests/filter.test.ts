import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFilters,
  FilterError,
  parseAddress,
  parseBlockNumber,
  parseTopics,
  parseWindow,
  toQuantity,
} from '../src/filter.ts';

test('parses decimal and hex block numbers', () => {
  assert.equal(parseBlockNumber('18000000'), 18000000n);
  assert.equal(parseBlockNumber('0x112a880'), 18000000n);
});

test('single block windows stay inclusive', () => {
  const window = parseWindow('18000000');
  assert.equal(window.fromBlock, window.toBlock);
  assert.equal(toQuantity(window.toBlock), '0x112a880');
});

test('reversed windows are rejected', () => {
  assert.throws(() => parseWindow('18001000-18000000'), FilterError);
});

test('chunks cover an inclusive range', () => {
  const filters = buildFilters(parseWindow('18000000-18001000'), { chunkSize: 500 });
  assert.equal(filters.length, 3);
  assert.deepEqual(filters.map((filter) => [filter.fromBlock, filter.toBlock]), [
    ['0x112a880', '0x112aa73'],
    ['0x112aa74', '0x112ac67'],
    ['0x112ac68', '0x112ac68'],
  ]);
});

test('copies address and topics into each filter', () => {
  const filters = buildFilters(parseWindow('10-11'), {
    chunkSize: 1,
    address: '0x0000000000000000000000000000000000000001',
    topics: ['0xdd', '0xbeef'],
  });
  assert.equal(filters.length, 2);
  assert.equal(filters[0].address, '0x0000000000000000000000000000000000000001');
  assert.deepEqual(filters[1].topics, ['0xdd', '0xbeef']);
});

test('topics are trimmed, split, and deduplicated', () => {
  assert.deepEqual(parseTopics(['0xdd, 0xbeef', '0xdd']), ['0xdd', '0xbeef']);
});

test('invalid topics and addresses are rejected', () => {
  assert.throws(() => parseTopics(['not-hex']), FilterError);
  assert.throws(() => parseAddress('0x1234'), FilterError);
});

test('chunk size must be positive', () => {
  assert.throws(() => buildFilters(parseWindow('1-2'), { chunkSize: 0 }), FilterError);
});
