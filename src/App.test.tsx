// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';

afterEach(cleanup);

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

  it('rejects a keyword guess and pauses repeat claims for staff review', async () => {
    const user = userEvent.setup();
    render(<App />);
    const review = () => screen.getAllByRole('button', { name: 'Review match' })[0];
    await user.click(review());
    await user.type(screen.getByLabelText('Your answer'), 'moonlight scratch');
    await user.click(screen.getByRole('button', { name: 'Check my answer' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/Claim paused for staff review/));

    await user.click(review());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/demo claim is paused/i);
  });

  it('rejects unsupported report photo formats with an accessible message', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);
    await user.click(screen.getByRole('button', { name: /I lost something/i }));
    const input = screen.getByLabelText(/Item photo \(optional\)/);
    await user.upload(input, new File(['<svg/>'], 'clue.svg', { type: 'image/svg+xml' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/Choose a JPG, PNG, or WebP/));
  });

  it('shows operations counts derived from the sample reports', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Operations' }));
    expect(screen.getByText(/Illustrative workspace records/)).toBeInTheDocument();
    const reportCard = screen.getByText('Reports in demo').closest('.stat-card');
    expect(reportCard).not.toBeNull();
    expect(within(reportCard as HTMLElement).getByText('9')).toBeInTheDocument();
    expect(screen.getByText('Reports by zone')).toBeInTheDocument();
  });

  it('accepts the matching private clue and records a demo handover state', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getAllByRole('button', { name: 'Review match' })[0]);
    await user.type(screen.getByLabelText('Your answer'), 'small moon engraving under lid');
    await user.click(screen.getByRole('button', { name: 'Check my answer' }));
    expect(screen.getByRole('heading', { name: 'A safe return is ready.' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open recovery desk' }));
    expect(screen.getByRole('heading', { name: 'Recovery desk' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm demo handover' }));
    expect(screen.getByRole('button', { name: 'Demo handover confirmed' })).toBeDisabled();
    expect(screen.getByText('Demo receipt created')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review demo receipt' }));
    expect(screen.getByText(/Sample receipt · LF-2042/)).toBeInTheDocument();
  });
});
