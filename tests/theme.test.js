const test = require('node:test');
const assert = require('node:assert/strict');
const { pickTheme, otherTheme } = require('../js/theme.js');

test('a saved choice wins over the computer setting', () => {
  assert.equal(pickTheme('light', false), 'light');
  assert.equal(pickTheme('dark', true), 'dark');
});

test('with no saved choice, the computer setting decides', () => {
  assert.equal(pickTheme(null, true), 'light');
  assert.equal(pickTheme(null, false), 'dark');
});

test('anything else in storage is ignored', () => {
  assert.equal(pickTheme('purple', true), 'light');
  assert.equal(pickTheme('', false), 'dark');
});

test('the button switches to the other theme', () => {
  assert.equal(otherTheme('light'), 'dark');
  assert.equal(otherTheme('dark'), 'light');
});
