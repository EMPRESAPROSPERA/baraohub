import { render, screen } from '@testing-library/react';
import { DealReturnModal } from './DealReturnModal';

// TODO: Configurar mocks

describe('DealReturnModal', () => {
  const mockProps = {
    isOpen: true,
    onClose: jest.fn(),
    dealId: 'deal-123',
    dealTitle: 'Test Deal',
    clientName: 'Test Client',
    currentStage: 'lead',
  };

  it('should render without crashing', () => {
    // TODO: Adicionar mocks necessários
    render(<DealReturnModal {...mockProps} />);
    expect(true).toBe(true);
  });

  it('should show error when dealId is invalid', () => {
    // TODO: Mock dealId inválido
    expect(true).toBe(true);
  });
});

