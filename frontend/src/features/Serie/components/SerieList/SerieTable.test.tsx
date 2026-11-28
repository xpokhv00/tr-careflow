import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SerieListItem } from '../../../../api/serie';
import { mockSerieListItem, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SerieTable } from './SerieTable';

const TODAY = new Date(2026, 2, 9);

type TableOverrides = Partial<React.ComponentProps<typeof SerieTable>>;

describe('SerieTable', () => {
  it('should show the title, the total number of records and every column', () => {
    renderTable([mockSerieListItem()], { totalCount: 42 });

    expect(screen.getByRole('heading', { name: 'Série' })).toBeVisible();
    expect(screen.getByText('42 záznamů')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      expect.stringContaining('RČ'),
      expect.stringContaining('Pacient'),
      expect.stringContaining('Série'),
      expect.stringContaining('Staženo'),
      expect.stringContaining('Lékař'),
      expect.stringContaining('CT Sim'),
      expect.stringContaining('Zahájení'),
      expect.stringContaining('OVS'),
      expect.stringContaining('Zakreslení'),
      expect.stringContaining('Plánuje'),
      expect.stringContaining('Workflow'),
      expect.stringContaining('Stav'),
      'Akce',
    ]);
  });

  it('should show the values of a series with dates in the Czech format', () => {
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

    expect(getCells('Svoboda Petr').slice(0, 12)).toEqual([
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

  it('should show a dash for every value a series does not have yet', () => {
    renderTable([mockSerieListItem({ pacientFullName: 'Svoboda Petr' })]);

    expect(getCells('Svoboda Petr').slice(3, 10)).toEqual([
      '–',
      '–',
      '–',
      '–',
      '–',
      '–',
      '–',
    ]);
  });

  it('should say there are no series when the list is empty', () => {
    renderTable([]);

    expect(screen.getByText('Žádné série')).toBeVisible();
  });

  describe('OVS deadline', () => {
    it('should flag a passed deadline of an unfinished series as overdue', () => {
      renderTable([mockSerieListItem({ ovs: '2026-03-08' })]);

      expect(screen.getByText('08.03.2026 (po termínu)')).toBeVisible();
    });

    it('should not flag a passed deadline of a finished series', () => {
      renderTable([
        mockSerieListItem({
          ovs: '2026-03-08',
          workflow: mockWorkflow({ completedSteps: 4 }),
        }),
      ]);

      expect(screen.getByText('08.03.2026')).toBeVisible();
      expect(screen.queryByText('08.03.2026 (po termínu)')).toBeNull();
    });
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

    it('should show the day of the contouring as the drawing date instead of a warning', () => {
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

      expect(getCells('Svoboda Petr')[8]).toBe('04.03.2026');
      expect(screen.queryByText('Nezakresleno')).not.toBeInTheDocument();
    });

    it('should say the series waits for planning', () => {
      renderTable([
        mockSerieListItem({ workflow: mockWorkflow({ planovatChybi: true }) }),
      ]);

      expect(screen.getByText('K plánování')).toBeVisible();
    });

    it('should show who planned a planned series', () => {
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

      expect(screen.getByText('Novák Jan')).toBeVisible();
    });
  });

  describe('when the user sorts by a column', () => {
    it('should order the rows of the page by that column', async () => {
      renderTable([
        mockSerieListItem({ serieID: 1, pacientFullName: 'Svoboda Petr' }),
        mockSerieListItem({ serieID: 2, pacientFullName: 'Černá Eva' }),
        mockSerieListItem({ serieID: 3, pacientFullName: 'Novotný Adam' }),
      ]);

      await userEvent.click(screen.getByRole('button', { name: 'Pacient' }));

      expect(
        screen
          .getAllByRole('row')
          .slice(1)
          .map((row) => within(row).getAllByRole('cell')[1]?.textContent)
      ).toEqual(['Černá Eva', 'Novotný Adam', 'Svoboda Petr']);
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

      await userEvent.click(screen.getByText('800101/1234'));

      expect(onOpen).toHaveBeenCalledWith(serie);
    });
  });

  it('should link the series name to its detail', () => {
    renderTable([mockSerieListItem({ serieID: 7, name: 'C1' })]);

    expect(
      screen.getByRole('link', { name: 'Otevřít detail série C1' })
    ).toHaveAttribute('href', '/serie/7');
  });

  it('should highlight the series whose detail is open', () => {
    renderTable(
      [
        mockSerieListItem({ serieID: 7, pacientFullName: 'Svoboda Petr' }),
        mockSerieListItem({ serieID: 8, pacientFullName: 'Černá Eva' }),
      ],
      { selectedSerieId: 8 }
    );

    expect(screen.getByRole('row', { name: /Černá Eva/ })).toHaveClass(
      'cds--data-table--selected'
    );
    expect(screen.getByRole('row', { name: /Svoboda Petr/ })).not.toHaveClass(
      'cds--data-table--selected'
    );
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

    it('should ask to create a series', async () => {
      const onCreate = vi.fn();
      renderTable([mockSerieListItem()], { onCreate });

      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));

      expect(onCreate).toHaveBeenCalledOnce();
    });

    it.each([
      ['Export XLSX', 'xlsx'],
      ['Export CSV', 'csv'],
    ])('should ask for the "%s" export', async (menuItem, format) => {
      const onExport = vi.fn();
      renderTable([mockSerieListItem()], { onExport });

      await userEvent.click(screen.getByRole('button', { name: 'Export' }));
      await userEvent.click(
        await screen.findByRole('menuitem', { name: menuItem })
      );

      expect(onExport).toHaveBeenCalledWith(format);
    });
  });
});

function renderTable(
  series: Array<SerieListItem>,
  overrides: TableOverrides = {}
): void {
  renderWithProviders(
    <SerieTable
      series={series}
      totalCount={series.length}
      selectedSerieId={undefined}
      today={TODAY}
      search=""
      isExporting={false}
      onSearchChange={vi.fn()}
      onExport={vi.fn()}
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
