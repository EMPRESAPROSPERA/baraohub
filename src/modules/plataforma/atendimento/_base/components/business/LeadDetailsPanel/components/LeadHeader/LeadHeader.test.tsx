import { render, screen } from '@testing-library/react';
import { LeadHeader } from './LeadHeader';

describe('LeadHeader', () => {
  it('should render with client name', () => {
    render(<LeadHeader clientName="João Silva" />);
    expect(screen.getByText('João Silva')).toBeInTheDocument();
  });

  it('should display initial in avatar', () => {
    render(<LeadHeader clientName="João Silva" />);
    expect(screen.getByText('J')).toBeInTheDocument();
  });
});
