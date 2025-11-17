import { render, screen } from '@testing-library/react';
import { ActionButtons } from './ActionButtons';

describe('ActionButtons', () => {
  it('should render conversation number', () => {
    render(<ActionButtons conversationNumber="123456" />);
    expect(screen.getByText(/Conversa Nº A123456/)).toBeInTheDocument();
  });
});

