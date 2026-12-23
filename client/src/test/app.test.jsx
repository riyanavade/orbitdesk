import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SafeMarkdown from '../components/common/SafeMarkdown';
import EmptyState from '../components/common/EmptyState';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import Landing from '../pages/Landing';
import { formatDuration, formatTimer, getInitials } from '../utils/formatters';

vi.mock('../services/authService', () => ({
  authService: {
    me: vi.fn().mockRejectedValue(new Error('unauth')),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
  userService: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}));

describe('OrbitDesk Frontend Tests', () => {
  it('formats timers, durations, and initials accurately', () => {
    expect(formatTimer(1500)).toBe('25:00');
    expect(formatTimer(65)).toBe('01:05');
    expect(formatDuration(90)).toBe('1h 30m');
    expect(formatDuration(25)).toBe('25m');
    expect(getInitials('Aarav Patel')).toBe('AP');
    expect(getInitials('Orbit')).toBe('O');
  });

  it('SafeMarkdown renders formatting safely without executing HTML tags', () => {
    const { container } = render(
      <SafeMarkdown content={'## Heading\n- **Bold** item\n<script>alert(1)</script>'} />
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Heading' })).toBeInTheDocument();
    expect(screen.getByText('Bold').tagName).toBe('STRONG');
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument();
  });

  it('EmptyState renders title, description, and action', () => {
    render(
      <EmptyState
        title="No tasks yet"
        description="Start by adding your first task."
        action={<button type="button">Add Task</button>}
      />
    );
    expect(screen.getByText('No tasks yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Task' })).toBeInTheDocument();
  });

  it('Landing page renders hero headline, navigation, and CTA buttons', async () => {
    render(
      <MemoryRouter>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <Landing />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText(/one unified orbit/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get Started Free/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Login/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Explore Features/i })).toBeInTheDocument();
  });
});
