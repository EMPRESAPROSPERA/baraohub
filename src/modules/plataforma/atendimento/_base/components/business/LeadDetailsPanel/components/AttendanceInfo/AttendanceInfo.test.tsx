import { render, screen } from '@testing-library/react';
import { AttendanceInfo } from './AttendanceInfo';

describe('AttendanceInfo', () => {
  const mockConversation = {
    id: 'conv-123',
    status: 'assigned',
    conversation_category: 'crm',
    channel: 'whatsapp',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as unknown;

  const mockProps = {
    conversation: mockConversation,
    isEditing: false,
    editedData: {
      lead_origin: '',
      lead_category: '',
      negotiation_value: '',
      conversation_summary: '',
    },
    onEdit: jest.fn(),
    onSave: jest.fn(),
    onCancel: jest.fn(),
    onInputChange: jest.fn(),
  };

  it('should render without crashing', () => {
    render(<AttendanceInfo {...mockProps} />);
    expect(screen.getByText('Informações de Atendimento')).toBeInTheDocument();
  });

  it('should show edit button when not editing', () => {
    render(<AttendanceInfo {...mockProps} />);
    expect(screen.getByText('Editar')).toBeInTheDocument();
  });
});

