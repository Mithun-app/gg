// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('core recovery journeys', () => {
  it('opens a lost report with venue-aware location guidance', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /I lost something/i }));
    expect(screen.getByRole('heading', { name: 'Tell us what you lost' })).toBeInTheDocument();
    expect(screen.getByText(/Venue zones use estimated walking paths/)).toBeInTheDocument();
    expect(screen.getByText(/Private ownership clue/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Where did you last see it/), 'West quad');
    expect(screen.getByLabelText(/Where did you last see it/)).toHaveValue('West quad');
  });

  it('flags a wrong answer, accepts the owner clue and opens handover', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getAllByRole('button', { name: 'Review match' })[0]);
    await user.type(screen.getByLabelText('Your answer'), 'plain steel cap');
    await user.click(screen.getByRole('button', { name: 'Check my answer' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/Claim paused/));

    await user.click(screen.getAllByRole('button', { name: 'Review match' })[0]);
    await user.type(screen.getByLabelText('Your answer'), 'small moon engraving under lid');
    await user.click(screen.getByRole('button', { name: 'Check my answer' }));
    expect(screen.getByRole('heading', { name: 'A safe return is ready.' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open recovery desk' }));
    expect(screen.getByRole('heading', { name: 'Recovery desk' })).toBeInTheDocument();
  });
});
