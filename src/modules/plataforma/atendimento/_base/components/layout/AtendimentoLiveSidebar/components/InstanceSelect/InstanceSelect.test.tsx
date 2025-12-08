import { render, screen } from '@testing-library/react';
import { InstanceSelect } from './InstanceSelect';

describe('InstanceSelect', () => {
  it('should render without crashing', () => {
    render(
      <InstanceSelect 
        value="all" 
        onChange={jest.fn()} 
        instances={['instance1', 'instance2']} 
        currentInstance="instance1"
      />
    );
    expect(true).toBe(true);
  });
});

