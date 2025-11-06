import { render, screen, fireEvent } from '@testing-library/react';
import { SummaryField } from './SummaryField';

describe('SummaryField', () => {
  it('should render textarea with value', () => {
    render(<SummaryField value="Test summary" onChange={jest.fn()} onSave={jest.fn()} isSaving={false} />);
    expect(screen.getByDisplayValue('Test summary')).toBeInTheDocument();
  });

  it('should call onChange when typing', () => {
    const onChange = jest.fn();
    render(<SummaryField value="" onChange={onChange} onSave={jest.fn()} isSaving={false} />);
    
    const textarea = screen.getByPlaceholderText(/Resumo das principais/);
    fireEvent.change(textarea, { target: { value: 'New summary' } });
    
    expect(onChange).toHaveBeenCalled();
  });
});

