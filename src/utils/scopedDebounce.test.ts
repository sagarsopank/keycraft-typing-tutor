import test from 'node:test';
import assert from 'node:assert/strict';
import { ScopedDebounce } from './scopedDebounce';

const fail = (error: unknown) => { throw error; };

test('a pending account write never executes after logout or a switch to another account', (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  let scope: string | null = 'account-a';
  const writes: string[] = [];
  const scheduler = new ScopedDebounce(() => scope);
  scheduler.schedule(scope, () => { writes.push('a'); }, fail);
  scope = null;
  context.mock.timers.tick(350);
  assert.equal(writes.join(','), '');
  scope = 'account-a';
  scheduler.schedule(scope, () => { writes.push('a'); }, fail);
  scope = 'account-b';
  context.mock.timers.tick(350);
  assert.equal(writes.join(','), '');
  scheduler.schedule(scope, () => { writes.push('b'); }, fail);
  context.mock.timers.tick(350);
  assert.deepEqual(writes, ['b']);
});

test('debouncing keeps the latest task and cancellation prevents work on unmount', (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const scheduler = new ScopedDebounce(() => 'a');
  const writes: number[] = [];
  scheduler.schedule('a', () => { writes.push(1); }, fail);
  scheduler.schedule('a', () => { writes.push(2); }, fail);
  context.mock.timers.tick(350);
  assert.deepEqual(writes, [2]);
  scheduler.schedule('a', () => { writes.push(3); }, fail);
  scheduler.cancel();
  context.mock.timers.tick(350);
  assert.deepEqual(writes, [2]);
});
