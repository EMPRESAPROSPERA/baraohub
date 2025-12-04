import { render, screen } from '@testing-library/react';
import { SellerSelect } from './SellerSelect';

describe('SellerSelect', () => {
  const mockSellers = [
    { id: '1', name: 'João', role: 'vendedor', chatCount: 5 },
    { id: '2', name: 'Maria', role: 'admin', chatCount: 3 },
  ];

  const mockProps = {
    value: 'all',
    onChange: jest.fn(),
    sellers: mockSellers,
    allConversations: [],
    selectedInstance: 'all',
    adminAccordionOpen: false,
    vendedoresAccordionOpen: false,
    onAdminAccordionToggle: jest.fn(),
    onVendedoresAccordionToggle: jest.fn(),
  };

  it('should render without crashing', () => {
    render(<SellerSelect {...mockProps} />);
    expect(true).toBe(true);
  });
});

