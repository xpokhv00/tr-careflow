import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@ui5/webcomponents-react/Button';
import { Dialog } from '@ui5/webcomponents-react/Dialog';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import { Option } from '@ui5/webcomponents-react/Option';
import { Select } from '@ui5/webcomponents-react/Select';
import { Tab } from '@ui5/webcomponents-react/Tab';
import { TabContainer } from '@ui5/webcomponents-react/TabContainer';
import { describe, expect, it } from 'vitest';
import { screen, within } from './screen';

describe('screen', () => {
  describe('ByRole', () => {
    it('should find the native element inside a UI5 component by its accessible name', async () => {
      render(<Button>Uložit</Button>);

      const button = await screen.findByRole('button', { name: 'Uložit' });

      expect(button.tagName).toBe('BUTTON');
      expect(button.getRootNode()).toBeInstanceOf(ShadowRoot);
    });

    it('should find an element of the page itself as Testing Library does', () => {
      render(<button>Uložit</button>);

      expect(screen.getByRole('button', { name: 'Uložit' })).toBeVisible();
    });

    it('should use the Czech texts of UI5 in accessible names', async () => {
      render(
        <MessageStrip design="Negative" hideCloseButton>
          Uložení se nezdařilo
        </MessageStrip>
      );

      expect(
        await screen.findByRole('note', {
          name: 'Pruh chybových zpráv Uložení se nezdařilo',
        })
      ).toBeVisible();
    });

    it('should not find the options of a select until the user opens it', async () => {
      render(<UserSelect />);
      const select = await screen.findByRole('combobox', { name: 'Uživatel' });

      expect(screen.queryAllByRole('option')).toEqual([]);

      await userEvent.click(select);

      expect(screen.getAllByRole('option')).toHaveLength(2);
    });

    it('should find what is otherwise hidden when asked to include hidden elements', async () => {
      render(<UserSelect />);
      await screen.findByRole('combobox', { name: 'Uživatel' });

      expect(screen.getAllByRole('option', { hidden: true })).toHaveLength(2);
    });

    it('should find only the content of the selected tab', async () => {
      render(
        <TabContainer>
          <Tab text="Ke zpracování">
            <button>Zpracovat</button>
          </Tab>
          <Tab text="Historie">
            <button>Filtrovat</button>
          </Tab>
        </TabContainer>
      );
      await screen.findByRole('tab', { name: 'Ke zpracování' });

      expect(screen.getByRole('button', { name: 'Zpracovat' })).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Filtrovat' })
      ).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('tab', { name: 'Historie' }));

      expect(screen.getByRole('button', { name: 'Filtrovat' })).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Zpracovat' })
      ).not.toBeInTheDocument();
    });

    it('should not find the live regions UI5 keeps for screen readers', async () => {
      render(
        <>
          <UserSelect />
          <p role="alert">Chyba</p>
        </>
      );
      await screen.findByRole('combobox', { name: 'Uživatel' });

      expect(screen.getByRole('alert')).toHaveTextContent('Chyba');
    });

    it('should not find what an ancestor outside its shadow root hides', async () => {
      render(
        <div aria-hidden="true">
          <Button>Skryté</Button>
        </div>
      );
      await screen.findByText('Skryté');

      expect(
        screen.queryByRole('button', { name: 'Skryté' })
      ).not.toBeInTheDocument();
    });
  });

  describe('ByLabelText', () => {
    it('should find the native input of a UI5 field by the text of its label', async () => {
      render(
        <>
          <Label for="name">Název série</Label>
          <Input id="name" value="C1" />
        </>
      );

      expect(await screen.findByLabelText('Název série')).toHaveValue('C1');
    });
  });

  describe('ByText', () => {
    it('should find a text that a UI5 component renders from a property', async () => {
      render(
        <Dialog open headerText="Výsledek zpracování">
          <p>Založen pacient</p>
        </Dialog>
      );

      expect(await screen.findByText('Výsledek zpracování')).toBeVisible();
    });

    it('should not find a text inside a closed dialog', async () => {
      render(
        <>
          <Button>Otevřít</Button>
          <Dialog headerText="Výsledek zpracování">
            <p>Založen pacient</p>
          </Dialog>
        </>
      );
      await screen.findByRole('button', { name: 'Otevřít' });

      expect(screen.queryByText('Založen pacient')).not.toBeInTheDocument();
    });
  });

  describe('ByPlaceholderText, ByDisplayValue and ByTitle', () => {
    it('should find the native element and not the UI5 elements that repeat the attribute', async () => {
      render(<Input placeholder="např. C1" value="C2" />);

      const input = await screen.findByPlaceholderText('např. C1');

      expect(input.tagName).toBe('INPUT');
      expect(screen.getByDisplayValue('C2')).toBe(input);
    });
  });

  describe('getBy and queryBy', () => {
    it('should explain what is missing and print the page with its shadow roots', async () => {
      render(<Button>Uložit</Button>);
      await screen.findByRole('button', { name: 'Uložit' });

      expect(() => screen.getByRole('button', { name: 'Zrušit' })).toThrow(
        /Unable to find an element with the role "button" and name "Zrušit"\.[^]*<shadow-root>[^]*aria-label[^]*Uložit/
      );
    });

    it('should refuse to choose between several matches', async () => {
      render(
        <>
          <Button>Uložit</Button>
          <Button>Uložit</Button>
        </>
      );
      await screen.findAllByRole('button', { name: 'Uložit' });

      expect(() => screen.getByRole('button', { name: 'Uložit' })).toThrow(
        'Found 2 elements with the role "button" and name "Uložit".'
      );
      expect(() => screen.queryByRole('button', { name: 'Uložit' })).toThrow(
        'Found 2 elements with the role "button" and name "Uložit".'
      );
    });

    it('should return nothing from queryBy when there is no match', () => {
      render(<p>Text</p>);

      expect(screen.queryByText('Jiný text')).toBeNull();
      expect(screen.queryAllByText('Jiný text')).toEqual([]);
    });
  });

  describe('findBy', () => {
    it('should give up with the same explanation when nothing appears', async () => {
      render(<p>Text</p>);

      await expect(
        screen.findByText('Jiný text', {}, { timeout: 50 })
      ).rejects.toThrow('Unable to find an element with the text "Jiný text".');
    });
  });

  describe('within', () => {
    it('should search only inside the given element, including what is slotted into it', async () => {
      render(
        <>
          <Button>Zavřít</Button>
          <Dialog open headerText="Výsledek" footer={<Button>Zavřít</Button>}>
            <p>Založen pacient</p>
          </Dialog>
        </>
      );

      const dialog = await screen.findByRole('dialog', { name: 'Výsledek' });

      expect(screen.getAllByRole('button', { name: 'Zavřít' })).toHaveLength(2);
      expect(
        within(dialog).getAllByRole('button', { name: 'Zavřít' })
      ).toHaveLength(1);
      expect(within(dialog).getByText('Založen pacient')).toBeVisible();
    });

    it('should search the shadow root of a UI5 element it is given', async () => {
      render(<Button>Uložit</Button>);
      const host = await screen.findByText('Uložit');

      expect(
        within(host).getByRole('button', { name: 'Uložit' })
      ).toBeVisible();
    });
  });
});

const UserSelect: React.FC = () => (
  <>
    <Label for="user">Uživatel</Label>
    <Select id="user">
      <Option value="1">Novák Jan</Option>
      <Option value="2">Dvořák Karel</Option>
    </Select>
  </>
);
