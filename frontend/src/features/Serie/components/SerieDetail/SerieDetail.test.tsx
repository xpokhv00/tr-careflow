import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { SerieDetail as SerieDetailData } from '../../../../api/serie';
import { mockSerieDetail, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getText } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { SerieDetail } from './SerieDetail';

type DetailOverrides = Partial<React.ComponentProps<typeof SerieDetail>>;

describe('SerieDetail', () => {
  it('should show the series name, the patient and a link back to the list', async () => {
    renderDetail(
      mockSerieDetail({ name: 'C1', pacientFullName: 'Svoboda Petr' })
    );

    expect(
      await screen.findByRole('heading', { name: 'C1', level: 2 })
    ).toBeVisible();
    expect(screen.getAllByText('Svoboda Petr')[0]).toBeVisible();
    expect(await screen.findByRole('link', { name: 'Série' })).toHaveAttribute(
      'href',
      '/serie'
    );
  });

  describe('when the user follows the link back to the list', () => {
    it('should open the list inside the application', async () => {
      renderDetail(mockSerieDetail({ name: 'C1' }));

      await userEvent.click(await screen.findByRole('link', { name: 'Série' }));

      expect(await screen.findByText('Seznam sérií')).toBeVisible();
    });
  });

  it('should show every section of the detail and a tab to reach it', async () => {
    renderDetail(mockSerieDetail());
    const sections = [
      'Workflow',
      'Základní informace',
      'Poznámka',
      'Kurzy',
      'Audit',
    ];

    expect(
      (await screen.findAllByRole('heading', { level: 3 })).map(getText)
    ).toEqual(sections);
    expect(screen.getAllByRole('tab').map(getText)).toEqual(sections);
    expect(screen.getByText('Kroky workflow')).toBeVisible();
    expect(screen.getByText('Editor kurzů')).toBeVisible();
  });

  it('should show the basic information with dates in the Czech format', async () => {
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

    expect((await findDefinitions('Základní informace')).slice(0, 6)).toEqual([
      'Pacient: Svoboda Petr',
      'Název série: C1',
      'CT Sim datum: 02.03.2026',
      'Datum zahájení: 20.03.2026',
      'OVS: 18.03.2026',
      'Zakreslení: 05.03.2026',
    ]);
  });

  it('should show who did the download, the drawing and the planning and when, as it was entered', async () => {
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

    expect((await findDefinitions('Základní informace')).slice(6)).toEqual([
      'Stažení: Novák Jan',
      'Datum stažení: 03.03.2026 08:15',
      'Lékař pro zakreslení: Dvořák Karel',
      'Plánování: Novák Jan',
      'Datum plánování: 10.03.2026 07:00',
    ]);
  });

  it('should show a dash for the workflow stages that nobody did yet', async () => {
    renderDetail(mockSerieDetail());

    expect((await findDefinitions('Základní informace')).slice(6)).toEqual([
      'Stažení: –',
      'Datum stažení: –',
      'Lékař pro zakreslení: –',
      'Plánování: –',
      'Datum plánování: –',
    ]);
  });

  it('should say who is editing the patient when the lock could not be taken', async () => {
    renderDetail(mockSerieDetail(), {
      lockFailure: { reason: 'heldByOther', holder: 'Novák Jan' },
    });

    expect(
      await screen.findByText('Pacienta právě upravuje Novák Jan.')
    ).toBeVisible();
  });

  it('should say that the series could not be refreshed', async () => {
    renderDetail(mockSerieDetail(), { hasRefreshError: true });

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  it('should not allow editing or changing the status while it is disabled', async () => {
    renderDetail(mockSerieDetail({ archivovano: false }), {
      isEditDisabled: true,
    });

    expect(
      await screen.findByRole('button', { name: 'Upravit' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Archivovat' })).toBeDisabled();
  });

  it('should show the audit trail with server times converted to local time', async () => {
    renderDetail(
      mockSerieDetail({
        vytvorenoKym: 'fyzik1',
        vytvorenoDatumCas: '2026-01-15T10:30:00',
        zmenenoKym: 'lekar2',
        zmenenoDatumCas: '2026-07-15T10:30:00',
      })
    );

    expect(await findDefinitions('Audit')).toEqual([
      'Vytvořeno kým: fyzik1',
      'Vytvořeno kdy: 15.01.2026 11:30',
      'Změněno kým: lekar2',
      'Změněno kdy: 15.07.2026 12:30',
    ]);
  });

  it('should show a dash for a series that was never changed', async () => {
    renderDetail(mockSerieDetail());

    expect((await findDefinitions('Audit')).slice(2)).toEqual([
      'Změněno kým: –',
      'Změněno kdy: –',
    ]);
  });

  it('should show the note of the series', async () => {
    renderDetail(mockSerieDetail({ note: 'Boost, kontrola za týden' }));

    expect(await screen.findByText('Boost, kontrola za týden')).toBeVisible();
  });

  describe('for an active series', () => {
    it('should show the status and offer to archive it', async () => {
      const onToggleStatus = vi.fn();
      renderDetail(mockSerieDetail({ archivovano: false }), { onToggleStatus });

      expect(await screen.findByText('Aktivní')).toBeVisible();
      await userEvent.click(screen.getByRole('button', { name: 'Archivovat' }));

      expect(onToggleStatus).toHaveBeenCalledOnce();
    });
  });

  describe('for an archived series', () => {
    it('should show the status and offer to restore it', async () => {
      const onToggleStatus = vi.fn();
      renderDetail(mockSerieDetail({ archivovano: true }), { onToggleStatus });

      expect(await screen.findByText('Archivováno')).toBeVisible();
      await userEvent.click(screen.getByRole('button', { name: 'Obnovit' }));

      expect(onToggleStatus).toHaveBeenCalledOnce();
    });
  });

  it('should ask to edit the series', async () => {
    const onEdit = vi.fn();
    renderDetail(mockSerieDetail(), { onEdit });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Upravit' })
    );

    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('should ask to close the detail', async () => {
    const onClose = vi.fn();
    renderDetail(mockSerieDetail(), { onClose });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zavřít detail' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });
});

function renderDetail(
  serie: SerieDetailData,
  overrides: DetailOverrides = {}
): void {
  renderWithProviders(
    <Routes>
      <Route path="/serie" element={<p>Seznam sérií</p>} />
      <Route
        path="/serie/:id"
        element={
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
        }
      />
    </Routes>,
    { route: '/serie/1' }
  );
}

async function findDefinitions(listName: string): Promise<Array<string>> {
  const list = within(await screen.findByRole('form', { name: listName }));
  const values = list.getAllByRole('definition').map(getText);
  return list
    .getAllByRole('term')
    .map((term, index) => `${getText(term)}: ${values[index]}`);
}
