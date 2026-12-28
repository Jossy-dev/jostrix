import { describe, expect, it } from 'vitest';
import { buildAclFile, buildServerConfig, deriveAgentPassword } from './runtime-config.js';

describe('runtime configuration', () => {
  it('never writes passwords in plain text', () => {
    const acl = buildAclFile('customer-password', 'agent-password');
    expect(acl).not.toContain('customer-password');
    expect(acl).not.toContain('agent-password');
  });

  it('removes administrative commands from customers', () => {
    const [customer] = buildAclFile('customer-password', 'agent-password').split('\n');
    expect(customer).toContain('-@admin -@dangerous');
  });

  it('derives a different agent password for every database', () => {
    expect(deriveAgentPassword('secret', 'a')).not.toBe(deriveAgentPassword('secret', 'b'));
    expect(deriveAgentPassword('secret', 'a')).toBe(deriveAgentPassword('secret', 'a'));
  });

  it('opens a TLS port only when TLS is enabled', () => {
    expect(buildServerConfig({ memoryMb: 64, tlsEnabled: false })).not.toContain('tls-port');
    expect(buildServerConfig({ memoryMb: 64, tlsEnabled: true })).toContain('tls-port 6380');
  });
});
