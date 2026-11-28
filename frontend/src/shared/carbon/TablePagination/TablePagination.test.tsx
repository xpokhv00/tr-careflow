import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { TablePagination } from './TablePagination';

describe('TablePagination', () => {
  it.each([
    [1, '1–1 z 1 záznamu', 'z 1 strany'],
    [3, '1–3 ze 3 záznamů', 'z 1 strany'],
    [45, '1–20 z 45 záznamů', 'ze 3 stran'],
    [120, '1–20 z 120 záznamů', 'z 6 stran'],
  ])(
    'should describe %i items in Czech plural forms',
    (totalItems, itemRange, pageRange) => {
      renderWithProviders(
        <TablePagination
          page={1}
          pageSize={20}
          totalItems={totalItems}
          onChange={vi.fn()}
        />
      );

      expect(screen.getByText(itemRange)).toBeVisible();
      expect(screen.getByText(pageRange)).toBeVisible();
    }
  );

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
        screen.getByRole('button', { name: 'Další stránka' })
      );

      expect(onChange).toHaveBeenCalledWith({ page: 2, pageSize: 20 });
    });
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

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Záznamů na stránku:' }),
        '50'
      );

      expect(onChange).toHaveBeenCalledWith({ page: 1, pageSize: 50 });
    });
  });
});
