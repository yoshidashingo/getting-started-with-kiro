import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNotifier } from './notification.mjs';

const change = {
  task: 'T1', event: 'E1', previous: 'A', assignee: 'B',
  dueChanged: true, approved: true,
};

function fixture() {
  const outbox = [];
  return { outbox, notify: createNotifier(to => outbox.push(to)) };
}

test('N1 v2: 期限と担当の同時変更では新担当だけに送る', () => {
  const { outbox, notify } = fixture();
  notify(change);
  assert.deepEqual(outbox, ['B']);
});

test('N2: 未承認、担当者なし、期限変更なしでは送らない', () => {
  const { outbox, notify } = fixture();
  notify({ ...change, approved: false });
  notify({ ...change, assignee: null });
  notify({ ...change, dueChanged: false });
  assert.deepEqual(outbox, []);
  notify(change);
  assert.deepEqual(outbox, ['B']);
});

test('N3: 同じ通知の再送だけを抑止する', () => {
  const { outbox, notify } = fixture();
  notify(change);
  notify(change);
  assert.deepEqual(outbox, ['B']);
  notify({ ...change, event: 'E2' });
  notify({ ...change, task: 'T2' });
  assert.deepEqual(outbox, ['B', 'B', 'B']);
});
