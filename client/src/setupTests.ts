import '@testing-library/jest-dom';
import { beforeAll, afterEach, afterAll } from 'vitest';
import { server } from './mocks/server';

// Setup MSW before tests run
beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));

// Reset handlers between each test
afterEach(() => server.resetHandlers());

// Clean up once tests are complete
afterAll(() => server.close());