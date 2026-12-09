import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFilters, FilterError, parseBlockNumber, parseTopics, parseWindow } from '../src/filter.ts';

test('malformed block windows are rejected', () => {
  assert.throws(() => parseWindow('18000000-'), FilterError);
  assert.throws(() => parseWindow('0xzz'), FilterError);
});

test('block numbers must be decimal or hex', () => {
  assert.throws(() => parseBlockNumber('12.5'), FilterError);
  assert.throws(() => parseBlockNumber(''), FilterError);
});

test('empty topic entries are ignored', () => {
  assert.deepEqual(parseTopics(['', '0xaa,', '  ']), ['0xaa']);
});

test('oversized topics are rejected', () => {
  assert.throws(() => parseTopics([`0x${'a'.repeat(65)}`]), FilterError);
});

test('single-block window produces one filter', () => {
  const filters = buildFilters(parseWindow('0x10'), { chunkSize: 10 });
  assert.deepEqual(filters, [{ fromBlock: '0x10', toBlock: '0x10' }]);
});
