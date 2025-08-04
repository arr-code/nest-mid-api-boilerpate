# NestJS Middle API Boilerplate

A clean and minimal NestJS boilerplate for a middle API service that forwards requests to external APIs with standardized responses.

## Features

- 🚀 **Latest NestJS** framework
- 📝 **TOML Configuration** for easy setup
- 🛡️ **IP Whitelist** middleware for security
- ⚡ **Rate Limiting** with configurable limits and IP whitelisting
- 📊 **Comprehensive Logging** with file and console output
- 🔄 **API Proxy** with timeout and retry logic
- 🎯 **Standardized Response Format**
- 🌐 **CORS Support** with configuration
- ✅ **TypeScript** with proper interfaces and models
- 🧪 **Validation** with class-validator
- 📖 **Swagger/OpenAPI Documentation** with interactive UI

## Project Structure

```
/src
  ├── controllers/     # Request handlers
  ├── services/        # Business logic
  ├── models/          # TypeScript interfaces and DTOs
  ├── middlewares/     # Custom middleware
  ├── utils/           # Utility functions
  ├── config/          # Configuration management
  └── main.ts          # Application entry point
```

## Installation

```bash
# Install dependencies
npm install

# Start development server
npm run start:dev

# Build for production
npm run build

# Start production server
npm run start:prod
```

## API Documentation

The API includes comprehensive Swagger/OpenAPI documentation with an interactive UI.

### Accessing Documentation

Once the server is running, visit:
- **Swagger UI**: `http://localhost:3000/api-docs`
- **OpenAPI JSON**: `http://localhost:3000/api-docs-json`

### Features

- 📋 **Interactive API Explorer** - Test endpoints directly from the browser
- 🔐 **Authentication Support** - JWT Bearer tokens and API key authentication
- 📝 **Comprehensive Schemas** - Detailed request/response models
- 🏷️ **Organized by Tags** - Endpoints grouped by functionality (health, proxy)
- 💡 **Example Requests** - Pre-filled examples for each endpoint
- 🎨 **Custom Styling** - Professional appearance with dark theme

### Authentication in Swagger

The API supports two authentication methods:

1. **API Key Authentication**:
   - Click "Authorize" in Swagger UI
   - Enter your API key in the "api-key" field
   - Format: `X-API-Key: your-api-key-here`

2. **JWT Bearer Token**:
   - Click "Authorize" in Swagger UI
   - Enter your JWT token in the "JWT-auth" field
   - Format: `Bearer your-jwt-token-here`

## Configuration

Edit `config.toml` to configure:

- External API URLs and timeout settings
- IP whitelist for security
- Rate limiting settings (requests per minute, block duration)
- API keys for external services
- CORS settings
- Logging preferences

## API Endpoints

> 📖 **For detailed documentation with interactive examples, visit the Swagger UI at `http://localhost:3000/api-docs`**

### Health Check
```
GET /v1/api/health
```

### External API Health Check
```
GET /v1/api/external-health
```

### Generic Proxy
```
POST /v1/api/proxy
Content-Type: application/json

{
  "endpoint": "/users",
  "method": "GET",
  "headers": {},
  "body": {},
  "query": {}
}
```

### Dynamic Proxy
```
POST /v1/api/proxy/users/123
GET /v1/api/proxy/users
```

### Flexible Forward
```
POST /v1/api/forward
Content-Type: application/json

{
  "method": "POST",
  "endpoint": "/api/users",
  "headers": {
    "Authorization": "Bearer token"
  },
  "body": {
    "name": "John Doe"
  }
}
```

## Response Format

All responses follow this consistent structure:

```json
{
  "code": "SUCCESS",
  "message": "Request completed successfully",
  "data": {
    // Response data here
  }
}
```

## Security

- **IP Whitelist**: Configure allowed client IPs in `config.toml`
- **Rate Limiting**: Configurable request limits with IP-based whitelisting
- **CORS**: Configurable cross-origin resource sharing
- **Header Sanitization**: Sensitive headers are automatically removed

### Rate Limiting

The service includes comprehensive rate limiting with:

- **Global Limits**: Default 100 requests per minute
- **Endpoint-Specific Limits**: Different limits for different endpoints
- **IP Whitelisting**: Bypass rate limits for trusted IPs
- **Configurable Windows**: Customizable time windows and block durations
- **Graceful Responses**: Standardized error responses when limits exceeded

Rate limiting configuration in `config.toml`:
```toml
[rate_limit]
enabled = true
ttl = 60000              # Time window (1 minute)
limit = 100              # Max requests per window
block_duration = 300000  # Block duration (5 minutes)
whitelist_ips = ["127.0.0.1", "::1"]
```

## Logging

Comprehensive logging includes:
- Request/response details
- Client IP addresses
- Response times
- Error tracking
- Configurable file and console output

Log files are stored in `./logs/app.log` by default.

## Error Handling

Standardized error responses with appropriate HTTP status codes:
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `422` - Validation Error
- `429` - Too Many Requests (Rate Limit Exceeded)
- `500` - Internal Server Error

## Development

```bash
# Watch mode
npm run start:dev

# Debug mode
npm run start:debug

# Run tests
npm run test

# Run tests with coverage
npm run test:cov

# Lint code
npm run lint

# Format code
npm run format
```

## Environment Variables

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)

## License

MIT