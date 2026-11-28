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
import { SerieTable } from './SerieTable';

const TODAY = new Date(2026, 2, 9);

type TableOverrides = Partial<React.ComponentProps<typeof SerieTable>>;

describe('SerieTable', () => {
  it('should show the title with the total number of records and every column', async () => {
    renderTable([mockSerieListItem()], { totalCount: 42 });

    const table = await findTable();

    expect(screen.getByRole('heading', { name: 'Série (42)' })).toBeVisible();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'RČ',
      'Pacient',
      'Série',
      'Staženo',
      'Lékař',
      'CT Sim',
      'Zahájení',
      'OVS',
      'Zakreslení',
      'Plánuje',
      'Workflow',
      'Stav',
    ]);
  });

  it('should show the values of a series with dates in the Czech format', async () => {
    renderTable([
      mockSerieListItem({
        rodneCislo: '800101/1234',
        pacientFullName: 'Svoboda Petr',
        name: 'C1',
        ctSimDatum: '2026-03-02',
        zahajeniDatum: '2026-03-20',
        ovs: '2026-03-18',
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
          completedSteps: 3,
        }),
      }),
    ]);

    expect(getCellTexts(await findRow('Svoboda Petr'))).toEqual([
      '800101/1234',
      'Svoboda Petr',
      'C1',
      'Novák Jan',
      'Dvořák Karel',
      '02.03.2026',
      '20.03.2026',
      '18.03.2026',
      '05.03.2026',
      '–',
      '3/4',
      'Aktivní',
    ]);
  });

  it('should show a dash for every value a series does not have yet', async () => {
    renderTable([mockSerieListItem({ pacientFullName: 'Svoboda Petr' })]);

    expect(getCellTexts(await findRow('Svoboda Petr')).slice(3, 10)).toEqual([
      '–',
      '–',
      '–',
      '–',
      '–',
      '–',
      '–',
    ]);
  });

  it('should say there are no series when the list is empty', async () => {
    renderTable([]);

    expect(await screen.findByText('Žádné série')).toBeVisible();
  });

  describe('OVS deadline', () => {
    it('should flag a passed deadline of an unfinished series as overdue', async () => {
      renderTable([mockSerieListItem({ ovs: '2026-03-08' })]);

      expect(await screen.findByText('08.03.2026 (po termínu)')).toBeVisible();
    });

    it('should not flag a passed deadline of a finished series', async () => {
      renderTable([
        mockSerieListItem({
          ovs: '2026-03-08',
          workflow: mockWorkflow({ completedSteps: 4 }),
        }),
      ]);

      expect(await screen.findByText('08.03.2026')).toBeVisible();
      expect(
        screen.queryByText('08.03.2026 (po termínu)')
      ).not.toBeInTheDocument();
    });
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

    it('should show the day of the contouring as the drawing date instead of a warning', async () => {
      renderTable([
        mockSerieListItem({
          pacientFullName: 'Svoboda Petr',
          zahajeniDatum: '2026-03-20',
          zakresleniDatum: '2026-03-04',
          workflow: mockWorkflow({
            step3Konturace: { done: true, datumCas: '2026-03-04T14:00:00' },
            step4Zakresleni: { done: true, datum: '2026-03-04' },
            stepZahajeni: { done: true, datum: '2026-03-20' },
            completedSteps: 2,
          }),
        }),
      ]);

      expect(getCellTexts(await findRow('Svoboda Petr'))[8]).toBe('04.03.2026');
      expect(screen.queryByText('Nezakresleno')).not.toBeInTheDocument();
    });

    it('should say the series waits for planning', async () => {
      renderTable([
        mockSerieListItem({ workflow: mockWorkflow({ planovatChybi: true }) }),
      ]);

      expect(await screen.findByText('K plánování')).toBeVisible();
    });

    it('should show who planned a planned series', async () => {
      renderTable([
        mockSerieListItem({
          workflow: mockWorkflow({
            step5Planovani: {
              done: true,
              uzivatel: { uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' },
            },
          }),
        }),
      ]);

      expect(await screen.findByText('Novák Jan')).toBeVisible();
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

      await sortTable(table, 'Pacient', 'Vzestupné třídění');

      expect(getTableRows(table).map((row) => getCellTexts(row)[1])).toEqual([
        'Černá Eva',
        'Novotný Adam',
        'Svoboda Petr',
      ]);
    });
  });

  describe('when the user clicks a row', () => {
    it('should ask to open that series', async () => {
      const onOpen = vi.fn();
      const serie = mockSerieListItem({
        serieID: 7,
        rodneCislo: '800101/1234',
      });
      renderTable([serie], { onOpen });

      await userEvent.click(await screen.findByText('800101/1234'));

      expect(onOpen).toHaveBeenCalledWith(serie);
    });
  });

  it('should link the series name to its detail', async () => {
    renderTable([mockSerieListItem({ serieID: 7, name: 'C1' })]);

    expect(
      await screen.findByRole('link', { name: 'Otevřít detail série C1' })
    ).toHaveAttribute('href', '/serie/7');
  });

  it('should mark the series whose detail is open', async () => {
    renderTable(
      [
        mockSerieListItem({ serieID: 7, pacientFullName: 'Svoboda Petr' }),
        mockSerieListItem({ serieID: 8, pacientFullName: 'Černá Eva' }),
      ],
      { selectedSerieId: 8 }
    );

    expect(isNavigatedRow(await findRow('Černá Eva'))).toBe(true);
    expect(isNavigatedRow(await findRow('Svoboda Petr'))).toBe(false);
  });

  describe('status action', () => {
    it('should ask to archive an active series without opening it', async () => {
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
      renderTable([
        mockSerieListItem({
          name: 'C1',
          pacientFullName: 'Svoboda Petr',
          archivovano: true,
        }),
      ]);

      expect(
        await screen.findByRole('button', {
          name: 'Archiv. Obnovit sérii C1, Svoboda Petr',
        })
      ).toBeVisible();
      expect(getCellTexts(await findRow('Svoboda Petr'))[11]).toBe('Archiv');
    });

    it('should call the handler of the latest render', async () => {
      const onToggleStatus = vi.fn();
      const serie = mockSerieListItem({
        name: 'C1',
        pacientFullName: 'Svoboda Petr',
      });
      const { rerender } = renderWithProviders(
        <SerieTable {...getProps([serie])} />
      );
      await findTable();

      rerender(<SerieTable {...getProps([serie], { onToggleStatus })} />);
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Aktivní. Archivovat sérii C1, Svoboda Petr',
        })
      );

      expect(onToggleStatus).toHaveBeenCalledWith(serie);
    });
  });

  describe('toolbar', () => {
    it('should ask to create a series', async () => {
      const onCreate = vi.fn();
      renderTable([mockSerieListItem()], { onCreate });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová série' })
      );

      expect(onCreate).toHaveBeenCalledOnce();
    });

    it.each([
      ['Export XLSX', 'xlsx'],
      ['Export CSV', 'csv'],
    ])('should ask for the "%s"', async (button, format) => {
      const onExport = vi.fn();
      renderTable([mockSerieListItem()], { onExport });

      await userEvent.click(
        await screen.findByRole('button', { name: button })
      );

      expect(onExport).toHaveBeenCalledWith(format);
    });

    it('should not allow another export while one is running', async () => {
      renderTable([mockSerieListItem()], { isExporting: true });

      expect(
        await screen.findByRole('button', { name: 'Export XLSX' })
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
    });
  });
});

function getProps(
  series: Array<SerieListItem>,
  overrides: TableOverrides = {}
): React.ComponentProps<typeof SerieTable> {
  return {
    series,
    totalCount: series.length,
    selectedSerieId: undefined,
    today: TODAY,
    pageSize: 20,
    isExporting: false,
    onExport: vi.fn(),
    onCreate: vi.fn(),
    onOpen: vi.fn(),
    onToggleStatus: vi.fn(),
    ...overrides,
  };
}

function renderTable(
  series: Array<SerieListItem>,
  overrides: TableOverrides = {}
): void {
  renderWithProviders(<SerieTable {...getProps(series, overrides)} />);
}

function findTable(): Promise<HTMLElement> {
  return screen.findByRole('grid', { name: 'Série' });
}

async function findRow(pacient: string): Promise<HTMLElement> {
  return within(await findTable()).getByRole('row', {
    name: new RegExp(pacient),
  });
}
