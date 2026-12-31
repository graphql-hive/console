import { render, screen } from '@testing-library/react';
import { ChannelTest } from './channel-test';

const labels = { test: 'Send a test', sending: 'Sending…' };

describe('ChannelTest', () => {
  it('keeps the focus on its button while the test is on its way', () => {
    const { rerender } = render(<ChannelTest onTest={() => undefined} labels={labels} />);
    const button = screen.getByRole('button', { name: 'Send a test' });
    button.focus();

    rerender(<ChannelTest state="sending" onTest={() => undefined} labels={labels} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sending…' }));
  });
});
