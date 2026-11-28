import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PacientDetail as PacientDetailData } from '../../../../api/pacient';
import { mockKurz } from '../../../../test/mocks/kurz';
import { mockPacientDetail } from '../../../../test/mocks/pacient';
import { mockSerieListItem, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getCellTexts, getTableRows } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { PacientDetail } from './PacientDetail';

type DetailOverrides = Partial<React.ComponentProps<typeof PacientDetail>>;

describe('PacientDetail', () => {
  it('should show the name, the birth number and a link back to the list', async () => {
    renderDetail(
      mockPacientDetail({ fullName: 'Svoboda Petr', rodneCislo: '8001011234' })
    );

    expect(
      await screen.findByRole('heading', { name: 'Svoboda Petr', level: 2 })
    ).toBeVisible();
    expect(screen.getByText('RČ: 8001011234')).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Pacienti 1 z 2' })
    ).toHaveAttribute('href', '/pacienti');
  });

  it('should list the series with their dates in the Czech format and the workflow state', async () => {
    renderDetail(
      mockPacientDetail({
        serie: [
          mockSerieListItem({
            serieID: 5,
            name: 'C1',
            ctSimDatum: '2026-03-02',
            zahajeniDatum: '2026-03-20',
            workflow: mockWorkflow({ completedSteps: 3 }),
          }),
          mockSerieListItem({ serieID: 6, name: 'C2' }),
        ],
      })
    );

    const table = await screen.findByRole('grid', { name: 'Série' });

    expect(
      screen.getByRole('heading', { name: 'Série', level: 3 })
    ).toBeVisible();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual(['Kurzy', 'Série', 'CT Sim', 'Zahájení', 'Workflow']);
    expect(getTableRows(table).map(getCellTexts)).toEqual([
      ['', 'C1', '02.03.2026', '20.03.2026', '3/4'],
      ['', 'C2', '–', '–', '0/4'],
    ]);
  });

  it('should say the patient has no series', async () => {
    renderDetail(mockPacientDetail({ serie: [] }));

    expect(await screen.findByText('Žádné série')).toBeVisible();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('should link every series to its detail', async () => {
    renderDetail(
      mockPacientDetail({
        serie: [mockSerieListItem({ serieID: 5, name: 'C1' })],
      })
    );

    expect(
      await screen.findByRole('link', { name: 'Otevřít detail série C1' })
    ).toHaveAttribute('href', '/serie/5');
  });

  describe('courses of a series', () => {
    const serie = mockSerieListItem({ serieID: 5, name: 'C1' });

    it('should ask to show the courses of a collapsed series', async () => {
      const onToggleKurzy = vi.fn();
      renderDetail(mockPacientDetail({ serie: [serie] }), { onToggleKurzy });
      const toggle = await screen.findByRole('button', {
        name: 'Zobrazit kurzy série C1',
      });

      await userEvent.click(toggle);

      expect(onToggleKurzy).toHaveBeenCalledWith(serie);
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(
        screen.queryByRole('heading', { name: 'Kurzy série C1' })
      ).not.toBeInTheDocument();
    });

    it('should show the courses of the expanded series below the series', async () => {
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        expandedKurzy: [
          mockKurz({
            kurzID: 1,
            name: 'C1.1',
            technikaName: 'VMAT',
            urychlovacName: 'LU1',
            lokalitaName: 'Prostata',
            naplanovano: true,
            overeno: false,
          }),
          mockKurz({ kurzID: 2, name: 'C1.2' }),
        ],
      });

      const kurzy = await screen.findByRole('grid', { name: 'Kurzy série C1' });

      expect(
        screen.getByRole('heading', { name: 'Kurzy série C1', level: 4 })
      ).toBeVisible();
      expect(
        within(kurzy)
          .getAllByRole('columnheader')
          .map((header) => header.textContent)
      ).toEqual([
        'Název',
        'Technika',
        'Urychlovač',
        'Lokalita',
        'Naplánováno',
        'Ověřeno',
      ]);
      expect(getTableRows(kurzy).map(getCellTexts)).toEqual([
        ['C1.1', 'VMAT', 'LU1', 'Prostata', 'Ano', 'Ne'],
        ['C1.2', '–', '–', '–', 'Ne', 'Ne'],
      ]);
      expect(
        screen.getByRole('button', { name: 'Skrýt kurzy série C1' })
      ).toHaveAttribute('aria-expanded', 'true');
    });

    it('should ask to hide the courses of the expanded series', async () => {
      const onToggleKurzy = vi.fn();
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        expandedKurzy: [],
        onToggleKurzy,
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Skrýt kurzy série C1' })
      );

      expect(onToggleKurzy).toHaveBeenCalledWith(serie);
    });

    it('should say the expanded series has no courses', async () => {
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        expandedKurzy: [],
      });

      expect(await screen.findByText('Žádné kurzy')).toBeVisible();
    });

    it('should show that the courses are being loaded', async () => {
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        expandedKurzy: undefined,
      });

      expect(
        await screen.findByRole('status', { name: 'Načítání…' })
      ).toBeVisible();
    });

    it('should explain that the courses could not be loaded', async () => {
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        hasKurzyError: true,
      });

      expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
    });
  });

  it('should ask to create a series', async () => {
    const onCreateSerie = vi.fn();
    renderDetail(mockPacientDetail(), { onCreateSerie });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Nová série' })
    );

    expect(onCreateSerie).toHaveBeenCalledOnce();
  });

  it('should say who is editing the patient when the lock could not be taken', async () => {
    renderDetail(mockPacientDetail(), {
      lockFailure: { reason: 'heldByOther', holder: 'Novák Jan' },
    });

    expect(
      await screen.findByText('Pacienta právě upravuje Novák Jan.')
    ).toBeVisible();
  });

  it('should not allow creating a series while it is disabled', async () => {
    renderDetail(mockPacientDetail(), { isCreateSerieDisabled: true });

    expect(
      await screen.findByRole('button', { name: 'Nová série' })
    ).toBeDisabled();
  });

  it('should ask to close the detail', async () => {
    const onClose = vi.fn();
    renderDetail(mockPacientDetail(), { onClose });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zavřít detail' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });
});

function renderDetail(
  pacient: PacientDetailData,
  overrides: DetailOverrides = {}
): void {
  renderWithProviders(
    <PacientDetail
      pacient={pacient}
      expandedSerieId={undefined}
      expandedKurzy={undefined}
      hasKurzyError={false}
      lockFailure={undefined}
      isCreateSerieDisabled={false}
      onClose={vi.fn()}
      onCreateSerie={vi.fn()}
      onToggleKurzy={vi.fn()}
      {...overrides}
    />
  );
}
