export function dashboardPathForRole(role) {
  if (role === 'parent') return '/parent/dashboard';
  if (role === 'school_admin' || role === 'platform_admin') return '/admin/dashboard';
  if (role === 'student' || role === 'teacher') return '/app/dashboard';
  return '/login';
}

export function roleIdentityForUser(user) {
  const role = user?.role;
  const admin = role === 'platform_admin' || role === 'school_admin';
  const displayName = admin ? 'Admin' : user?.name || (role === 'parent' ? 'Parent' : 'Student');
  return {
    dashboardPath: dashboardPathForRole(role),
    displayName,
    welcome: `Welcome, ${displayName}`,
  };
}
