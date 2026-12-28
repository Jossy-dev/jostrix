import { describe, expect, it } from 'vitest';
import { parseRuntimeStats } from './info-parser.js';

const info = [
  '# Server',
  'run_id:abc123',
  '# Memory',
  'used_memory_dataset:2048',
  '# Stats',
  'total_net_input_bytes:1000',
  'total_net_output_bytes:8500',
  'total_net_repl_input_bytes:0',
  'total_net_repl_output_bytes:8000',
  '# Commandstats',
  'cmdstat_get:calls=30,usec=300,usec_per_call=10.00,rejected_calls=0,failed_calls=0',
  'cmdstat_set:calls=10,usec=200,usec_per_call=20.00,rejected_calls=0,failed_calls=0',
  'cmdstat_info:calls=99,usec=9999,usec_per_call=101.00,rejected_calls=0,failed_calls=0',
  'cmdstat_client|setinfo:calls=7,usec=7,usec_per_call=1.00,rejected_calls=0,failed_calls=0',
  'cmdstat_sync:calls=1,usec=28,usec_per_call=28.00,rejected_calls=0,failed_calls=0',
  'cmdstat_replconf:calls=2,usec=2,usec_per_call=1.00,rejected_calls=0,failed_calls=0',
  '# Latencystats',
  'latency_percentiles_usec_get:p95=20.000,p99=40.000',
  'latency_percentiles_usec_set:p95=60.000,p99=80.000',
  '# Keyspace',
  'db0:keys=1,expires=0,avg_ttl=0',
].join('\r\n');

describe('parseRuntimeStats', () => {
  it('counts customer traffic and ignores housekeeping and backups', () => {
    const stats = parseRuntimeStats(info);
    expect(stats).toMatchObject({ runId: 'abc123', commands: 40, busyMicros: 500, networkBytes: 1500 });
  });

  it('weights latency percentiles by call volume', () => {
    const stats = parseRuntimeStats(info);
    expect(stats.p95LatencyMs).toBeCloseTo(0.03);
    expect(stats.p99LatencyMs).toBeCloseTo(0.05);
  });

  it('reports no storage for an empty database', () => {
    expect(parseRuntimeStats(info).usedMemoryBytes).toBe(2048);
    expect(parseRuntimeStats(info.replace(/db0:.*/, '')).usedMemoryBytes).toBe(0);
  });
});
