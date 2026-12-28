import sensible from '@fastify/sensible';
import Fastify from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const project = vi.hoisted(() => ({ findFirst: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() }));
const auditRequest = vi.hoisted(() => vi.fn());
vi.mock('@jostrix/db', () => ({ prisma: { project } }));
vi.mock('../../lib/audit.js', () => ({ auditRequest }));

const { projectRoutes } = await import('./routes.js');

async function call(method: 'PATCH' | 'DELETE', payload?: object) {
  const app = Fastify();
  await app.register(sensible);
  app.decorateRequest('authorize', () => ({ organizationId: 'org_1' }) as never);
  await app.register(projectRoutes);
  return app.inject({ method, url: '/projects/project_1', ...(payload ? { payload } : {}) });
}

const lastYear = new Date('2020-01-01T00:00:00.000Z');

describe('project changes', () => {
  beforeEach(() => vi.resetAllMocks());

  it('renames only a project of the same workspace', async () => {
    project.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    expect((await call('PATCH', { name: '  Checkout  ' })).json()).toEqual({ id: 'project_1', name: 'Checkout' });
    expect(project.updateMany).toHaveBeenCalledWith({
      where: { id: 'project_1', organizationId: 'org_1' },
      data: { name: 'Checkout' },
    });
    expect((await call('PATCH', { name: 'Checkout' })).statusCode).toBe(404);
    expect(auditRequest).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['has a database', { deletedAt: null, usagePeriodStart: lastYear }],
    ['had a database this month', { deletedAt: new Date(), usagePeriodStart: new Date() }],
  ])('keeps a project that %s', async (_name, database) => {
    project.findFirst.mockResolvedValue({ name: 'Checkout', databases: [database] });
    expect((await call('DELETE')).statusCode).toBe(409);
    expect(project.deleteMany).not.toHaveBeenCalled();
  });

  it('deletes an empty project, unless a database is created in the meantime', async () => {
    project.findFirst.mockResolvedValue({
      name: 'Checkout',
      databases: [{ deletedAt: lastYear, usagePeriodStart: lastYear }],
    });
    project.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    expect((await call('DELETE')).statusCode).toBe(204);
    expect((await call('DELETE')).statusCode).toBe(409);
    expect(auditRequest).toHaveBeenCalledTimes(1);
  });
});
