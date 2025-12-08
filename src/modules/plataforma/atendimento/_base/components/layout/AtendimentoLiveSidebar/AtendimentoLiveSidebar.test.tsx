import { render, screen } from '@testing-library/react';
import { AtendimentoLiveSidebar } from './AtendimentoLiveSidebar';

// TODO: Configurar mocks para hooks

describe('AtendimentoLiveSidebar', () => {
  const mockProps = {
    instance: 'test-instance',
    allConversations: [],
    queueConversations: [],
    activeConversations: [],
    selected: null,
    onSelectConversation: jest.fn(),
  };

  it('should render without crashing', () => {
    // TODO: Adicionar mocks necessários
    render(<AtendimentoLiveSidebar {...mockProps} />);
    expect(true).toBe(true);
  });

  it('should show message when no instance selected', () => {
    render(<AtendimentoLiveSidebar {...mockProps} instance="" />);
    expect(screen.getByText(/Selecione\/ative uma instância/)).toBeInTheDocument();
  });
});

