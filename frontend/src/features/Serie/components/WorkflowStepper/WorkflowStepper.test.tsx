import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { WorkflowStepper } from './WorkflowStepper';

describe('WorkflowStepper', () => {
  it('should list the five workflow steps in order', () => {
    renderWithProviders(<WorkflowStepper workflow={mockWorkflow()} />);

    expect(
      screen.getAllByRole('listitem').map((step) => step.textContent)
    ).toEqual([
      expect.stringContaining('CT Sim'),
      expect.stringContaining('Stažení'),
      expect.stringContaining('Konturace'),
      expect.stringContaining('Zakreslení'),
      expect.stringContaining('Plánování'),
    ]);
  });

  it('should show when or by whom each finished step was done', () => {
    renderWithProviders(
      <WorkflowStepper
        workflow={mockWorkflow({
          step1CtSim: { done: true, datum: '2026-03-02' },
          step2Stazeni: {
            done: true,
            uzivatel: { uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' },
            datumCas: '2026-03-03T08:15:00',
          },
          completedSteps: 2,
        })}
      />
    );

    const [ctSim, stazeni, konturace] = screen.getAllByRole('listitem');
    expect(within(ctSim!).getByText('02.03.2026')).toBeVisible();
    expect(within(ctSim!).getByText('Hotovo')).toBeInTheDocument();
    expect(within(stazeni!).getByText('Novák Jan')).toBeVisible();
    expect(within(stazeni!).getByText('Hotovo')).toBeInTheDocument();
    expect(within(konturace!).getByText('Aktuální krok')).toBeInTheDocument();
  });

  it('should flag a step that is overdue as missing', () => {
    renderWithProviders(
      <WorkflowStepper
        workflow={mockWorkflow({ zakresleniChybi: true, planovatChybi: true })}
      />
    );

    const [, , , zakresleni, planovani] = screen.getAllByRole('listitem');
    expect(within(zakresleni!).getByText('Chybí')).toBeInTheDocument();
    expect(within(planovani!).getByText('Chybí')).toBeInTheDocument();
  });

  it.each([
    [0, '0/5 kroků'],
    [3, '3/5 kroků'],
    [5, '5/5 kroků'],
  ])(
    'should summarise %i finished steps as "%s"',
    (completedSteps, summary) => {
      renderWithProviders(
        <WorkflowStepper workflow={mockWorkflow({ completedSteps })} />
      );

      expect(
        screen.getByRole('progressbar', { name: 'Postup workflow' })
      ).toHaveAttribute('aria-valuenow', String(completedSteps));
      expect(screen.getByText(summary)).toBeVisible();
    }
  );
});
