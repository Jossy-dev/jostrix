import { describe, expect, it } from 'vitest';
import { describeActor, describeAuditEvent } from './audit';

describe('describeAuditEvent', () => {
  it('explains plan changes and failures in words', () => {
    expect(
      describeAuditEvent({ action: 'admin.plan_changed', metadata: { from: 'free', to: 'fixed' } }),
    ).toEqual({ title: 'Plan changed', detail: 'Free to Fixed' });
    expect(
      describeAuditEvent({
        action: 'system.database_failed',
        metadata: { operation: 'DELETE_DATABASE' },
      }).title,
    ).toBe('Database deletion failed');
  });

  it('names what was created or renamed', () => {
    expect(describeAuditEvent({ action: 'project.renamed', metadata: { name: 'Shop' } })).toEqual({
      title: 'Project renamed',
      detail: 'Shop',
    });
  });

  it('keeps unknown events readable', () => {
    expect(describeAuditEvent({ action: 'team.member_invited', metadata: null })).toEqual({
      title: 'Member invited',
      detail: null,
    });
  });
});

describe('describeActor', () => {
  it('names the service, support, and people who left', () => {
    expect(describeActor({ type: 'system', name: null })).toBe('JoStrix');
    expect(describeActor({ type: 'support', name: null })).toBe('JoStrix support');
    expect(describeActor({ type: 'user', name: null })).toBe('Former member');
  });
});
