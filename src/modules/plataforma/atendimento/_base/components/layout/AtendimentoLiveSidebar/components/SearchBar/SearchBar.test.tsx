import { render, screen, fireEvent } from '@testing-library/react';
import { SearchBar } from './SearchBar';

describe('SearchBar', () => {
  it('should render with placeholder', () => {
    render(<SearchBar value="" onChange={jest.fn()} />);
    expect(screen.getByPlaceholderText('🔍 Buscar conversas...')).toBeInTheDocument();
  });

  it('should call onChange when typing', () => {
    const onChange = jest.fn();
    render(<SearchBar value="" onChange={onChange} />);
    
    const input = screen.getByPlaceholderText('🔍 Buscar conversas...');
    fireEvent.change(input, { target: { value: 'test' } });
    
    expect(onChange).toHaveBeenCalled();
  });
});

