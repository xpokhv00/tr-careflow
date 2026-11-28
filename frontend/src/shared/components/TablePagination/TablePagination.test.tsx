import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { getOptionNames, selectOption } from '../../../test/ui5/interactions';
import { screen } from '../../../test/ui5/screen';
import { TablePagination } from './TablePagination';

describe('TablePagination', () => {
  it.each([
    [1, 'Strana 1 z 1 (1 záznam)'],
    [3, 'Strana 1 z 1 (3 záznamy)'],
    [45, 'Strana 1 z 3 (45 záznamů)'],
    [120, 'Strana 1 z 6 (120 záznamů)'],
  ])(
    'should describe %i items in Czech plural forms',
    (totalItems, summary) => {
      renderWithProviders(
        <TablePagination
          page={1}
          pageSize={20}
          totalItems={totalItems}
          onChange={vi.fn()}
        />
      );

      expect(screen.getByText(summary)).toBeVisible();
    }
  );

  it('should show one page when there are no items', () => {
    renderWithProviders(
      <TablePagination
        page={1}
        pageSize={20}
        totalItems={0}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText('Strana 1 z 1 (0 záznamů)')).toBeVisible();
  });

  it('should not offer to leave the only page', async () => {
    renderWithProviders(
      <TablePagination
        page={1}
        pageSize={20}
        totalItems={3}
        onChange={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('button', { name: 'Předchozí stránka' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Další stránka' })
    ).toBeDisabled();
  });

  describe('when the user goes to the next page', () => {
    it('should report the next page with the current page size', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <TablePagination
          page={1}
          pageSize={20}
          totalItems={45}
          onChange={onChange}
        />
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Další stránka' })
      );

      expect(onChange).toHaveBeenCalledWith({ page: 2, pageSize: 20 });
    });
  });

  describe('when the user goes to the previous page', () => {
    it('should report the previous page with the current page size', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <TablePagination
          page={3}
          pageSize={20}
          totalItems={45}
          onChange={onChange}
        />
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Předchozí stránka' })
      );

      expect(onChange).toHaveBeenCalledWith({ page: 2, pageSize: 20 });
      expect(
        screen.getByRole('button', { name: 'Další stránka' })
      ).toBeDisabled();
    });
  });

  it('should offer the page sizes with the current one chosen', async () => {
    renderWithProviders(
      <TablePagination
        page={1}
        pageSize={50}
        totalItems={120}
        onChange={vi.fn()}
      />
    );

    const pageSize = await screen.findByRole('combobox', {
      name: 'Záznamů na stránku:',
    });

    expect(pageSize).toHaveTextContent('50');
    expect(await getOptionNames(pageSize)).toEqual(['20', '50', '100']);
  });

  describe('when the user changes the page size', () => {
    it('should report the new page size and return to the first page', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <TablePagination
          page={2}
          pageSize={20}
          totalItems={120}
          onChange={onChange}
        />
      );

      await selectOption(
        await screen.findByRole('combobox', { name: 'Záznamů na stránku:' }),
        '50'
      );

      expect(onChange).toHaveBeenCalledWith({ page: 1, pageSize: 50 });
    });
  });
});
