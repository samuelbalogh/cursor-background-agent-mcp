// Global test setup for Jest

// Mock fetch globally for tests
const mockFetch = jest.fn();
global.fetch = mockFetch as any;

// Mock environment variables for tests
process.env.CURSOR_API_KEY = 'test-api-key';
process.env.PORT = '3001';

// Reset mocks before each test
beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockClear();
});