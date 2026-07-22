import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { runEnabledRituals, type RitualHandler } from './run';
import * as queries from './queries';
import type { RitualRecord, RitualRunRecord } from './queries';

// Mock the persistence layer — no real Supabase.
vi.mock('./queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./queries')>();
  return {
    ...actual,
    listRituals: vi.fn(),
    insertRitualRun: vi.fn(),
  };
});

const mockedListRituals = vi.mocked(queries.listRituals);
const mockedInsertRitualRun = vi.mocked(queries.insertRitualRun);

const supabase = {} as SupabaseClient;
const USER = 'user-1';

function ritual(overrides: Partial<RitualRecord> = {}): RitualRecord {
  return {
    id: crypto.randomUUID(),
    biz: '',
    type: 'repurpose-winners',
    enabled: true,
    config: {},
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  // insertRitualRun echoes back a record so runs are collected.
  mockedInsertRitualRun.mockImplementation(async (_c, _u, run) => ({
    id: crypto.randomUUID(),
    ritualType: run.ritualType,
    biz: run.biz,
    status: run.status,
    summary: run.summary ?? null,
    detail: run.detail ?? {},
    createdAt: new Date().toISOString(),
  }) as RitualRunRecord);
});

describe('runEnabledRituals', () => {
  it('inserts one run per enabled ritual', async () => {
    mockedListRituals.mockResolvedValue([ritual({ biz: 'vento' })]);
    const handler: RitualHandler = vi.fn(async () => ({
      status: 'ok' as const,
      summary: 'drafted',
      detail: {},
    }));

    const runs = await runEnabledRituals(supabase, USER, {
      handlers: { 'repurpose-winners': handler },
    });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ supabase, userId: USER, biz: 'vento' });
    expect(mockedInsertRitualRun).toHaveBeenCalledTimes(1);
    expect(runs).toHaveLength(1);
    expect(runs[0].status).toBe('ok');
  });

  it('skips disabled rituals', async () => {
    mockedListRituals.mockResolvedValue([ritual({ enabled: false })]);
    const handler: RitualHandler = vi.fn();

    const runs = await runEnabledRituals(supabase, USER, {
      handlers: { 'repurpose-winners': handler },
    });

    expect(handler).not.toHaveBeenCalled();
    expect(mockedInsertRitualRun).not.toHaveBeenCalled();
    expect(runs).toHaveLength(0);
  });

  it('records a noop when the handler finds nothing to do', async () => {
    mockedListRituals.mockResolvedValue([ritual()]);
    const handler: RitualHandler = vi.fn(async () => ({
      status: 'noop' as const,
      summary: 'no winner',
      detail: {},
    }));

    const runs = await runEnabledRituals(supabase, USER, {
      handlers: { 'repurpose-winners': handler },
    });

    expect(runs).toHaveLength(1);
    expect(runs[0].status).toBe('noop');
    expect(mockedInsertRitualRun).toHaveBeenCalledWith(
      supabase,
      USER,
      expect.objectContaining({ status: 'noop', ritualType: 'repurpose-winners' })
    );
  });

  it('records a failed run when the handler throws', async () => {
    mockedListRituals.mockResolvedValue([ritual()]);
    const handler: RitualHandler = vi.fn(async () => {
      throw new Error('boom');
    });

    const runs = await runEnabledRituals(supabase, USER, {
      handlers: { 'repurpose-winners': handler },
    });

    expect(runs).toHaveLength(1);
    expect(runs[0].status).toBe('failed');
  });

  it('skips unknown ritual types and types with no registered handler', async () => {
    mockedListRituals.mockResolvedValue([
      ritual({ type: 'made-up-type' }), // not in the registry — isRitualAvailable() is false
      ritual({ type: 'weekly-analytics' }), // in the registry, but no handler passed below
    ]);
    const handler: RitualHandler = vi.fn();

    const runs = await runEnabledRituals(supabase, USER, {
      handlers: { 'repurpose-winners': handler },
    });

    expect(handler).not.toHaveBeenCalled();
    expect(runs).toHaveLength(0);
  });

  it('runs a single requested type even if not persisted yet', async () => {
    mockedListRituals.mockResolvedValue([]);
    const handler: RitualHandler = vi.fn(async () => ({
      status: 'ok' as const,
      summary: 'drafted',
      detail: {},
    }));

    const runs = await runEnabledRituals(supabase, USER, {
      type: 'repurpose-winners',
      biz: 'vento',
      handlers: { 'repurpose-winners': handler },
    });

    expect(handler).toHaveBeenCalledWith({ supabase, userId: USER, biz: 'vento' });
    expect(runs).toHaveLength(1);
  });
});
