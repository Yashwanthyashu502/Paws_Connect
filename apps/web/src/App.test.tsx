import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('renders Adopt. Don\'t Buy. headline', () => {
    render(<App />);
    expect(screen.getByText(/Adopt\./i)).toBeInTheDocument();
    expect(screen.getByText(/Don't Buy\./i)).toBeInTheDocument();
  });
});
