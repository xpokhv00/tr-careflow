import { describe, expect, it } from 'vitest';
import { mockWorkflow } from '../../../test/mocks/serie';
import { getOvsUrgency } from './getOvsUrgency';

describe('getOvsUrgency', () => {
  const today = new Date(2026, 2, 9);

  it.each([
    ['2026-03-08', 'overdue'],
    ['2026-03-09', 'urgent'],
    ['2026-03-11', 'urgent'],
    ['2026-03-12', 'none'],
  ] as const)(
    'should rate an unfinished series with OVS on %s as "%s"',
    (ovs, urgency) => {
      expect(getOvsUrgency({ ovs, workflow: mockWorkflow() }, today)).toBe(
        urgency
      );
    }
  );

  it('should not rate a series whose workflow is finished', () => {
    const workflow = mockWorkflow({ completedSteps: 5, totalSteps: 5 });

    expect(getOvsUrgency({ ovs: '2026-03-01', workflow }, today)).toBe('none');
  });

  it('should not rate a series without an OVS date', () => {
    expect(
      getOvsUrgency({ ovs: undefined, workflow: mockWorkflow() }, today)
    ).toBe('none');
  });
});
