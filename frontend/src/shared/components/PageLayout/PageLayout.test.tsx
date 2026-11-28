import { Button } from '@ui5/webcomponents-react/Button';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen } from '../../../test/ui5/screen';
import { PageLayout } from './PageLayout';

describe('PageLayout', () => {
  it('should show the title as the heading of the page above its content', async () => {
    renderWithProviders(
      <PageLayout title="Import pacientů">
        <p>Obsah stránky</p>
      </PageLayout>
    );

    expect(
      await screen.findByRole('heading', { name: 'Import pacientů', level: 1 })
    ).toBeVisible();
    expect(screen.getByText('Obsah stránky')).toBeVisible();
  });

  it('should explain the page with the subtitle', () => {
    renderWithProviders(
      <PageLayout
        title="Import pacientů"
        subtitle="Pacienti z externích systémů"
      >
        <p>Obsah stránky</p>
      </PageLayout>
    );

    expect(screen.getByText('Pacienti z externích systémů')).toBeVisible();
  });

  it('should show its content when the content is padded', async () => {
    renderWithProviders(
      <PageLayout title="Statistika" isPadded>
        <p>Obsah stránky</p>
      </PageLayout>
    );

    expect(
      await screen.findByRole('heading', { name: 'Statistika', level: 1 })
    ).toBeVisible();
    expect(screen.getByText('Obsah stránky')).toBeVisible();
  });

  it('should offer the actions of the page', async () => {
    renderWithProviders(
      <PageLayout title="Číselníky" actions={<Button>Nový urychlovač</Button>}>
        <p>Obsah stránky</p>
      </PageLayout>
    );

    expect(
      await screen.findByRole('button', { name: 'Nový urychlovač' })
    ).toBeVisible();
  });
});
