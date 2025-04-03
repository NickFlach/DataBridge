import '@testing-library/jest-dom';
import { beforeAll, afterEach, afterAll, vi } from 'vitest';
import { server } from './mocks/server';

// Set up a test URL for testing
globalThis.window = globalThis.window || Object.create(window);
Object.defineProperty(window, 'location', {
  value: {
    origin: 'http://localhost:3000',
    protocol: 'http:',
    host: 'localhost:3000',
    hostname: 'localhost',
    port: '3000',
    pathname: '/',
    href: 'http://localhost:3000/',
  },
  writable: true
});

// Mock fetch to resolve base URL issues with MSW
const originalFetch = global.fetch;
global.fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
  // Ensure URL has correct base
  if (typeof input === 'string' && !input.startsWith('http')) {
    const url = new URL(input, 'http://localhost:3000');
    return originalFetch(url.toString(), init);
  }
  return originalFetch(input, init);
}) as typeof global.fetch;

// Setup MSW before tests run, but with bypass to let our direct mocks work
beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));

// Reset handlers between each test
afterEach(() => {
  server.resetHandlers();
  vi.clearAllMocks(); // Clear all mocks between tests
});

// Clean up once tests are complete
afterAll(() => server.close());