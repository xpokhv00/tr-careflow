import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SerieDetail as SerieDetailData } from '../../../../api/serie';
import { mockSerieDetail, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SerieDetail } from './SerieDetail';

type DetailOverrides = Partial<React.ComponentProps<typeof SerieDetail>>;

describe('SerieDetail', () => {
  it('should show the series name, the patient and a link back to the list', () => {
    renderDetail(
      mockSerieDetail({ name: 'C1', pacientFullName: 'Svoboda Petr' })
    );

    expect(screen.getByRole('heading', { name: 'C1', level: 3 })).toBeVisible();
    expect(screen.getAllByText('Svoboda Petr')[0]).toBeVisible();
    expect(screen.getByRole('link', { name: 'Série' })).toHaveAttribute(
      'href',
      '/serie'
    );
  });

  it('should show every section of the detail', () => {
    renderDetail(mockSerieDetail());

    expect(
      screen
        .getAllByRole('heading', { level: 4 })
        .map((heading) => heading.textContent)
    ).toEqual(['Workflow', 'Základní informace', 'Poznámka', 'Kurzy', 'Audit']);
    expect(screen.getByText('Kroky workflow')).toBeVisible();
    expect(screen.getByText('Editor kurzů')).toBeVisible();
  });

  it('should show the basic information with dates in the Czech format', () => {
    renderDetail(
      mockSerieDetail({
        name: 'C1',
        pacientFullName: 'Svoboda Petr',
        ctSimDatum: '2026-03-02',
        zahajeniDatum: '2026-03-20',
        ovs: '2026-03-18',
        zakresleniDatum: '2026-03-05',
      })
    );

    expect(getDefinitions('Základní informace')).toEqual([
      'PacientSvoboda Petr',
      'Název sérieC1',
      'CT Sim datum02.03.2026',
      'Datum zahájení20.03.2026',
      'OVS18.03.2026',
      'Zakreslení05.03.2026',
    ]);
  });

  it('should show who did the download, the drawing and the planning and when, as it was entered', () => {
    renderDetail(
      mockSerieDetail({
        workflow: mockWorkflow({
          step2Stazeni: {
            done: true,
            uzivatel: { uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' },
            datumCas: '2026-03-03T08:15:00',
          },
          step3Konturace: {
            done: true,
            uzivatel: {
              uzivatelID: 2,
              fullName: 'Dvořák Karel',
              role: 'Lekar',
            },
            datumCas: '2026-03-04T14:00:00',
          },
          step5Planovani: {
            done: true,
            uzivatel: { uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' },
            datumCas: '2026-03-10T07:00:00',
          },
        }),
      })
    );

    expect(getDefinitions('Workflow')).toEqual([
      'StaženíNovák Jan',
      'Datum stažení03.03.2026 08:15',
      'Lékař pro zakresleníDvořák Karel',
      'PlánováníNovák Jan',
      'Datum plánování10.03.2026 07:00',
    ]);
  });

  it('should show a dash for the workflow stages that nobody did yet', () => {
    renderDetail(mockSerieDetail());

    expect(getDefinitions('Workflow')).toEqual([
      'Stažení–',
      'Datum stažení–',
      'Lékař pro zakreslení–',
      'Plánování–',
      'Datum plánování–',
    ]);
  });

  it('should say who is editing the patient when the lock could not be taken', () => {
    renderDetail(mockSerieDetail(), {
      lockFailure: { reason: 'heldByOther', holder: 'Novák Jan' },
    });

    expect(
      screen.getByText('Pacienta právě upravuje Novák Jan.')
    ).toBeVisible();
  });

  it('should say that the series could not be refreshed', () => {
    renderDetail(mockSerieDetail(), { hasRefreshError: true });

    expect(screen.getByText('Chyba při načítání dat')).toBeVisible();
  });

  it('should not allow editing or changing the status while it is disabled', () => {
    renderDetail(mockSerieDetail({ archivovano: false }), {
      isEditDisabled: true,
    });

    expect(screen.getByRole('button', { name: 'Upravit' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Archivovat' })).toBeDisabled();
  });

  it('should show the audit trail with server times converted to local time', () => {
    renderDetail(
      mockSerieDetail({
        vytvorenoKym: 'fyzik1',
        vytvorenoDatumCas: '2026-01-15T10:30:00',
        zmenenoKym: 'lekar2',
        zmenenoDatumCas: '2026-07-15T10:30:00',
      })
    );

    expect(getDefinitions('Audit')).toEqual([
      'Vytvořeno kýmfyzik1',
      'Vytvořeno kdy15.01.2026 11:30',
      'Změněno kýmlekar2',
      'Změněno kdy15.07.2026 12:30',
    ]);
  });

  it('should show a dash for a series that was never changed', () => {
    renderDetail(mockSerieDetail());

    expect(getDefinitions('Audit').slice(2)).toEqual([
      'Změněno kým–',
      'Změněno kdy–',
    ]);
  });

  it('should show the note of the series', () => {
    renderDetail(mockSerieDetail({ note: 'Boost, kontrola za týden' }));

    expect(screen.getByText('Boost, kontrola za týden')).toBeVisible();
  });

  describe('for an active series', () => {
    it('should show the status and offer to archive it', async () => {
      const onToggleStatus = vi.fn();
      renderDetail(mockSerieDetail({ archivovano: false }), { onToggleStatus });

      expect(screen.getByText('Aktivní')).toBeVisible();
      await userEvent.click(screen.getByRole('button', { name: 'Archivovat' }));

      expect(onToggleStatus).toHaveBeenCalledOnce();
    });
  });

  describe('for an archived series', () => {
    it('should show the status and offer to restore it', async () => {
      const onToggleStatus = vi.fn();
      renderDetail(mockSerieDetail({ archivovano: true }), { onToggleStatus });

      expect(screen.getByText('Archivováno')).toBeVisible();
      await userEvent.click(screen.getByRole('button', { name: 'Obnovit' }));

      expect(onToggleStatus).toHaveBeenCalledOnce();
    });
  });

  it('should ask to edit the series', async () => {
    const onEdit = vi.fn();
    renderDetail(mockSerieDetail(), { onEdit });

    await userEvent.click(screen.getByRole('button', { name: 'Upravit' }));

    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('should ask to close the detail', async () => {
    const onClose = vi.fn();
    renderDetail(mockSerieDetail(), { onClose });

    await userEvent.click(
      screen.getByRole('button', { name: 'Zavřít detail' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });
});

function renderDetail(
  serie: SerieDetailData,
  overrides: DetailOverrides = {}
): void {
  renderWithProviders(
    <SerieDetail
      serie={serie}
      workflow={<p>Kroky workflow</p>}
      kurzy={<p>Editor kurzů</p>}
      lockFailure={undefined}
      hasRefreshError={false}
      isEditDisabled={false}
      onClose={vi.fn()}
      onEdit={vi.fn()}
      onToggleStatus={vi.fn()}
      {...overrides}
    />
  );
}

function getDefinitions(listName: string): Array<string | null> {
  return within(screen.getByRole('table', { name: listName }))
    .getAllByRole('row')
    .map((row) => row.textContent);
}
