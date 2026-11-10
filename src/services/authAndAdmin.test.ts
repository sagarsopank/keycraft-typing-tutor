import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAuthError, isValidEmail, validatePassword } from './authService';
import { buildDateRangeBounds } from './adminService';

test('auth validation enforces clean email and password requirements', () => {
  assert.equal(isValidEmail('learner@example.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail('user@'), false);

  assert.ok(validatePassword('short1')); // too short
  assert.ok(validatePassword('onlyletters')); // missing digit
  assert.ok(validatePassword('12345678')); // missing letter
  assert.equal(validatePassword('KeyCraft2026'), null);
});

test('formatAuthError translates technical auth errors into beginner-friendly guidance', () => {
  assert.match(
    formatAuthError({ message: 'Invalid login credentials' }),
    /Incorrect email or password/i
  );
  assert.match(
    formatAuthError({ message: 'Email not confirmed' }),
    /verify your email address/i
  );
  assert.match(
    formatAuthError({ message: 'User already registered' }),
    /already exists/i
  );
  assert.match(
    formatAuthError({
      code: 'over_email_send_rate_limit',
      message: 'email rate limit exceeded'
    }),
    /2 emails\/hour/i
  );
});

test('admin date range builder computes expected UTC date windows', () => {
  const custom = buildDateRangeBounds('custom', '2026-10-01', '2026-10-31');
  assert.equal(custom.startDate, '2026-10-01');
  assert.equal(custom.endDate, '2026-10-31');

  const r7 = buildDateRangeBounds('7d');
  assert.ok(Date.parse(r7.startDate) < Date.parse(r7.endDate));
  const diffDays = (Date.parse(r7.endDate) - Date.parse(r7.startDate)) / 86400000;
  assert.ok(diffDays >= 6 && diffDays < 7.5);
});
