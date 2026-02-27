import { render, screen } from '@testing-library/react';
import { StatisticsTab } from './StatisticsTab';

describe('StatisticsTab', () => {
  const mockConversation = {
    id: 'conv-123',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as unknown;

  it('should render without crashing', () => {
    render(<StatisticsTab conversation={mockConversation} />);
    expect(screen.getByText('Estatísticas do Lead')).toBeInTheDocument();
  });

  it('should display message count placeholder', () => {
    render(<StatisticsTab conversation={mockConversation} />);
    expect(screen.getByText('Mensagens')).toBeInTheDocument();
  });
});

