// Unit tests for response formatter
import { ResponseFormatter } from './response-formatter';

describe('ResponseFormatter', () => {
  describe('success', () => {
    it('should create a success response with default message', () => {
      const data = { id: 1, name: 'Test' };
      const response = ResponseFormatter.success(data);
      
      expect(response.code).toBe('SUCCESS');
      expect(response.message).toBe('Success');
      expect(response.data).toEqual(data);
    });

    it('should create a success response with custom message', () => {
      const data = { id: 1 };
      const message = 'Custom success message';
      const response = ResponseFormatter.success(data, message);
      
      expect(response.code).toBe('SUCCESS');
      expect(response.message).toBe(message);
      expect(response.data).toEqual(data);
    });
  });

  describe('error', () => {
    it('should create an error response with default code', () => {
      const message = 'Something went wrong';
      const response = ResponseFormatter.error(message);
      
      expect(response.code).toBe('ERROR');
      expect(response.message).toBe(message);
      expect(response.data).toBeNull();
    });

    it('should create an error response with custom code and data', () => {
      const message = 'Validation failed';
      const code = 'VALIDATION_ERROR';
      const data = { field: 'email', error: 'Invalid format' };
      const response = ResponseFormatter.error(message, code, data);
      
      expect(response.code).toBe(code);
      expect(response.message).toBe(message);
      expect(response.data).toEqual(data);
    });
  });

  describe('specific error types', () => {
    it('should create validation error response', () => {
      const message = 'Invalid input';
      const response = ResponseFormatter.validationError(message);
      
      expect(response.code).toBe('VALIDATION_ERROR');
      expect(response.message).toBe(message);
    });

    it('should create not found response', () => {
      const response = ResponseFormatter.notFound();
      
      expect(response.code).toBe('NOT_FOUND');
      expect(response.message).toBe('Resource not found');
    });

    it('should create unauthorized response', () => {
      const response = ResponseFormatter.unauthorized();
      
      expect(response.code).toBe('UNAUTHORIZED');
      expect(response.message).toBe('Unauthorized access');
    });

    it('should create timeout response', () => {
      const response = ResponseFormatter.timeout();
      
      expect(response.code).toBe('TIMEOUT');
      expect(response.message).toBe('Request timeout');
    });
  });
});