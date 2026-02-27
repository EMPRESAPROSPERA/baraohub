import { fireEvent, render, screen } from '@testing-library/react';
import { FilterButtons } from './FilterButtons';

describe('FilterButtons', () => {
  const mockCounts = {
    todas: 10,
    fila: 5,
    ativas: 3,
    crm: 2,
    pos: 1,
  };

  it('should render all filter buttons', () => {
    render(<FilterButtons activeFilter="todas" counts={mockCounts} onChange={jest.fn()} />);
    
    expect(screen.getByText('Todas')).toBeInTheDocument();
    expect(screen.getByText('Fila')).toBeInTheDocument();
    expect(screen.getByText('Ativas')).toBeInTheDocument();
    expect(screen.getByText('CRM')).toBeInTheDocument();
    expect(screen.getByText('Pós')).toBeInTheDocument();
  });

  it('should display counts correctly', () => {
    render(<FilterButtons activeFilter="todas" counts={mockCounts} onChange={jest.fn()} />);
    
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('should call onChange when clicking filter', () => {
    const onChange = jest.fn();
    render(<FilterButtons activeFilter="todas" counts={mockCounts} onChange={onChange} />);
    
    fireEvent.click(screen.getByText('Fila'));
    expect(onChange).toHaveBeenCalledWith('fila');
  });
});

