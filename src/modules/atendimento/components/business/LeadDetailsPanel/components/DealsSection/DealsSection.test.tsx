import { render, screen } from '@testing-library/react';
import { DealsSection } from './DealsSection';

describe('DealsSection', () => {
  const mockProps = {
    conversationId: 'conv-123',
    negocioId: null,
    onCreate: jest.fn(),
  };

  it('should render without crashing', () => {
    render(<DealsSection {...mockProps} />);
    expect(screen.getByText('Negócios')).toBeInTheDocument();
  });

  it('should show "Nenhum negócio vinculado" when no deals', () => {
    render(<DealsSection {...mockProps} />);
    expect(screen.getByText('Nenhum negócio vinculado.')).toBeInTheDocument();
  });
});

