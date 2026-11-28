import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PacientDetail as PacientDetailData } from '../../../../api/pacient';
import { mockKurz } from '../../../../test/mocks/kurz';
import { mockPacientDetail } from '../../../../test/mocks/pacient';
import { mockSerieListItem, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PacientDetail } from './PacientDetail';

type DetailOverrides = Partial<React.ComponentProps<typeof PacientDetail>>;

describe('PacientDetail', () => {
  it('should show the name, the birth number and a link back to the list', () => {
    renderDetail(
      mockPacientDetail({ fullName: 'Svoboda Petr', rodneCislo: '8001011234' })
    );

    expect(
      screen.getByRole('heading', { name: 'Svoboda Petr', level: 3 })
    ).toBeVisible();
    expect(screen.getByText('RČ: 8001011234')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Pacienti' })).toHaveAttribute(
      'href',
      '/pacienti'
    );
  });

  it('should list the series with their dates in the Czech format and the workflow state', () => {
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

    expect(
      screen.getByRole('heading', { name: 'Série', level: 4 })
    ).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      '',
      expect.stringContaining('Série'),
      expect.stringContaining('CT Sim'),
      expect.stringContaining('Zahájení'),
      expect.stringContaining('Workflow'),
    ]);
    expect(getCells('C1')).toEqual([
      '',
      'C1',
      '02.03.2026',
      '20.03.2026',
      '3/4',
    ]);
    expect(getCells('C2')).toEqual(['', 'C2', '–', '–', '0/4']);
  });

  it('should say the patient has no series', () => {
    renderDetail(mockPacientDetail({ serie: [] }));

    expect(screen.getByText('Žádné série')).toBeVisible();
  });

  it('should link every series to its detail', () => {
    renderDetail(
      mockPacientDetail({
        serie: [mockSerieListItem({ serieID: 5, name: 'C1' })],
      })
    );

    expect(
      screen.getByRole('link', { name: 'Otevřít detail série C1' })
    ).toHaveAttribute('href', '/serie/5');
  });

  describe('courses of a series', () => {
    const serie = mockSerieListItem({ serieID: 5, name: 'C1' });

    it('should ask to show the courses of a collapsed series', async () => {
      const onToggleKurzy = vi.fn();
      renderDetail(mockPacientDetail({ serie: [serie] }), { onToggleKurzy });

      await userEvent.click(
        screen.getByRole('button', { name: 'Zobrazit kurzy série C1' })
      );

      expect(onToggleKurzy).toHaveBeenCalledWith(serie);
      expect(
        screen.queryByRole('table', { name: 'Kurzy série C1' })
      ).not.toBeInTheDocument();
    });

    it('should show the courses of the expanded series', () => {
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

      const kurzy = screen.getByRole('table', { name: 'Kurzy série C1' });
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
      expect(
        within(kurzy)
          .getAllByRole('row')
          .slice(1)
          .map((row) => row.textContent)
      ).toEqual(['C1.1VMATLU1ProstataAnoNe', 'C1.2–––NeNe']);
      expect(
        screen.getByRole('button', { name: 'Skrýt kurzy série C1' })
      ).toHaveAttribute('aria-expanded', 'true');
    });

    it('should say the expanded series has no courses', () => {
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        expandedKurzy: [],
      });

      expect(screen.getByText('Žádné kurzy')).toBeVisible();
    });

    it('should show that the courses are being loaded', () => {
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        expandedKurzy: undefined,
      });

      expect(screen.getByLabelText('Načítání…')).toBeVisible();
    });

    it('should explain that the courses could not be loaded', () => {
      renderDetail(mockPacientDetail({ serie: [serie] }), {
        expandedSerieId: 5,
        hasKurzyError: true,
      });

      expect(screen.getByText('Chyba při načítání dat')).toBeVisible();
    });
  });

  it('should ask to create a series', async () => {
    const onCreateSerie = vi.fn();
    renderDetail(mockPacientDetail(), { onCreateSerie });

    await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));

    expect(onCreateSerie).toHaveBeenCalledOnce();
  });

  it('should say who is editing the patient when the lock could not be taken', () => {
    renderDetail(mockPacientDetail(), {
      lockFailure: { reason: 'heldByOther', holder: 'Novák Jan' },
    });

    expect(
      screen.getByText('Pacienta právě upravuje Novák Jan.')
    ).toBeVisible();
  });

  it('should not allow creating a series while it is disabled', () => {
    renderDetail(mockPacientDetail(), { isCreateSerieDisabled: true });

    expect(screen.getByRole('button', { name: 'Nová série' })).toBeDisabled();
  });

  it('should ask to close the detail', async () => {
    const onClose = vi.fn();
    renderDetail(mockPacientDetail(), { onClose });

    await userEvent.click(
      screen.getByRole('button', { name: 'Zavřít detail' })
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

function getCells(serieName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(serieName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
