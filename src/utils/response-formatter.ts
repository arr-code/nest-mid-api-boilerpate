// Standardized API response format utility
export interface ApiResponse<T = any> {
  code: string;
  message: string;
  data: T;
}

export class ResponseFormatter {
  /**
   * Create a successful response
   */
  static success<T>(data: T, message = 'Success'): ApiResponse<T> {
    return {
      code: 'SUCCESS',
      message,
      data,
    };
  }

  /**
   * Create an error response
   */
  static error(message: string, code = 'ERROR', data: any = null): ApiResponse {
    return {
      code,
      message,
      data,
    };
  }

  /**
   * Create a validation error response
   */
  static validationError(message: string, data: any = null): ApiResponse {
    return {
      code: 'VALIDATION_ERROR',
      message,
      data,
    };
  }

  /**
   * Create a not found response
   */
  static notFound(message = 'Resource not found'): ApiResponse {
    return {
      code: 'NOT_FOUND',
      message,
      data: null,
    };
  }

  /**
   * Create an unauthorized response
   */
  static unauthorized(message = 'Unauthorized access'): ApiResponse {
    return {
      code: 'UNAUTHORIZED',
      message,
      data: null,
    };
  }

  /**
   * Create a forbidden response
   */
  static forbidden(message = 'Access forbidden'): ApiResponse {
    return {
      code: 'FORBIDDEN',
      message,
      data: null,
    };
  }

  /**
   * Create an internal server error response
   */
  static internalError(message = 'Internal server error'): ApiResponse {
    return {
      code: 'INTERNAL_ERROR',
      message,
      data: null,
    };
  }

  /**
   * Create a timeout error response
   */
  static timeout(message = 'Request timeout'): ApiResponse {
    return {
      code: 'TIMEOUT',
      message,
      data: null,
    };
  }
}