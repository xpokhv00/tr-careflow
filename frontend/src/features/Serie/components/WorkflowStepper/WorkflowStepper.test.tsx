import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Workflow } from '../../../../api/serie';
import { mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getText } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { WorkflowStepper } from './WorkflowStepper';

type StepperOverrides = Partial<React.ComponentProps<typeof WorkflowStepper>>;

describe('WorkflowStepper', () => {
  it('should list the four counted workflow stages in order', async () => {
    renderStepper(mockWorkflow());

    expect(
      (await screen.findAllByRole('heading')).map((title) => getText(title))
    ).toEqual(['Stažení', 'Zakreslení', 'Plánování', 'Zahájení']);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('should show who did each finished stage and when', async () => {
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

    const [stazeni, zakresleni, planovani] =
      await screen.findAllByRole('listitem');
    expect(
      within(stazeni!).getByText('Novák Jan · 03.03.2026 08:15')
    ).toBeVisible();
    expect(within(stazeni!).getByRole('img', { name: 'Hotovo' })).toBeVisible();
    expect(
      within(zakresleni!).getByText('Dvořák Karel · 04.03.2026 14:00')
    ).toBeVisible();
    expect(
      within(zakresleni!).getByRole('img', { name: 'Hotovo' })
    ).toBeVisible();
    expect(
      within(planovani!).getByRole('img', { name: 'Nedokončeno' })
    ).toBeVisible();
  });

  it('should show only the date of a stage whose time is not recorded', async () => {
    renderStepper(
      mockWorkflow({
        step4Zakresleni: { done: true, datum: '2026-03-05' },
        stepZahajeni: { done: true, datum: '2026-03-20' },
      })
    );

    const [, zakresleni, , zahajeni] = await screen.findAllByRole('listitem');
    expect(within(zakresleni!).getByText('05.03.2026')).toBeVisible();
    expect(within(zahajeni!).getByText('20.03.2026')).toBeVisible();
  });

  it('should show who recorded the treatment start and when', async () => {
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

    const [, , , zahajeni] = await screen.findAllByRole('listitem');
    expect(
      within(zahajeni!).getByText('Dvořák Karel · 20.03.2026 09:30')
    ).toBeVisible();
  });

  it('should flag the drawing and the planning that the workflow warns about as missing', async () => {
    renderStepper(mockWorkflow({ zakresleniChybi: true, planovatChybi: true }));

    const [stazeni, zakresleni, planovani] =
      await screen.findAllByRole('listitem');
    expect(
      within(stazeni!).queryByRole('img', { name: 'Chybí' })
    ).not.toBeInTheDocument();
    expect(
      within(zakresleni!).getByRole('img', { name: 'Chybí' })
    ).toBeVisible();
    expect(
      within(planovani!).getByRole('img', { name: 'Chybí' })
    ).toBeVisible();
  });

  it.each([
    [0, '0', '0/4 kroků'],
    [1, '25', '1/4 kroků'],
    [4, '100', '4/4 kroků'],
  ])(
    'should summarise %i finished stages as %s %% and "%s"',
    async (completedSteps, percentage, summary) => {
      renderStepper(mockWorkflow({ completedSteps }));

      expect(
        await screen.findByRole('progressbar', { name: 'Postup workflow' })
      ).toHaveAttribute('aria-valuenow', percentage);
      expect(screen.getByText(summary)).toBeVisible();
    }
  );

  describe('recording of the stages', () => {
    it('should offer no action when no stage can be recorded', async () => {
      renderStepper(mockWorkflow(), { recordableStages: [] });
      await screen.findAllByRole('listitem');

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('should offer the action of every stage that can be recorded under that stage', async () => {
      renderStepper(mockWorkflow(), {
        recordableStages: ['Stazeni', 'Zakresleni', 'Planovani', 'Zahajeni'],
      });

      expect(
        (await screen.findAllByRole('listitem')).map((step) =>
          getText(within(step).getByRole('button'))
        )
      ).toEqual([
        'Zaznamenat stažení',
        'Zaznamenat zakreslení',
        'Naplánovat',
        'Zaznamenat zahájení',
      ]);
    });

    it('should offer an action only under the stages that can be recorded', async () => {
      renderStepper(mockWorkflow(), { recordableStages: ['Zahajeni'] });

      const [stazeni, , , zahajeni] = await screen.findAllByRole('listitem');
      expect(within(stazeni!).queryByRole('button')).not.toBeInTheDocument();
      expect(
        within(zahajeni!).getByRole('button', { name: 'Zaznamenat zahájení' })
      ).toBeVisible();
    });

    it('should offer to plan again a series that is already planned', async () => {
      renderStepper(mockWorkflow({ step5Planovani: { done: true } }), {
        recordableStages: ['Planovani'],
      });

      expect(
        await screen.findByRole('button', { name: 'Přeplánovat' })
      ).toBeVisible();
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

        await userEvent.click(
          await screen.findByRole('button', { name: action })
        );

        expect(onRecord).toHaveBeenCalledWith(stage);
      }
    );

    it('should not allow recording while it is disabled', async () => {
      renderStepper(mockWorkflow(), {
        recordableStages: ['Stazeni', 'Zahajeni'],
        isRecordingDisabled: true,
      });

      expect(
        await screen.findByRole('button', { name: 'Zaznamenat stažení' })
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
