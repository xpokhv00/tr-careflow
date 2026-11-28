import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@ui5/webcomponents-react/Button';
import { Dialog } from '@ui5/webcomponents-react/Dialog';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { screen } from './screen';
import { waitForUi5 } from './waitForUi5';

describe('waitForUi5', () => {
  it('should let UI5 render what React has just mounted', async () => {
    render(<Counter />);

    expect(
      screen.queryByRole('button', { name: 'Vybráno 0' })
    ).not.toBeInTheDocument();

    await waitForUi5();

    expect(screen.getByRole('button', { name: 'Vybráno 0' })).toBeEnabled();
  });

  it('should be awaited automatically by every user event', async () => {
    render(<Counter />);
    await waitForUi5();

    await userEvent.click(screen.getByRole('button', { name: 'Vybráno 0' }));

    expect(screen.getByRole('button', { name: 'Vybráno 1' })).toBeDisabled();
  });

  it('should be awaited automatically for the components a user event brings up', async () => {
    render(<Counter />);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Vybráno 0' })
    );

    await userEvent.click(screen.getByText('Zobrazit'));

    expect(screen.getByRole('dialog', { name: 'Výběr' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Zavřít' })).toBeEnabled();
  });

  it('should be awaited automatically before a findBy query looks at the page', async () => {
    const { rerender } = render(<Button>Uložit</Button>);
    await screen.findByRole('button', { name: 'Uložit' });

    rerender(<Button disabled>Uložit</Button>);

    expect(
      await screen.findByRole('button', { name: 'Uložit' })
    ).toBeDisabled();
  });
});

const Counter: React.FC = () => {
  const [count, setCount] = useState(0);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Button disabled={count > 0} onClick={() => setCount(count + 1)}>
        {`Vybráno ${count}`}
      </Button>
      <button onClick={() => setIsDialogOpen(true)}>Zobrazit</button>
      {isDialogOpen && (
        <Dialog open headerText="Výběr" footer={<Button>Zavřít</Button>}>
          <p>{`Vybráno ${count}`}</p>
        </Dialog>
      )}
    </>
  );
};
