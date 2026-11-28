import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SerieListItem } from '../../../../api/serie';
import { mockSerieListItem, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  isNavigatedRow,
  sortTable,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { PacientTable } from './PacientTable';

type TableOverrides = Partial<React.ComponentProps<typeof PacientTable>>;

describe('PacientTable', () => {
  it('should name the table and show the total number of records and every column', async () => {
    renderTable([mockSerieListItem()], { totalCount: 42 });

    const table = await findTable();

    expect(screen.getByRole('heading', { name: '42 záznamů' })).toBeVisible();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'RČ',
      'Příjmení',
      'Jméno',
      'Série',
      'Staženo',
      'Plánující lékař',
      'Simulace',
      'Zahájení',
      'Zakreslení',
      'Plánuje',
      'Stav',
    ]);
  });

  it('should show the patient, the workers, the dates in the Czech format and the status of a series', async () => {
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

    expect(getCellTexts(await findRow('Svoboda'))).toEqual([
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

  it('should show a dash for every value a series does not have yet', async () => {
    renderTable([mockSerieListItem({ pacientFullName: 'Svoboda Petr' })]);

    expect(getCellTexts(await findRow('Svoboda')).slice(4, 10)).toEqual([
      '–',
      '–',
      '–',
      '–',
      '–',
      '–',
    ]);
  });

  it('should say there are no patients when the list is empty', async () => {
    renderTable([]);

    expect(await screen.findByText('Žádní pacienti')).toBeVisible();
  });

  describe('workflow warnings', () => {
    it('should say the drawing is missing when it is overdue', async () => {
      renderTable([
        mockSerieListItem({
          workflow: mockWorkflow({ zakresleniChybi: true }),
        }),
      ]);

      expect(await screen.findByText('Nezakresleno')).toBeVisible();
    });

    it('should say the series waits for planning', async () => {
      renderTable([
        mockSerieListItem({ workflow: mockWorkflow({ planovatChybi: true }) }),
      ]);

      expect(await screen.findByText('K plánování')).toBeVisible();
    });
  });

  describe('when the user sorts by a column', () => {
    it('should order the rows of the page by that column', async () => {
      renderTable([
        mockSerieListItem({ serieID: 1, pacientFullName: 'Svoboda Petr' }),
        mockSerieListItem({ serieID: 2, pacientFullName: 'Černá Eva' }),
        mockSerieListItem({ serieID: 3, pacientFullName: 'Novotný Adam' }),
      ]);
      const table = await findTable();

      await sortTable(table, 'Příjmení', 'Vzestupné třídění');

      expect(getTableRows(table).map((row) => getCellTexts(row)[1])).toEqual([
        'Černá',
        'Novotný',
        'Svoboda',
      ]);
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

      await userEvent.click(await screen.findByText('8001011234'));

      expect(onOpen).toHaveBeenCalledWith(serie);
    });
  });

  it('should link the surname to the detail of the patient', async () => {
    renderTable([
      mockSerieListItem({ pacientID: 7, pacientFullName: 'Svoboda Petr' }),
    ]);

    expect(
      await screen.findByRole('link', {
        name: 'Otevřít detail pacienta Svoboda Petr',
      })
    ).toHaveAttribute('href', '/pacienti/7');
  });

  it('should mark every series of the patient whose detail is open', async () => {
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

    expect(getTableRows(await findTable()).map(isNavigatedRow)).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('should mark no series while no detail is open', async () => {
    renderTable([mockSerieListItem({ pacientID: 7 })]);

    expect(getTableRows(await findTable()).map(isNavigatedRow)).toEqual([
      false,
    ]);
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
        await screen.findByRole('button', {
          name: 'Aktivní. Archivovat sérii C1, Svoboda Petr',
        })
      );

      expect(onToggleStatus).toHaveBeenCalledWith(serie);
      expect(onOpen).not.toHaveBeenCalled();
    });

    it('should offer to restore an archived series', async () => {
      const onToggleStatus = vi.fn();
      const serie = mockSerieListItem({
        name: 'C1',
        pacientFullName: 'Svoboda Petr',
        archivovano: true,
      });
      renderTable([serie], { onToggleStatus });

      expect(getCellTexts(await findRow('Svoboda'))[10]).toBe('Archiv');
      await userEvent.click(
        screen.getByRole('button', {
          name: 'Archiv. Obnovit sérii C1, Svoboda Petr',
        })
      );

      expect(onToggleStatus).toHaveBeenCalledWith(serie);
    });
  });

  it('should ask to create a patient', async () => {
    const onCreate = vi.fn();
    renderTable([mockSerieListItem()], { onCreate });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Nový pacient' })
    );

    expect(onCreate).toHaveBeenCalledOnce();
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
      pageSize={25}
      onCreate={vi.fn()}
      onOpen={vi.fn()}
      onToggleStatus={vi.fn()}
      {...overrides}
    />
  );
}

function findTable(): Promise<HTMLElement> {
  return screen.findByRole('grid', { name: 'Pacienti' });
}

async function findRow(rowName: string): Promise<HTMLElement> {
  return within(await findTable()).getByRole('row', {
    name: new RegExp(rowName),
  });
}
