// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';

afterEach(cleanup);

describe('accessibility smoke checks', () => {
  document.documentElement.lang = 'en';
  document.title = 'Foundry · Lost & Found Detective';
  it('has no axe violations on the main overview', async () => {
    render(<App />);
    const result = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
    expect(result.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });

  it('keeps the report dialog labelled and keyboard reachable', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getAllByRole('button', { name: /I found something/i })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Log a found item' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByLabelText('What is it?')).toBeInTheDocument();
    const result = await axe.run(dialog, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
    expect(result.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });
});
