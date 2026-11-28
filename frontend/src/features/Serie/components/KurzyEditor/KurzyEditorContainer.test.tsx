import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockArchiveKurz,
  mockCreateKurz,
  mockGetKurzy,
  mockKurz,
  mockRestoreKurz,
  mockUpdateKurz,
} from '../../../../test/mocks/kurz';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { mockKurzyEditorRequests } from '../../test/mocks/serieDetailPage';
import { KurzyEditorContainer } from './KurzyEditorContainer';

describe('KurzyEditorContainer', () => {
  it('should load the active courses of the series with the codebooks', async () => {
    renderWithProviders(<KurzyEditorContainer serieId={5} />, {
      mocks: mockKurzyEditorRequests({
        serieId: 5,
        activeKurzy: [mockKurz({ serieID: 5, name: 'C1.1', technikaID: 2 })],
      }),
    });

    expect(
      await screen.findByRole('textbox', { name: 'Název kurzu C1.1' })
    ).toBeVisible();
    expect(
      await screen.findByRole('option', { name: 'VMAT', selected: true })
    ).toBeVisible();
  });

  describe('when the user adds a course', () => {
    it('should create a course with the default name and show it', async () => {
      const onRequest = vi.fn();
      const created = mockKurz({ kurzID: 2, serieID: 5, name: 'Nový kurz' });
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5 }),
          mockCreateKurz({ serieId: 5, result: created, onRequest }),
          mockGetKurzy({ serieId: 5, archived: false, result: [created] }),
          mockGetKurzy({ serieId: 5, archived: true, result: [] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Přidat kurz' })
      );

      expect(
        await screen.findByRole('textbox', { name: 'Název kurzu Nový kurz' })
      ).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: {
          serieId: 5,
          name: 'Nový kurz',
          naplanovano: false,
          overeno: false,
        },
      });
    });
  });

  describe('when the user changes a course', () => {
    it('should show the change immediately and save the whole course', async () => {
      const onRequest = vi.fn();
      const kurz = mockKurz({
        kurzID: 2,
        serieID: 5,
        name: 'C1.1',
        lokalitaID: 1,
        technikaID: 2,
        overeno: true,
      });
      const saved = { ...kurz, naplanovano: true };
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5, activeKurzy: [kurz] }),
          mockUpdateKurz({ serieId: 5, result: saved, onRequest }),
          mockGetKurzy({ serieId: 5, archived: false, result: [saved] }),
          mockGetKurzy({ serieId: 5, archived: true, result: [] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('checkbox', {
          name: 'Kurz C1.1 je naplánován',
        })
      );

      expect(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
      ).toBeChecked();
      await waitFor(() =>
        expect(onRequest).toHaveBeenCalledWith({
          query: {},
          body: {
            kurzId: 2,
            name: 'C1.1',
            lokalitaId: 1,
            technikaId: 2,
            urychlovacId: null,
            naplanovano: true,
            overeno: true,
            note: null,
          },
        })
      );
    });

    it('should drop the verification when the new technique does not require it', async () => {
      const onRequest = vi.fn();
      const kurz = mockKurz({
        kurzID: 2,
        serieID: 5,
        name: 'C1.1',
        technikaID: 2,
        overeno: true,
      });
      const saved = { ...kurz, technikaID: 1, overeno: false };
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5, activeKurzy: [kurz] }),
          mockUpdateKurz({ serieId: 5, result: saved, onRequest }),
          mockGetKurzy({ serieId: 5, archived: false, result: [saved] }),
          mockGetKurzy({ serieId: 5, archived: true, result: [] }),
        ],
      });
      await screen.findByRole('option', { name: 'VMAT', selected: true });

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Technika kurzu C1.1' }),
        '3D-CRT'
      );

      await waitFor(() =>
        expect(
          screen.getByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
        ).toBeDisabled()
      );
      expect(
        screen.getByRole('checkbox', { name: 'Kurz C1.1 je ověřen' })
      ).not.toBeChecked();
      await waitFor(() =>
        expect(onRequest).toHaveBeenCalledWith({
          query: {},
          body: expect.objectContaining({ technikaId: 1, overeno: false }),
        })
      );
    });

    it('should undo the change and explain the problem when saving fails', async () => {
      const kurz = mockKurz({ kurzID: 2, serieID: 5, name: 'C1.1' });
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5, activeKurzy: [kurz] }),
          mockUpdateKurz({ serieId: 5, result: kurz, status: 500 }),
          mockGetKurzy({ serieId: 5, archived: false, result: [kurz] }),
          mockGetKurzy({ serieId: 5, archived: true, result: [] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('checkbox', {
          name: 'Kurz C1.1 je naplánován',
        })
      );

      expect(
        await screen.findByText('Změnu kurzu se nepodařilo uložit')
      ).toBeVisible();
      await waitFor(() =>
        expect(
          screen.getByRole('checkbox', { name: 'Kurz C1.1 je naplánován' })
        ).not.toBeChecked()
      );
    });
  });

  describe('when the user edits the note of a course', () => {
    it('should save the note and close the dialog', async () => {
      const onRequest = vi.fn();
      const kurz = mockKurz({ kurzID: 2, serieID: 5, name: 'C1.1' });
      const saved = { ...kurz, note: 'Boost' };
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5, activeKurzy: [kurz] }),
          mockUpdateKurz({ serieId: 5, result: saved, onRequest }),
          mockGetKurzy({ serieId: 5, archived: false, result: [saved] }),
          mockGetKurzy({ serieId: 5, archived: true, result: [] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Upravit poznámku ke kurzu C1.1',
        })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Poznámka' }),
        'Boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      );
      expect(screen.getByText('Boost')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: expect.objectContaining({ kurzId: 2, note: 'Boost' }),
      });
    });

    it('should keep the dialog open and explain the problem when saving fails', async () => {
      const kurz = mockKurz({ kurzID: 2, serieID: 5, name: 'C1.1' });
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5, activeKurzy: [kurz] }),
          mockUpdateKurz({ serieId: 5, result: kurz, status: 500 }),
          mockGetKurzy({ serieId: 5, archived: false, result: [kurz] }),
          mockGetKurzy({ serieId: 5, archived: true, result: [] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Upravit poznámku ke kurzu C1.1',
        })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Poznámka' }),
        'Boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(
        await screen.findByText('Poznámku se nepodařilo uložit')
      ).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });
  });

  describe('when the user archives a course', () => {
    it('should move it to the archived courses', async () => {
      const kurz = mockKurz({ kurzID: 2, serieID: 5, name: 'C1.1' });
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5, activeKurzy: [kurz] }),
          mockArchiveKurz({ serieId: 5, kurzId: 2 }),
          mockGetKurzy({ serieId: 5, archived: false, result: [] }),
          mockGetKurzy({
            serieId: 5,
            archived: true,
            result: [{ ...kurz, aktivni: false }],
          }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivovat kurz C1.1' })
      );

      expect(await screen.findByText('Žádné kurzy')).toBeVisible();
      expect(
        await screen.findByRole('button', { name: 'Archivované kurzy (1)' })
      ).toBeVisible();
    });
  });

  describe('when the user restores an archived course', () => {
    it('should move it back to the active courses', async () => {
      const archived = mockKurz({
        kurzID: 2,
        serieID: 5,
        name: 'C1.1',
        aktivni: false,
      });
      renderWithProviders(<KurzyEditorContainer serieId={5} />, {
        mocks: [
          ...mockKurzyEditorRequests({ serieId: 5, archivedKurzy: [archived] }),
          mockRestoreKurz({ serieId: 5, kurzId: 2 }),
          mockGetKurzy({
            serieId: 5,
            archived: false,
            result: [{ ...archived, aktivni: true }],
          }),
          mockGetKurzy({ serieId: 5, archived: true, result: [] }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivované kurzy (1)' })
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Obnovit kurz C1.1' })
      );

      expect(
        await screen.findByRole('textbox', { name: 'Název kurzu C1.1' })
      ).toBeVisible();
      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: 'Archivované kurzy (1)' })
        ).not.toBeInTheDocument()
      );
    });
  });
});
