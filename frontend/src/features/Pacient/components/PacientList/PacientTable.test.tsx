import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SerieListItem } from '../../../../api/serie';
import { mockSerieListItem, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PacientTable } from './PacientTable';

type TableOverrides = Partial<React.ComponentProps<typeof PacientTable>>;

describe('PacientTable', () => {
  it('should show the title, the total number of records and every column', () => {
    renderTable([mockSerieListItem()], { totalCount: 42 });

    expect(screen.getByRole('heading', { name: 'Pacienti' })).toBeVisible();
    expect(screen.getByText('42 záznamů')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      expect.stringContaining('RČ'),
      expect.stringContaining('Příjmení'),
      expect.stringContaining('Jméno'),
      expect.stringContaining('Série'),
      expect.stringContaining('Staženo'),
      expect.stringContaining('Plánující lékař'),
      expect.stringContaining('Simulace'),
      expect.stringContaining('Zahájení'),
      expect.stringContaining('Zakreslení'),
      expect.stringContaining('Plánuje'),
      expect.stringContaining('Stav'),
      'Akce',
    ]);
  });

  it('should show the patient, the workers and the dates of a series in the Czech format', () => {
    renderTable([
      mockSerieListItem({
        rodneCislo: '8001011234',
        pacientFullName: 'Svoboda Petr',
        name: 'C1',
        ctSimDatum: '2026-03-02',
        zahajeniDatum: '2026-03-20',
        zakresleniDatum: '2026-03-05',
        workflow: mockWorkflow({
          step2Stazeni: {
            done: true,
            uzivatel: { uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' },
          },
          step3Konturace: {
            done: true,
            uzivatel: {
              uzivatelID: 2,
              fullName: 'Dvořák Karel',
              role: 'Lekar',
            },
          },
          step5Planovani: {
            done: true,
            uzivatel: { uzivatelID: 4, fullName: 'Malá Jana', role: 'Fyzik' },
          },
        }),
      }),
    ]);

    expect(getCells('Svoboda').slice(0, 11)).toEqual([
      '8001011234',
      'Svoboda',
      'Petr',
      'C1',
      'Novák Jan',
      'Dvořák Karel',
      '02.03.2026',
      '20.03.2026',
      '05.03.2026',
      'Malá Jana',
      'Aktivní',
    ]);
  });

  it('should show a dash for every value a series does not have yet', () => {
    renderTable([mockSerieListItem({ pacientFullName: 'Svoboda Petr' })]);

    expect(getCells('Svoboda').slice(4, 10)).toEqual([
      '–',
      '–',
      '–',
      '–',
      '–',
      '–',
    ]);
  });

  it('should say there are no patients when the list is empty', () => {
    renderTable([]);

    expect(screen.getByText('Žádní pacienti')).toBeVisible();
  });

  describe('workflow warnings', () => {
    it('should say the drawing is missing when it is overdue', () => {
      renderTable([
        mockSerieListItem({
          workflow: mockWorkflow({ zakresleniChybi: true }),
        }),
      ]);

      expect(screen.getByText('Nezakresleno')).toBeVisible();
    });

    it('should say the series waits for planning', () => {
      renderTable([
        mockSerieListItem({ workflow: mockWorkflow({ planovatChybi: true }) }),
      ]);

      expect(screen.getByText('K plánování')).toBeVisible();
    });
  });

  describe('when the user sorts by a column', () => {
    it('should order the rows of the page by that column', async () => {
      renderTable([
        mockSerieListItem({ serieID: 1, pacientFullName: 'Svoboda Petr' }),
        mockSerieListItem({ serieID: 2, pacientFullName: 'Černá Eva' }),
        mockSerieListItem({ serieID: 3, pacientFullName: 'Novotný Adam' }),
      ]);

      await userEvent.click(screen.getByRole('button', { name: 'Příjmení' }));

      expect(
        screen
          .getAllByRole('row')
          .slice(1)
          .map((row) => within(row).getAllByRole('cell')[1]?.textContent)
      ).toEqual(['Černá', 'Novotný', 'Svoboda']);
    });
  });

  describe('when the user clicks a row', () => {
    it('should ask to open the patient of that series', async () => {
      const onOpen = vi.fn();
      const serie = mockSerieListItem({
        pacientID: 7,
        rodneCislo: '8001011234',
      });
      renderTable([serie], { onOpen });

      await userEvent.click(screen.getByText('8001011234'));

      expect(onOpen).toHaveBeenCalledWith(serie);
    });
  });

  it('should link the surname to the detail of the patient', () => {
    renderTable([
      mockSerieListItem({ pacientID: 7, pacientFullName: 'Svoboda Petr' }),
    ]);

    expect(
      screen.getByRole('link', { name: 'Otevřít detail pacienta Svoboda Petr' })
    ).toHaveAttribute('href', '/pacienti/7');
  });

  it('should highlight every series of the patient whose detail is open', () => {
    renderTable(
      [
        mockSerieListItem({
          serieID: 1,
          pacientID: 7,
          pacientFullName: 'Svoboda Petr',
          name: 'C1',
        }),
        mockSerieListItem({
          serieID: 2,
          pacientID: 7,
          pacientFullName: 'Svoboda Petr',
          name: 'C2',
        }),
        mockSerieListItem({
          serieID: 3,
          pacientID: 8,
          pacientFullName: 'Černá Eva',
        }),
      ],
      { selectedPacientId: 7 }
    );

    expect(
      screen
        .getAllByRole('row', { name: /Svoboda/ })
        .map((row) => row.classList.contains('cds--data-table--selected'))
    ).toEqual([true, true]);
    expect(screen.getByRole('row', { name: /Černá/ })).not.toHaveClass(
      'cds--data-table--selected'
    );
  });

  describe('status action', () => {
    it('should ask to archive an active series without opening the patient', async () => {
      const onToggleStatus = vi.fn();
      const onOpen = vi.fn();
      const serie = mockSerieListItem({
        name: 'C1',
        pacientFullName: 'Svoboda Petr',
      });
      renderTable([serie], { onToggleStatus, onOpen });

      await userEvent.click(
        screen.getByRole('button', {
          name: 'Archivovat sérii C1, Svoboda Petr',
        })
      );

      expect(onToggleStatus).toHaveBeenCalledWith(serie);
      expect(onOpen).not.toHaveBeenCalled();
    });

    it('should offer to restore an archived series', () => {
      renderTable([
        mockSerieListItem({
          name: 'C1',
          pacientFullName: 'Svoboda Petr',
          archivovano: true,
        }),
      ]);

      expect(screen.getByText('Archiv')).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Obnovit sérii C1, Svoboda Petr' })
      ).toBeVisible();
    });
  });

  describe('toolbar', () => {
    it('should report what the user types into the search', async () => {
      const onSearchChange = vi.fn();
      renderTable([mockSerieListItem()], { onSearchChange });

      await userEvent.type(
        screen.getByRole('searchbox', { name: 'Hledat' }),
        'S'
      );

      expect(onSearchChange).toHaveBeenCalledWith('S');
    });

    it('should ask to create a patient', async () => {
      const onCreate = vi.fn();
      renderTable([mockSerieListItem()], { onCreate });

      await userEvent.click(
        screen.getByRole('button', { name: 'Nový pacient' })
      );

      expect(onCreate).toHaveBeenCalledOnce();
    });
  });
});

function renderTable(
  series: Array<SerieListItem>,
  overrides: TableOverrides = {}
): void {
  renderWithProviders(
    <PacientTable
      series={series}
      totalCount={series.length}
      selectedPacientId={undefined}
      search=""
      onSearchChange={vi.fn()}
      onCreate={vi.fn()}
      onOpen={vi.fn()}
      onToggleStatus={vi.fn()}
      {...overrides}
    />
  );
}

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
