import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Workflow } from '../../../../api/serie';
import { mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { WorkflowStepper } from './WorkflowStepper';

type StepperOverrides = Partial<React.ComponentProps<typeof WorkflowStepper>>;

describe('WorkflowStepper', () => {
  it('should list the four counted workflow stages in order', () => {
    renderStepper(mockWorkflow());

    expect(
      screen.getAllByRole('listitem').map((step) => step.textContent)
    ).toEqual([
      expect.stringContaining('Stažení'),
      expect.stringContaining('Zakreslení'),
      expect.stringContaining('Plánování'),
      expect.stringContaining('Zahájení'),
    ]);
  });

  it('should show who did each finished stage and when', () => {
    renderStepper(
      mockWorkflow({
        step2Stazeni: {
          done: true,
          uzivatel: { uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' },
          datumCas: '2026-03-03T08:15:00',
        },
        step3Konturace: {
          done: true,
          uzivatel: { uzivatelID: 2, fullName: 'Dvořák Karel', role: 'Lekar' },
          datumCas: '2026-03-04T14:00:00',
        },
        step4Zakresleni: { done: true, datum: '2026-03-04' },
        completedSteps: 2,
      })
    );

    const [stazeni, zakresleni, planovani] = screen.getAllByRole('listitem');
    expect(
      within(stazeni!).getByText('Novák Jan · 03.03.2026 08:15')
    ).toBeVisible();
    expect(within(stazeni!).getByText('Hotovo')).toBeInTheDocument();
    expect(
      within(zakresleni!).getByText('Dvořák Karel · 04.03.2026 14:00')
    ).toBeVisible();
    expect(within(zakresleni!).getByText('Hotovo')).toBeInTheDocument();
    expect(within(planovani!).getByText('Aktuální krok')).toBeInTheDocument();
  });

  it('should show only the date of a stage whose time is not recorded', () => {
    renderStepper(
      mockWorkflow({
        step4Zakresleni: { done: true, datum: '2026-03-05' },
        stepZahajeni: { done: true, datum: '2026-03-20' },
      })
    );

    const [, zakresleni, , zahajeni] = screen.getAllByRole('listitem');
    expect(within(zakresleni!).getByText('05.03.2026')).toBeVisible();
    expect(within(zahajeni!).getByText('20.03.2026')).toBeVisible();
  });

  it('should show who recorded the treatment start and when', () => {
    renderStepper(
      mockWorkflow({
        stepZahajeni: {
          done: true,
          datum: '2026-03-20',
          uzivatel: { uzivatelID: 2, fullName: 'Dvořák Karel', role: 'Lekar' },
          datumCas: '2026-03-20T09:30:00',
        },
      })
    );

    const [, , , zahajeni] = screen.getAllByRole('listitem');
    expect(
      within(zahajeni!).getByText('Dvořák Karel · 20.03.2026 09:30')
    ).toBeVisible();
  });

  it('should flag the drawing and the planning that the workflow warns about as missing', () => {
    renderStepper(mockWorkflow({ zakresleniChybi: true, planovatChybi: true }));

    const [stazeni, zakresleni, planovani] = screen.getAllByRole('listitem');
    expect(within(stazeni!).queryByText('Chybí')).not.toBeInTheDocument();
    expect(within(zakresleni!).getByText('Chybí')).toBeInTheDocument();
    expect(within(planovani!).getByText('Chybí')).toBeInTheDocument();
  });

  it.each([
    [0, '0/4 kroků'],
    [1, '1/4 kroků'],
    [4, '4/4 kroků'],
  ])(
    'should summarise %i finished stages as "%s"',
    (completedSteps, summary) => {
      renderStepper(mockWorkflow({ completedSteps }));

      expect(
        screen.getByRole('progressbar', { name: 'Postup workflow' })
      ).toHaveAttribute('aria-valuenow', String(completedSteps));
      expect(screen.getByText(summary)).toBeVisible();
    }
  );

  describe('recording of the stages', () => {
    it('should offer no action when no stage can be recorded', () => {
      renderStepper(mockWorkflow(), { recordableStages: [] });

      expect(
        screen.queryByRole('group', { name: 'Záznam kroků workflow' })
      ).not.toBeInTheDocument();
    });

    it('should offer an action for every stage that can be recorded', () => {
      renderStepper(mockWorkflow(), {
        recordableStages: ['Stazeni', 'Zakresleni', 'Planovani', 'Zahajeni'],
      });

      expect(
        within(screen.getByRole('group', { name: 'Záznam kroků workflow' }))
          .getAllByRole('button')
          .map((button) => button.textContent)
      ).toEqual([
        'Zaznamenat stažení',
        'Zaznamenat zakreslení',
        'Naplánovat',
        'Zaznamenat zahájení',
      ]);
    });

    it('should offer to plan again a series that is already planned', () => {
      renderStepper(mockWorkflow({ step5Planovani: { done: true } }), {
        recordableStages: ['Planovani'],
      });

      expect(screen.getByRole('button', { name: 'Přeplánovat' })).toBeVisible();
    });

    it.each([
      ['Zaznamenat stažení', 'Stazeni'],
      ['Zaznamenat zakreslení', 'Zakresleni'],
      ['Naplánovat', 'Planovani'],
      ['Zaznamenat zahájení', 'Zahajeni'],
    ] as const)(
      'should ask to record the stage of the action "%s"',
      async (action, stage) => {
        const onRecord = vi.fn();
        renderStepper(mockWorkflow(), {
          recordableStages: ['Stazeni', 'Zakresleni', 'Planovani', 'Zahajeni'],
          onRecord,
        });

        await userEvent.click(screen.getByRole('button', { name: action }));

        expect(onRecord).toHaveBeenCalledWith(stage);
      }
    );

    it('should not allow recording while it is disabled', () => {
      renderStepper(mockWorkflow(), {
        recordableStages: ['Stazeni', 'Zahajeni'],
        isRecordingDisabled: true,
      });

      expect(
        screen.getByRole('button', { name: 'Zaznamenat stažení' })
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Zaznamenat zahájení' })
      ).toBeDisabled();
    });
  });
});

function renderStepper(
  workflow: Workflow,
  overrides: StepperOverrides = {}
): void {
  renderWithProviders(
    <WorkflowStepper
      workflow={workflow}
      recordableStages={[]}
      isRecordingDisabled={false}
      onRecord={vi.fn()}
      {...overrides}
    />
  );
}
