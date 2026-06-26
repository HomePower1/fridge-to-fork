// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

// Flush the async store load so the initial state settles inside act().
async function renderApp() {
  render(<App />);
  await screen.findByRole('heading', { name: 'Fridge-to-Fork' });
}

describe('Fridge-to-Fork app', () => {
  it('renders the hero and an empty state on first load', async () => {
    await renderApp();
    expect(screen.getByText(/before they become waste/i)).toBeTruthy();
    expect(screen.getByText(/your fridge is empty/i)).toBeTruthy();
  });

  it('loads the demo fridge, groups by urgency, recommends meals and updates impact', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getAllByRole('button', { name: /load demo fridge/i })[0]);

    expect(screen.getByRole('heading', { name: /Use Today/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Use Soon/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Fresh/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Pantry Stable/i })).toBeTruthy();

    expect(screen.getAllByText('Chicken Breast').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Chicken Spinach Rice Bowl' })).toBeTruthy();

    const totalCard = screen.getByText('Ingredients tracked').closest('.impact-card');
    expect(within(totalCard as HTMLElement).getByText('10')).toBeTruthy();
  });

  it('adds an ingredient via the form and generates meal ideas on demand', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.type(screen.getByLabelText('Name'), 'spinach');
    await user.click(screen.getByRole('button', { name: /add to fridge/i }));

    expect(screen.getAllByText('Spinach').length).toBeGreaterThan(0);
    expect(screen.queryByText(/your fridge is empty/i)).toBeNull();

    await user.click(screen.getByRole('button', { name: /generate meal ideas/i }));
    await waitFor(() => {
      expect(screen.getByText(/matching recipe/i)).toBeTruthy();
    });
  });

  it('cooks a meal, removes the consumed items and records cumulative impact', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getAllByRole('button', { name: /load demo fridge/i })[0]);

    const card = screen
      .getByRole('heading', { name: 'Chicken Spinach Rice Bowl' })
      .closest('.recipe-card') as HTMLElement;
    await user.click(within(card).getByRole('button', { name: /cook this meal/i }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /i cooked this/i }));

    // Cumulative cook impact appears and the success toast shows.
    expect(screen.getByText('Meals cooked')).toBeTruthy();
    expect(screen.getByText(/Cooked Chicken Spinach Rice Bowl/i)).toBeTruthy();
  });

  it('scans a sample receipt and adds the recognized items to the fridge', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByRole('button', { name: /scan receipt/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /try a sample receipt/i }));
    await user.click(screen.getByRole('button', { name: /add 9 items to fridge/i }));

    expect(screen.getByText(/added 9 items/i)).toBeTruthy();
    expect(screen.getAllByText('Avocado').length).toBeGreaterThan(0);
  });

  it('edits an ingredient in place', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getAllByRole('button', { name: /load demo fridge/i })[0]);
    await user.click(screen.getByRole('button', { name: /edit chicken breast/i }));

    const dialog = screen.getByRole('dialog');
    const qty = within(dialog).getByLabelText('Quantity');
    await user.clear(qty);
    await user.type(qty, '5');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    expect(screen.getByText('5 fillets')).toBeTruthy();
  });

  it('undoes a delete from the toast', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getAllByRole('button', { name: /load demo fridge/i })[0]);
    expect(screen.getByRole('button', { name: /remove chicken breast/i })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /remove chicken breast/i }));
    expect(screen.queryByRole('button', { name: /remove chicken breast/i })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('button', { name: /remove chicken breast/i })).toBeTruthy();
  });

  it('resets the inventory back to the empty state', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getAllByRole('button', { name: /load demo fridge/i })[0]);
    expect(screen.getAllByText('Chicken Breast').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /reset inventory/i }));
    expect(screen.getByText(/your fridge is empty/i)).toBeTruthy();
    expect(screen.queryByText('Chicken Breast')).toBeNull();
  });
});
