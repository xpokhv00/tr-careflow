import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Kurz } from '../../../../api/kurz';
import { mockKurz } from '../../../../test/mocks/kurz';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { KURZ_CODEBOOKS } from '../../test/mocks/serieDetailPage';
import { KurzyEditor } from './KurzyEditor';

type EditorOverrides = Partial<React.ComponentProps<typeof KurzyEditor>>;

describe('KurzyEditor', () => {
  it('should say there are no courses when the series has none', () => {
    renderEditor([]);

    expect(screen.getByText('Aktivní kurzy (0)')).toBeVisible();
    expect(screen.getByText('Žádné kurzy')).toBeVisible();
  });

  it('should show the values of every active course', () => {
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

    expect(screen.getByText('Aktivní kurzy (2)')).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'Název kurzu C1.1' })
    ).toHaveValue('C1.1');
    expect(
      screen.getByRole('combobox', { name: 'Lokalita kurzu C1.1' })
    ).toHaveValue('2');
    expect(
      screen.getByRole('combobox', { name: 'Technika kurzu C1.1' })
    ).toHaveValue('2');
    expect(
      screen.getByRole('combobox', { name: 'Urychlovač kurzu C1.1' })
    ).toHaveValue('1');
    expect(
      screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
    ).not.toBeChecked();
    expect(screen.getByText('Boost')).toBeVisible();
    expect(
      screen.getByRole('combobox', { name: 'Lokalita kurzu C1.2' })
    ).toHaveValue('');
  });

  it('should offer every codebook entry and an empty choice', () => {
    renderEditor([mockKurz({ name: 'C1.1' })]);

    expect(
      within(screen.getByRole('combobox', { name: 'Technika kurzu C1.1' }))
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['—', '3D-CRT', 'VMAT']);
  });

  describe('verification', () => {
    it('should be available for a technique that requires it', () => {
      renderEditor([mockKurz({ name: 'C1.1', technikaID: 2 })]);

      expect(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
      ).toBeEnabled();
    });

    it.each([
      ['a technique that does not require it', 1],
      ['no technique', undefined],
    ])('should not be available for %s', (_description, technikaId) => {
      renderEditor([mockKurz({ name: 'C1.1', technikaID: technikaId })]);

      expect(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
      ).toBeDisabled();
    });
  });

  describe('when the user edits a course', () => {
    it('should report a renamed course when the name field loses focus', async () => {
      const onChange = vi.fn();
      const kurz = mockKurz({ name: 'C1.1' });
      renderEditor([kurz], { onChange });

      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název kurzu C1.1' }),
        ' boost'
      );
      await userEvent.tab();

      expect(onChange).toHaveBeenCalledWith(kurz, { name: 'C1.1 boost' });
    });

    it('should report a renamed course when the user presses Enter', async () => {
      const onChange = vi.fn();
      const kurz = mockKurz({ name: 'C1.1' });
      renderEditor([kurz], { onChange });

      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název kurzu C1.1' }),
        'b{Enter}'
      );

      expect(onChange).toHaveBeenCalledWith(kurz, { name: 'C1.1b' });
    });

    it('should not report a name that was left unchanged or emptied', async () => {
      const onChange = vi.fn();
      renderEditor([mockKurz({ name: 'C1.1' })], { onChange });

      await userEvent.clear(
        screen.getByRole('textbox', { name: 'Název kurzu C1.1' })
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
        renderEditor([kurz], { onChange });

        await userEvent.selectOptions(
          screen.getByRole('combobox', { name: selectName }),
          optionName
        );

        expect(onChange).toHaveBeenCalledWith(kurz, changes);
      }
    );

    it('should report a course marked as planned', async () => {
      const onChange = vi.fn();
      const kurz = mockKurz({ name: 'C1.1', naplanovano: false });
      renderEditor([kurz], { onChange });

      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
      );

      expect(onChange).toHaveBeenCalledWith(kurz, { naplanovano: true });
    });

    it('should report a course marked as verified', async () => {
      const onChange = vi.fn();
      const kurz = mockKurz({ name: 'C1.1', technikaID: 2, overeno: false });
      renderEditor([kurz], { onChange });

      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
      );

      expect(onChange).toHaveBeenCalledWith(kurz, { overeno: true });
    });
  });

  it('should ask to edit the note of a course', async () => {
    const onEditNote = vi.fn();
    const kurz = mockKurz({ name: 'C1.1' });
    renderEditor([kurz], { onEditNote });

    await userEvent.click(
      screen.getByRole('button', { name: 'Upravit poznámku ke kurzu C1.1' })
    );

    expect(onEditNote).toHaveBeenCalledWith(kurz);
  });

  it('should ask to archive a course', async () => {
    const onArchive = vi.fn();
    const kurz = mockKurz({ name: 'C1.1' });
    renderEditor([kurz], { onArchive });

    await userEvent.click(
      screen.getByRole('button', { name: 'Archivovat kurz C1.1' })
    );

    expect(onArchive).toHaveBeenCalledWith(kurz);
  });

  it('should ask to add a course', async () => {
    const onAdd = vi.fn();
    renderEditor([], { onAdd });

    await userEvent.click(screen.getByRole('button', { name: 'Přidat kurz' }));

    expect(onAdd).toHaveBeenCalledOnce();
  });

  it('should not allow adding another course while one is being added', () => {
    renderEditor([], { isAdding: true });

    expect(screen.getByRole('button', { name: 'Přidat kurz' })).toBeDisabled();
  });

  it('should explain that a change could not be saved', () => {
    renderEditor([mockKurz()], { hasSaveError: true });

    expect(screen.getByText('Změnu kurzu se nepodařilo uložit')).toBeVisible();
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

    it('should not be mentioned when there are none', () => {
      renderEditor([mockKurz()]);

      expect(
        screen.queryByRole('button', { name: 'Archivované kurzy (0)' })
      ).not.toBeInTheDocument();
    });

    it('should be listed read-only in a collapsed section', async () => {
      renderEditor([], { archivedKurzy });

      await userEvent.click(
        screen.getByRole('button', { name: 'Archivované kurzy (1)' })
      );

      const row = within(
        screen.getByRole('table', { name: 'Archivované kurzy (1)' })
      ).getAllByRole('row')[1];
      expect(
        within(row!)
          .getAllByRole('cell')
          .slice(0, 7)
          .map((cell) => cell.textContent)
      ).toEqual(['C1.0', 'Prostata', 'VMAT', '–', 'Ano', 'Ne', '–']);
    });

    it('should ask to restore a course', async () => {
      const onRestore = vi.fn();
      renderEditor([], { archivedKurzy, onRestore });

      await userEvent.click(
        screen.getByRole('button', { name: 'Archivované kurzy (1)' })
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
      hasSaveError={false}
      isAdding={false}
      isArchiving={false}
      isRestoring={false}
      onAdd={vi.fn()}
      onChange={vi.fn()}
      onEditNote={vi.fn()}
      onArchive={vi.fn()}
      onRestore={vi.fn()}
      {...overrides}
    />
  );
}
