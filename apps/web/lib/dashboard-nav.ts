export function isDashboardNavActive(pathname: string, href: string) {
  if (href === '/app') {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getDashboardRouteMeta(pathname: string) {
  if (pathname === '/app') {
    return {
      eyebrow: 'Control Plane',
      title: 'Overview',
      description: 'See how many projects are live, what Redis is doing, and where to start a new setup.',
    };
  }

  if (pathname === '/app/projects' || pathname.startsWith('/app/projects/')) {
    return {
      eyebrow: 'Workspace',
      title: pathname === '/app/projects' ? 'Projects' : 'Project detail',
      description: 'Create a project, let JoStrix issue the first Redis setup, and keep the connection details in one place.',
    };
  }

  if (pathname === '/app/databases' || pathname.startsWith('/app/databases/')) {
    return {
      eyebrow: 'Runtime',
      title: pathname === '/app/databases' ? 'Databases' : 'Database detail',
      description: 'Inspect the individual Redis runtimes that sit underneath each project.',
    };
  }

  if (pathname === '/app/usage') {
    return {
      eyebrow: 'Metering',
      title: 'Usage',
      description: 'Understand command volume, latency, bandwidth, and storage before they become surprises.',
    };
  }

  if (pathname === '/app/billing') {
    return {
      eyebrow: 'Revenue',
      title: 'Billing',
      description: 'Keep plans, projected spend, and usage-based growth visible while the product scales.',
    };
  }

  if (pathname === '/app/api-keys') {
    return {
      eyebrow: 'Access',
      title: 'API keys',
      description: 'Issue control-plane credentials for automation without losing sight of scope or provenance.',
    };
  }

  if (pathname === '/app/team') {
    return {
      eyebrow: 'Organization',
      title: 'Team',
      description: 'Manage collaborators, roles, and the operating context around every database in the organization.',
    };
  }

  if (pathname === '/app/settings') {
    return {
      eyebrow: 'Configuration',
      title: 'Settings',
      description: 'Adjust organization-wide defaults and the operational posture of the control plane.',
    };
  }

  if (pathname === '/app/audit-logs') {
    return {
      eyebrow: 'Compliance',
      title: 'Audit logs',
      description: 'Review security-sensitive actions, credential changes, and provisioning events over time.',
    };
  }

  return {
    eyebrow: 'JoStrix',
    title: 'Dashboard',
    description: 'Managed Redis with a project-first setup flow and clear connection details.',
  };
}
