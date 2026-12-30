import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardPathForRole, roleIdentityForUser } from '../src/utils/roleNavigation.js';

test('student identity resolves only to the student dashboard', () => {
  assert.equal(dashboardPathForRole('student'), '/app/dashboard');
});

test('parent identity resolves only to the parent dashboard', () => {
  assert.equal(dashboardPathForRole('parent'), '/parent/dashboard');
});

test('both authenticated administrator roles resolve only to the admin dashboard', () => {
  assert.equal(dashboardPathForRole('platform_admin'), '/admin/dashboard');
  assert.equal(dashboardPathForRole('school_admin'), '/admin/dashboard');
});

test('unknown roles cannot enter a role dashboard', () => {
  assert.equal(dashboardPathForRole('unknown'), '/login');
});

test('role-specific welcome and profile labels come from authenticated identity', () => {
  assert.deepEqual(roleIdentityForUser({ role: 'platform_admin', name: 'Private Admin Name' }), { dashboardPath: '/admin/dashboard', displayName: 'Admin', welcome: 'Welcome, Admin' });
  assert.equal(roleIdentityForUser({ role: 'student', name: 'Mira Rao' }).welcome, 'Welcome, Mira Rao');
  assert.equal(roleIdentityForUser({ role: 'parent', name: 'Anita Rao' }).displayName, 'Anita Rao');
});
