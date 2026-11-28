import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UzivatelRole } from '../../../../api/session';
import {
  mockAcquirePacientEditLock,
  mockPacientEditLockRequests,
  mockPacientLockedBy,
  mockReleasePacientEditLock,
} from '../../../../test/mocks/pacientEditLock';
import {
  mockRecordSerieStage,
  mockSerieDetail,
  mockWorkflow,
} from '../../../../test/mocks/serie';
import { mockAuthSession, mockAuthUser } from '../../../../test/mocks/session';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getText } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { WorkflowStepperContainer } from './WorkflowStepperContainer';

type ContainerOptions = Parameters<typeof renderWithProviders>[1] & {
  role: UzivatelRole;
  serie?: ReturnType<typeof mockSerieDetail>;
  onRefresh?: React.ComponentProps<
    typeof WorkflowStepperContainer
  >['onRefresh'];
};

describe('WorkflowStepperContainer', () => {
  describe('actions offered to the signed-in user', () => {
    it('should offer the download, the planning and the treatment start to a physicist', async () => {
      renderContainer({ role: 'Fyzik' });

      expect(await findActions()).toEqual([
        'Zaznamenat stažení',
        'Naplánovat',
        'Zaznamenat zahájení',
      ]);
    });

    it('should offer the drawing and the treatment start to a doctor', async () => {
      renderContainer({ role: 'Lekar' });

      expect(await findActions()).toEqual([
        'Zaznamenat zakreslení',
        'Zaznamenat zahájení',
      ]);
    });

    it('should offer nothing for an archived series', async () => {
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ archivovano: true }),
      });
      await screen.findByRole('progressbar', { name: 'Postup workflow' });

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('when the user records a stage', () => {
    it('should lock the patient, record the stage and release the lock', async () => {
      const onRecord = vi.fn();
      const onRelease = vi.fn();
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockRecordSerieStage({
            serieId: 5,
            stage: 'Stazeni',
            onRequest: onRecord,
          }),
          mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zaznamenat stažení' })
      );

      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
      expect(onRecord).toHaveBeenCalledWith({ query: {}, body: {} });
      expect(
        screen.getByRole('button', { name: 'Zaznamenat stažení' })
      ).toBeEnabled();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('should show the message of the API when the role may not record the stage', async () => {
      renderContainer({
        role: 'Lekar',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [
          ...mockPacientEditLockRequests({ pacientId: 7 }),
          mockRecordSerieStage({
            serieId: 5,
            stage: 'Zakresleni',
            status: 403,
            errorBody: { error: 'Zakreslení může měnit pouze lékař.' },
          }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zaznamenat zakreslení' })
      );

      expect(
        await screen.findByText('Záznam kroku se nepodařilo uložit')
      ).toBeVisible();
      expect(
        screen.getByText('Zakreslení může měnit pouze lékař.')
      ).toBeVisible();
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Zaznamenat zakreslení' })
        ).toBeEnabled()
      );
    });

    it('should say who is editing the patient and record nothing when the patient is locked', async () => {
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [
          mockAcquirePacientEditLock({
            pacientId: 7,
            ...mockPacientLockedBy('Novák Jan'),
          }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zaznamenat stažení' })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Zaznamenat stažení' })
      ).toBeEnabled();
    });

    it('should say who took the lock over instead of repeating the refusal of the stage', async () => {
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockRecordSerieStage({
            serieId: 5,
            stage: 'Stazeni',
            ...mockPacientLockedBy('Horáková Eva'),
          }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zaznamenat stažení' })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Horáková Eva.')
      ).toBeVisible();
      expect(
        screen.queryByText('Záznam kroku se nepodařilo uložit')
      ).not.toBeInTheDocument();
    });
  });

  describe('when a physicist plans the series', () => {
    it('should ask for the time under the lock, record the planning and release the lock', async () => {
      const onRecord = vi.fn();
      const onRelease = vi.fn();
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7, name: 'C1' });
      const onRefresh = vi.fn().mockResolvedValue(serie);
      renderContainer({
        role: 'Fyzik',
        serie,
        onRefresh,
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockRecordSerieStage({
            serieId: 5,
            stage: 'Planovani',
            onRequest: onRecord,
          }),
          mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Naplánovat' })
      );
      const dialog = within(await screen.findByRole('dialog'));
      expect(dialog.getByRole('heading', { name: 'Naplánovat' })).toBeVisible();
      expect(onRefresh).toHaveBeenCalledOnce();
      await userEvent.type(
        dialog.getByLabelText('Datum plánování'),
        '10.03.2026'
      );
      await userEvent.type(dialog.getByLabelText('Čas plánování'), '07:00');
      await userEvent.click(dialog.getByRole('button', { name: 'Uložit' }));

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      );
      expect(onRecord).toHaveBeenCalledWith({
        query: {},
        body: { plannedAt: '2026-03-10T07:00:00' },
      });
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should offer the recorded planning of the refreshed series for a change', async () => {
      const planned = mockSerieDetail({
        serieID: 5,
        pacientID: 7,
        workflow: mockWorkflow({
          step5Planovani: { done: true, datumCas: '2026-03-10T07:00:00' },
        }),
      });
      renderContainer({
        role: 'Fyzik',
        serie: planned,
        onRefresh: vi.fn().mockResolvedValue(planned),
        mocks: [mockAcquirePacientEditLock({ pacientId: 7 })],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Přeplánovat' })
      );

      const dialog = within(await screen.findByRole('dialog'));
      expect(
        dialog.getByRole('heading', { name: 'Přeplánovat' })
      ).toBeVisible();
      expect(dialog.getByLabelText('Datum plánování')).toHaveValue(
        '10.03.2026'
      );
      expect(dialog.getByLabelText('Čas plánování')).toHaveValue('07:00');
    });

    it('should not allow recording another stage while the planning is open', async () => {
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [mockAcquirePacientEditLock({ pacientId: 7 })],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Naplánovat' })
      );
      await screen.findByRole('dialog');

      expect(
        screen.getByRole('button', { name: 'Zaznamenat stažení' })
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Zaznamenat zahájení' })
      ).toBeDisabled();
    });

    it('should release the lock and ask for nothing when the series cannot be refreshed', async () => {
      const onRelease = vi.fn();
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        onRefresh: vi.fn().mockResolvedValue(undefined),
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Naplánovat' })
      );

      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should release the lock when the user cancels', async () => {
      const onRelease = vi.fn();
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
        ],
      });
      await userEvent.click(
        await screen.findByRole('button', { name: 'Naplánovat' })
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit' })
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should keep the dialog open and show the message of the API when the planning is refused', async () => {
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockRecordSerieStage({
            serieId: 5,
            stage: 'Planovani',
            status: 400,
            errorBody: { error: 'Zadejte datum a čas plánování.' },
          }),
        ],
      });
      await userEvent.click(
        await screen.findByRole('button', { name: 'Naplánovat' })
      );
      const dialog = within(await screen.findByRole('dialog'));
      await userEvent.type(
        dialog.getByLabelText('Datum plánování'),
        '10.03.2026'
      );
      await userEvent.type(dialog.getByLabelText('Čas plánování'), '07:00');

      await userEvent.click(dialog.getByRole('button', { name: 'Uložit' }));

      expect(
        await dialog.findByText('Plánování se nepodařilo uložit')
      ).toBeVisible();
      expect(dialog.getByText('Zadejte datum a čas plánování.')).toBeVisible();
    });

    it('should stop the planning and say who is editing the patient when the lock is lost', async () => {
      renderContainer({
        role: 'Fyzik',
        serie: mockSerieDetail({ serieID: 5, pacientID: 7 }),
        mocks: [
          mockAcquirePacientEditLock({ pacientId: 7 }),
          mockRecordSerieStage({
            serieId: 5,
            stage: 'Planovani',
            ...mockPacientLockedBy('Horáková Eva'),
          }),
        ],
      });
      await userEvent.click(
        await screen.findByRole('button', { name: 'Naplánovat' })
      );
      const dialog = within(await screen.findByRole('dialog'));
      await userEvent.type(
        dialog.getByLabelText('Datum plánování'),
        '10.03.2026'
      );
      await userEvent.type(dialog.getByLabelText('Čas plánování'), '07:00');

      await userEvent.click(dialog.getByRole('button', { name: 'Uložit' }));

      expect(
        await screen.findByText('Pacienta právě upravuje Horáková Eva.')
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Naplánovat' })).toBeEnabled();
    });
  });
});

function renderContainer({
  role,
  serie = mockSerieDetail(),
  onRefresh = vi.fn().mockResolvedValue(serie),
  ...options
}: ContainerOptions): void {
  renderWithProviders(
    <WorkflowStepperContainer serie={serie} onRefresh={onRefresh} />,
    {
      session: mockAuthSession({ user: mockAuthUser({ role }) }),
      ...options,
    }
  );
}

async function findActions(): Promise<Array<string>> {
  return (await screen.findAllByRole('button')).map(getText);
}
