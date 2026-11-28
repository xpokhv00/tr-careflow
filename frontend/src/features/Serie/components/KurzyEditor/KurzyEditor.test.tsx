import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Kurz } from '../../../../api/kurz';
import { mockKurz } from '../../../../test/mocks/kurz';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  clearInput,
  getCellTexts,
  getOptionNames,
  getTableRows,
  selectOption,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { KURZ_CODEBOOKS } from '../../test/mocks/serieDetailPage';
import { KurzyEditor } from './KurzyEditor';

type EditorOverrides = Partial<React.ComponentProps<typeof KurzyEditor>>;

describe('KurzyEditor', () => {
  it('should say there are no courses when the series has none', async () => {
    renderEditor([]);

    expect(
      await screen.findByRole('heading', { name: 'Aktivní kurzy (0)' })
    ).toBeVisible();
    expect(screen.getByText('Žádné kurzy')).toBeVisible();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('should show the values of every active course', async () => {
    renderEditor([
      mockKurz({
        kurzID: 1,
        name: 'C1.1',
        lokalitaID: 2,
        technikaID: 2,
        urychlovacID: 1,
        naplanovano: true,
        overeno: false,
        note: 'Boost',
      }),
      mockKurz({ kurzID: 2, name: 'C1.2' }),
    ]);

    const table = await screen.findByRole('grid', {
      name: 'Aktivní kurzy (2)',
    });
    expect(getTableRows(table)).toHaveLength(2);
    expect(
      screen.getByRole('textbox', { name: 'Název kurzu C1.1' })
    ).toHaveValue('C1.1');
    expect(
      screen.getByRole('combobox', { name: 'Lokalita kurzu C1.1' })
    ).toHaveTextContent('Prsa');
    expect(
      screen.getByRole('combobox', { name: 'Technika kurzu C1.1' })
    ).toHaveTextContent('VMAT');
    expect(
      screen.getByRole('combobox', { name: 'Urychlovač kurzu C1.1' })
    ).toHaveTextContent('TrueBeam 1');
    expect(
      screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
    ).not.toBeChecked();
    expect(screen.getByText('Boost')).toBeVisible();
    expect(
      screen.getByRole('combobox', { name: 'Lokalita kurzu C1.2' })
    ).toHaveTextContent('—');
  });

  it('should name every column of the courses', async () => {
    renderEditor([mockKurz({ name: 'C1.1' })]);

    const table = await screen.findByRole('grid', {
      name: 'Aktivní kurzy (1)',
    });

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'Název',
      'Lokalita',
      'Technika',
      'Urychlovač',
      'Naplánováno',
      'Ověřeno',
      'Poznámka',
      'Akce',
    ]);
  });

  it('should offer every codebook entry and an empty choice', async () => {
    renderEditor([mockKurz({ name: 'C1.1' })], { isEditing: true });

    expect(
      await getOptionNames(
        await screen.findByRole('combobox', { name: 'Technika kurzu C1.1' })
      )
    ).toEqual(['—', '3D-CRT', 'VMAT']);
  });

  describe('verification', () => {
    it('should be available for a technique that requires it', async () => {
      renderEditor([mockKurz({ name: 'C1.1', technikaID: 2 })], {
        isEditing: true,
      });

      expect(
        await screen.findByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
      ).not.toHaveAttribute('aria-disabled', 'true');
    });

    it.each([
      ['a technique that does not require it', 1],
      ['no technique', undefined],
    ])('should not be available for %s', async (_description, technikaId) => {
      renderEditor([mockKurz({ name: 'C1.1', technikaID: technikaId })], {
        isEditing: true,
      });

      expect(
        await screen.findByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
      ).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('while the courses are not being edited', () => {
    it('should show the courses read-only and offer to edit them', async () => {
      const onBeginEdit = vi.fn();
      renderEditor([mockKurz({ name: 'C1.1', technikaID: 2 })], {
        onBeginEdit,
      });

      expect(
        await screen.findByRole('textbox', { name: 'Název kurzu C1.1' })
      ).toHaveAttribute('readonly');
      expect(
        screen.getByRole('combobox', { name: 'Technika kurzu C1.1' })
      ).toHaveAttribute('aria-readonly', 'true');
      expect(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
      ).toHaveAttribute('aria-readonly', 'true');
      expect(
        screen.getByRole('button', { name: 'Upravit poznámku ke kurzu C1.1' })
      ).toBeDisabled();
      expect(
        screen.queryByRole('button', { name: 'Ukončit úpravy' })
      ).not.toBeInTheDocument();
      await userEvent.click(
        screen.getByRole('button', { name: 'Upravit kurzy' })
      );

      expect(onBeginEdit).toHaveBeenCalledOnce();
    });

    it('should not offer or report a change of a course', async () => {
      const onChange = vi.fn();
      renderEditor([mockKurz({ name: 'C1.1', technikaID: 2 })], { onChange });

      await userEvent.click(
        await screen.findByRole('combobox', { name: 'Technika kurzu C1.1' })
      );
      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
      );

      expect(screen.queryAllByRole('option')).toEqual([]);
      expect(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
      ).not.toBeChecked();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should not allow starting an edit or adding a course while it is disabled', async () => {
      renderEditor([], { isStartDisabled: true });

      expect(
        await screen.findByRole('button', { name: 'Upravit kurzy' })
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Přidat kurz' })
      ).toBeDisabled();
    });
  });

  describe('while the courses are being edited', () => {
    it('should offer to finish the edit instead of starting one', async () => {
      const onFinishEdit = vi.fn();
      renderEditor([mockKurz({ name: 'C1.1' })], {
        isEditing: true,
        onFinishEdit,
      });

      expect(
        await screen.findByRole('textbox', { name: 'Název kurzu C1.1' })
      ).not.toHaveAttribute('readonly');
      expect(
        screen.queryByRole('button', { name: 'Upravit kurzy' })
      ).not.toBeInTheDocument();
      await userEvent.click(
        screen.getByRole('button', { name: 'Ukončit úpravy' })
      );

      expect(onFinishEdit).toHaveBeenCalledOnce();
    });

    it('should not allow finishing the edit while a change is being saved', async () => {
      renderEditor([], { isEditing: true, isFinishDisabled: true });

      expect(
        await screen.findByRole('button', { name: 'Ukončit úpravy' })
      ).toBeDisabled();
    });
  });

  describe('when the user edits a course', () => {
    it('should report a renamed course when the name field loses focus', async () => {
      const onChange = vi.fn();
      const kurz = mockKurz({ name: 'C1.1' });
      renderEditor([kurz], { isEditing: true, onChange });

      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Název kurzu C1.1' }),
        ' boost'
      );
      await userEvent.tab();

      expect(onChange).toHaveBeenCalledWith(kurz, { name: 'C1.1 boost' });
    });

    it('should not report a name while the user is still typing it', async () => {
      const onChange = vi.fn();
      renderEditor([mockKurz({ name: 'C1.1' })], {
        isEditing: true,
        onChange,
      });

      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Název kurzu C1.1' }),
        ' boost'
      );

      expect(onChange).not.toHaveBeenCalled();
    });

    it('should not report a name that was left unchanged or emptied', async () => {
      const onChange = vi.fn();
      renderEditor([mockKurz({ name: 'C1.1' })], {
        isEditing: true,
        onChange,
      });

      await clearInput(
        await screen.findByRole('textbox', { name: 'Název kurzu C1.1' })
      );
      await userEvent.tab();

      expect(onChange).not.toHaveBeenCalled();
    });

    it.each([
      ['Lokalita kurzu C1.1', 'Prsa', { lokalitaID: 2 }],
      ['Technika kurzu C1.1', 'VMAT', { technikaID: 2 }],
      ['Urychlovač kurzu C1.1', 'Halcyon', { urychlovacID: 2 }],
      ['Lokalita kurzu C1.1', '—', { lokalitaID: undefined }],
    ])(
      'should report "%s" changed to "%s"',
      async (selectName, optionName, changes) => {
        const onChange = vi.fn();
        const kurz = mockKurz({ name: 'C1.1', lokalitaID: 1 });
        renderEditor([kurz], { isEditing: true, onChange });

        await selectOption(
          await screen.findByRole('combobox', { name: selectName }),
          optionName
        );

        expect(onChange).toHaveBeenCalledWith(kurz, changes);
      }
    );

    it('should report a course marked as planned', async () => {
      const onChange = vi.fn();
      const kurz = mockKurz({ name: 'C1.1', naplanovano: false });
      renderEditor([kurz], { isEditing: true, onChange });

      await userEvent.click(
        await screen.findByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
      );

      expect(onChange).toHaveBeenCalledWith(kurz, { naplanovano: true });
    });

    it('should report a course marked as verified', async () => {
      const onChange = vi.fn();
      const kurz = mockKurz({ name: 'C1.1', technikaID: 2, overeno: false });
      renderEditor([kurz], { isEditing: true, onChange });

      await userEvent.click(
        await screen.findByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
      );

      expect(onChange).toHaveBeenCalledWith(kurz, { overeno: true });
    });
  });

  it('should ask to edit the note of a course', async () => {
    const onEditNote = vi.fn();
    const kurz = mockKurz({ name: 'C1.1' });
    renderEditor([kurz], { isEditing: true, onEditNote });

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Upravit poznámku ke kurzu C1.1',
      })
    );

    expect(onEditNote).toHaveBeenCalledWith(kurz);
  });

  it('should ask to archive a course', async () => {
    const onArchive = vi.fn();
    const kurz = mockKurz({ name: 'C1.1' });
    renderEditor([kurz], { onArchive });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Archivovat kurz C1.1' })
    );

    expect(onArchive).toHaveBeenCalledWith(kurz);
  });

  it('should ask to add a course', async () => {
    const onAdd = vi.fn();
    renderEditor([], { onAdd });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Přidat kurz' })
    );

    expect(onAdd).toHaveBeenCalledOnce();
  });

  it('should not allow archiving or restoring a course while it is disabled', async () => {
    renderEditor([mockKurz({ name: 'C1.1' })], {
      archivedKurzy: [mockKurz({ kurzID: 9, name: 'C1.0', aktivni: false })],
      isArchiveDisabled: true,
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Archivované kurzy (1)' })
    );

    expect(
      screen.getByRole('button', { name: 'Archivovat kurz C1.1' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Obnovit kurz C1.0' })
    ).toBeDisabled();
  });

  it('should say who is editing the patient when the lock could not be taken', async () => {
    renderEditor([mockKurz()], {
      lockFailure: { reason: 'heldByOther', holder: 'Novák Jan' },
    });

    expect(
      await screen.findByText('Pacienta právě upravuje Novák Jan.')
    ).toBeVisible();
  });

  it('should explain that the courses could not be loaded', async () => {
    renderEditor([], { hasLoadError: true });

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  it('should explain that a change could not be saved', async () => {
    renderEditor([mockKurz()], { hasSaveError: true });

    expect(
      await screen.findByText('Změnu kurzu se nepodařilo uložit')
    ).toBeVisible();
  });

  describe('archived courses', () => {
    const archivedKurzy = [
      mockKurz({
        kurzID: 9,
        name: 'C1.0',
        aktivni: false,
        lokalitaName: 'Prostata',
        technikaName: 'VMAT',
        naplanovano: true,
        overeno: false,
      }),
    ];

    it('should not be mentioned when there are none', async () => {
      renderEditor([mockKurz()]);
      await screen.findByRole('grid', { name: 'Aktivní kurzy (1)' });

      expect(
        screen.queryByRole('button', { name: 'Archivované kurzy (0)' })
      ).not.toBeInTheDocument();
    });

    it('should stay collapsed until the user opens them', async () => {
      renderEditor([], { archivedKurzy });

      expect(
        await screen.findByRole('button', { name: 'Archivované kurzy (1)' })
      ).toHaveAttribute('aria-expanded', 'false');
      expect(
        screen.queryByRole('grid', { name: 'Archivované kurzy (1)' })
      ).not.toBeInTheDocument();
    });

    it('should be listed read-only when the user opens them', async () => {
      renderEditor([], { archivedKurzy });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivované kurzy (1)' })
      );

      const table = await screen.findByRole('grid', {
        name: 'Archivované kurzy (1)',
      });
      expect(
        getTableRows(table).map((row) => getCellTexts(row).slice(0, 7))
      ).toEqual([['C1.0', 'Prostata', 'VMAT', '–', 'Ano', 'Ne', '–']]);
    });

    it('should ask to restore a course', async () => {
      const onRestore = vi.fn();
      renderEditor([], { archivedKurzy, onRestore });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivované kurzy (1)' })
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Obnovit kurz C1.0' })
      );

      expect(onRestore).toHaveBeenCalledWith(archivedKurzy[0]);
    });
  });
});

function renderEditor(
  activeKurzy: Array<Kurz>,
  overrides: EditorOverrides = {}
): void {
  renderWithProviders(
    <KurzyEditor
      activeKurzy={activeKurzy}
      archivedKurzy={[]}
      codebooks={KURZ_CODEBOOKS}
      lockFailure={undefined}
      hasLoadError={false}
      hasSaveError={false}
      isEditing={false}
      isStartDisabled={false}
      isFinishDisabled={false}
      isArchiveDisabled={false}
      onBeginEdit={vi.fn()}
      onFinishEdit={vi.fn()}
      onAdd={vi.fn()}
      onChange={vi.fn()}
      onEditNote={vi.fn()}
      onArchive={vi.fn()}
      onRestore={vi.fn()}
      {...overrides}
    />
  );
}
