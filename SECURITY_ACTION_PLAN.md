# Security Action Plan: Cursor Background Agents MCP Server

## Overview

This document outlines specific action items to enhance the security posture of the Cursor Background Agents MCP server. Each item includes precise implementation plans, code examples, and clear acceptance criteria.

## Priority Levels
- 🔴 **HIGH**: Critical security vulnerabilities requiring immediate attention
- 🟡 **MEDIUM**: Important security enhancements for production readiness
- 🟢 **LOW**: Nice-to-have security improvements

---

## 🔴 HIGH PRIORITY ITEMS

### 1. Add Security Headers

**Objective**: Implement security headers to protect against common web vulnerabilities.

**Implementation Plan**:

1. **Install helmet middleware**:
   ```bash
   npm install helmet
   npm install --save-dev @types/helmet
   ```

2. **Update server.ts**:
   ```typescript
   import helmet from 'helmet';
   
   const app = express();
   app.use(helmet({
     contentSecurityPolicy: {
       directives: {
         defaultSrc: ["'self'"],
         scriptSrc: ["'self'"],
         styleSrc: ["'self'", "'unsafe-inline'"],
         imgSrc: ["'self'", "data:", "https:"],
         connectSrc: ["'self'", "https://api.cursor.com"],
         fontSrc: ["'self'"],
         objectSrc: ["'none'"],
         mediaSrc: ["'self'"],
         frameSrc: ["'none'"],
       },
     },
     hsts: {
       maxAge: 31536000,
       includeSubDomains: true,
       preload: true
     }
   }));
   ```

**Acceptance Criteria**:
- [ ] Helmet middleware is installed and configured
- [ ] Security headers are present in HTTP responses:
  - [ ] `X-Content-Type-Options: nosniff`
  - [ ] `X-Frame-Options: DENY`
  - [ ] `X-XSS-Protection: 1; mode=block`
  - [ ] `Strict-Transport-Security` header
  - [ ] `Content-Security-Policy` header
- [ ] All existing tests pass
- [ ] New test verifies security headers are present

**Test Implementation**:
```typescript
// Add to src/__tests__/presentation/server.test.ts
describe('Security Headers', () => {
  it('should include security headers in responses', async () => {
    const response = await request(app).get('/manifest');
    
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['x-xss-protection']).toBe('1; mode=block');
    expect(response.headers['strict-transport-security']).toBeDefined();
    expect(response.headers['content-security-policy']).toBeDefined();
  });
});
```

---

### 2. Implement Rate Limiting

**Objective**: Prevent abuse and DoS attacks by limiting request frequency.

**Implementation Plan**:

1. **Install express-rate-limit**:
   ```bash
   npm install express-rate-limit
   npm install --save-dev @types/express-rate-limit
   ```

2. **Update server.ts**:
   ```typescript
   import rateLimit from 'express-rate-limit';
   
   // General rate limiting
   const generalLimiter = rateLimit({
     windowMs: 15 * 60 * 1000, // 15 minutes
     max: 100, // limit each IP to 100 requests per windowMs
     message: {
       error: {
         code: 'RATE_LIMITED',
         message: 'Too many requests from this IP, please try again later.'
       }
     },
     standardHeaders: true,
     legacyHeaders: false,
   });
   
   // Strict rate limiting for tool invocation
   const toolLimiter = rateLimit({
     windowMs: 5 * 60 * 1000, // 5 minutes
     max: 20, // limit each IP to 20 tool calls per 5 minutes
     message: {
       error: {
         code: 'RATE_LIMITED',
         message: 'Too many tool invocations from this IP, please try again later.'
       }
     }
   });
   
   app.use(generalLimiter);
   app.post('/tool-invoke', toolLimiter, async (req, res) => {
     // existing tool-invoke logic
   });
   ```

**Acceptance Criteria**:
- [ ] Rate limiting middleware is installed and configured
- [ ] General rate limit: 100 requests per 15 minutes per IP
- [ ] Tool invocation rate limit: 20 requests per 5 minutes per IP
- [ ] Rate limit exceeded returns proper MCP error format
- [ ] Rate limit headers are included in responses
- [ ] Tests verify rate limiting behavior

**Test Implementation**:
```typescript
// Add to src/__tests__/presentation/server.test.ts
describe('Rate Limiting', () => {
  it('should enforce general rate limit', async () => {
    const promises = Array(101).fill(null).map(() => 
      request(app).get('/manifest')
    );
    
    const responses = await Promise.all(promises);
    const rateLimitedResponse = responses.find(r => r.status === 429);
    
    expect(rateLimitedResponse).toBeDefined();
    expect(rateLimitedResponse.body.error.code).toBe('RATE_LIMITED');
  });
  
  it('should enforce tool invocation rate limit', async () => {
    const toolCall = {
      tool: 'listAgents',
      input: {}
    };
    
    const promises = Array(21).fill(null).map(() => 
      request(app).post('/tool-invoke').send(toolCall)
    );
    
    const responses = await Promise.all(promises);
    const rateLimitedResponse = responses.find(r => r.status === 429);
    
    expect(rateLimitedResponse).toBeDefined();
  });
});
```

---

### 3. Add Request Timeouts

**Objective**: Prevent hanging requests and resource exhaustion.

**Implementation Plan**:

1. **Install express-timeout-handler**:
   ```bash
   npm install express-timeout-handler
   npm install --save-dev @types/express-timeout-handler
   ```

2. **Update server.ts**:
   ```typescript
   import timeout from 'express-timeout-handler';
   
   app.use(timeout.handler({
     timeout: 30000, // 30 seconds
     onTimeout: (req, res) => {
       res.status(408).json({
         error: {
           code: 'TIMEOUT',
           message: 'Request timeout - operation took too long to complete'
         }
       });
     },
     onDelayedResponse: (req, method, args, requestTime) => {
       console.warn(`Request ${req.url} took ${requestTime}ms`);
     },
     disable: ['write', 'setHeaders', 'send', 'json', 'end']
   }));
   ```

3. **Update cursorApiClient.ts**:
   ```typescript
   private async makeRequest(endpoint: string, method: string = "GET", body?: object): Promise<any> {
     const controller = new AbortController();
     const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 second timeout
     
     try {
       const response = await fetch(url, {
         method,
         headers,
         body: body ? JSON.stringify(body) : undefined,
         signal: controller.signal,
       });
       
       clearTimeout(timeoutId);
       // existing response handling...
     } catch (error) {
       clearTimeout(timeoutId);
       if (error.name === 'AbortError') {
         throw new MCPErrorImpl(
           MCP_ERROR_CODES.TIMEOUT,
           'Request timeout - external API took too long to respond'
         );
       }
       throw error;
     }
   }
   ```

**Acceptance Criteria**:
- [ ] Request timeout middleware is installed and configured
- [ ] 30-second timeout for all HTTP requests
- [ ] 25-second timeout for external API calls
- [ ] Timeout errors return proper MCP error format
- [ ] Timeout warnings are logged
- [ ] Tests verify timeout behavior

**Test Implementation**:
```typescript
// Add to src/__tests__/presentation/server.test.ts
describe('Request Timeouts', () => {
  it('should timeout long-running requests', async () => {
    // Mock a slow endpoint
    app.get('/slow', (req, res) => {
      setTimeout(() => res.json({}), 35000); // 35 seconds
    });
    
    const response = await request(app).get('/slow');
    expect(response.status).toBe(408);
    expect(response.body.error.code).toBe('TIMEOUT');
  });
});
```

---

## 🟡 MEDIUM PRIORITY ITEMS

### 4. Implement Structured Logging

**Objective**: Add comprehensive logging for security monitoring and audit trails.

**Implementation Plan**:

1. **Install winston logging framework**:
   ```bash
   npm install winston
   npm install --save-dev @types/winston
   ```

2. **Create logger configuration**:
   ```typescript
   // src/infrastructure/logger.ts
   import winston from 'winston';
   
   const logger = winston.createLogger({
     level: process.env.LOG_LEVEL || 'info',
     format: winston.format.combine(
       winston.format.timestamp(),
       winston.format.errors({ stack: true }),
       winston.format.json()
     ),
     defaultMeta: { service: 'cursor-mcp-server' },
     transports: [
       new winston.transports.Console({
         format: winston.format.combine(
           winston.format.colorize(),
           winston.format.simple()
         )
       }),
       new winston.transports.File({ 
         filename: 'logs/error.log', 
         level: 'error' 
       }),
       new winston.transports.File({ 
         filename: 'logs/combined.log' 
       })
     ],
   });
   
   export default logger;
   ```

3. **Update server.ts with logging**:
   ```typescript
   import logger from './infrastructure/logger';
   
   // Request logging middleware
   app.use((req, res, next) => {
     const start = Date.now();
     
     res.on('finish', () => {
       const duration = Date.now() - start;
       logger.info('HTTP Request', {
         method: req.method,
         url: req.url,
         statusCode: res.statusCode,
         duration,
         userAgent: req.get('User-Agent'),
         ip: req.ip
       });
     });
     
     next();
   });
   
   // Error logging
   app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
     logger.error('Unhandled Error', {
       error: err.message,
       stack: err.stack,
       url: req.url,
       method: req.method,
       ip: req.ip
     });
     next(err);
   });
   ```

4. **Update cursorApiClient.ts with logging**:
   ```typescript
   import logger from './logger';
   
   private async makeRequest(endpoint: string, method: string = "GET", body?: object): Promise<any> {
     const start = Date.now();
     logger.info('External API Request', {
       endpoint,
       method,
       hasBody: !!body
     });
     
     try {
       const response = await fetch(url, { /* ... */ });
       const duration = Date.now() - start;
       
       logger.info('External API Response', {
         endpoint,
         method,
         statusCode: response.status,
         duration
       });
       
       return response.json();
     } catch (error) {
       const duration = Date.now() - start;
       logger.error('External API Error', {
         endpoint,
         method,
         error: error.message,
         duration
       });
       throw error;
     }
   }
   ```

**Acceptance Criteria**:
- [ ] Winston logger is installed and configured
- [ ] Structured JSON logging for all requests/responses
- [ ] Error logging with stack traces
- [ ] External API call logging
- [ ] Log files are created in `logs/` directory
- [ ] Log level is configurable via environment variable
- [ ] Tests verify logging functionality

**Test Implementation**:
```typescript
// Add to src/__tests__/infrastructure/logger.test.ts
import logger from '../../infrastructure/logger';

describe('Logger', () => {
  it('should log info messages', () => {
    const consoleSpy = jest.spyOn(console, 'log');
    logger.info('Test message', { key: 'value' });
    expect(consoleSpy).toHaveBeenCalled();
  });
  
  it('should log error messages with stack traces', () => {
    const consoleSpy = jest.spyOn(console, 'error');
    const error = new Error('Test error');
    logger.error('Error occurred', { error: error.message, stack: error.stack });
    expect(consoleSpy).toHaveBeenCalled();
  });
});
```

---

### 5. Add Dependency Vulnerability Scanning

**Objective**: Implement automated security scanning for dependencies.

**Implementation Plan**:

1. **Update package.json scripts**:
   ```json
   {
     "scripts": {
       "security:audit": "npm audit --audit-level moderate",
       "security:audit:fix": "npm audit fix",
       "security:check": "npm audit --audit-level high",
       "security:outdated": "npm outdated",
       "precommit": "npm run security:audit && npm run lint && npm test"
     }
   }
   ```

2. **Create .npmrc file**:
   ```
   audit-level=moderate
   fund=false
   ```

3. **Add security check to CI/CD** (create .github/workflows/security.yml):
   ```yaml
   name: Security Checks
   
   on:
     push:
       branches: [ main, develop ]
     pull_request:
       branches: [ main ]
   
   jobs:
     security:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v3
         - uses: actions/setup-node@v3
           with:
             node-version: '18'
             cache: 'npm'
         
         - name: Install dependencies
           run: npm ci
         
         - name: Run security audit
           run: npm run security:audit
         
         - name: Check for outdated packages
           run: npm run security:outdated
   ```

4. **Install npm-audit-resolver for better audit handling**:
   ```bash
   npm install --save-dev npm-audit-resolver
   ```

**Acceptance Criteria**:
- [ ] Security audit scripts are added to package.json
- [ ] .npmrc file is created with audit configuration
- [ ] CI/CD pipeline includes security checks
- [ ] Pre-commit hook runs security audit
- [ ] Documentation explains how to handle audit findings
- [ ] All current dependencies pass security audit

**Documentation Addition**:
```markdown
## Security Audit Process

1. **Regular Audits**: Run `npm run security:audit` before each release
2. **High Severity Issues**: Address immediately with `npm run security:audit:fix`
3. **Moderate Issues**: Review and fix within 1 week
4. **Outdated Packages**: Update monthly with `npm run security:outdated`

### Handling Audit Findings

- **High/Critical**: Immediate fix required
- **Moderate**: Fix within 1 week
- **Low**: Fix within 1 month
- **Info**: Review and address as needed
```

---

### 6. Environment Configuration Validation

**Objective**: Validate environment variables and provide secure defaults.

**Implementation Plan**:

1. **Install joi for validation**:
   ```bash
   npm install joi
   npm install --save-dev @types/joi
   ```

2. **Create environment validation**:
   ```typescript
   // src/infrastructure/config.ts
   import Joi from 'joi';
   
   const envSchema = Joi.object({
     NODE_ENV: Joi.string()
       .valid('development', 'production', 'test')
       .default('development'),
     PORT: Joi.number()
       .port()
       .default(3000),
     CURSOR_API_KEY: Joi.string()
       .min(10)
       .required()
       .description('Cursor API key for authentication'),
     LOG_LEVEL: Joi.string()
       .valid('error', 'warn', 'info', 'debug')
       .default('info'),
     RATE_LIMIT_WINDOW_MS: Joi.number()
       .min(1000)
       .default(900000), // 15 minutes
     RATE_LIMIT_MAX_REQUESTS: Joi.number()
       .min(1)
       .default(100),
     REQUEST_TIMEOUT_MS: Joi.number()
       .min(1000)
       .default(30000)
   }).unknown();
   
   const { error, value: envVars } = envSchema.validate(process.env);
   
   if (error) {
     throw new Error(`Config validation error: ${error.message}`);
   }
   
   export const config = {
     nodeEnv: envVars.NODE_ENV,
     port: envVars.PORT,
     cursorApiKey: envVars.CURSOR_API_KEY,
     logLevel: envVars.LOG_LEVEL,
     rateLimit: {
       windowMs: envVars.RATE_LIMIT_WINDOW_MS,
       maxRequests: envVars.RATE_LIMIT_MAX_REQUESTS
     },
     requestTimeout: envVars.REQUEST_TIMEOUT_MS
   };
   ```

3. **Update server.ts to use validated config**:
   ```typescript
   import { config } from './infrastructure/config';
   
   // Remove direct process.env usage
   // const apiKey = process.env.CURSOR_API_KEY;
   // if (!apiKey) {
   //   throw new Error("CURSOR_API_KEY environment variable is required");
   // }
   
   const cursorClient = new HttpCursorApiClient(config.cursorApiKey);
   
   const PORT = config.port;
   ```

4. **Create .env.example file**:
   ```
   NODE_ENV=development
   PORT=3000
   CURSOR_API_KEY=your-cursor-api-key-here
   LOG_LEVEL=info
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   REQUEST_TIMEOUT_MS=30000
   ```

**Acceptance Criteria**:
- [ ] Joi validation is installed and configured
- [ ] All environment variables are validated at startup
- [ ] Secure defaults are provided for all optional variables
- [ ] Configuration validation errors are clear and helpful
- [ ] .env.example file is created
- [ ] All existing functionality works with new config system
- [ ] Tests verify configuration validation

**Test Implementation**:
```typescript
// Add to src/__tests__/infrastructure/config.test.ts
import { config } from '../../infrastructure/config';

describe('Configuration', () => {
  it('should validate required environment variables', () => {
    expect(() => {
      process.env.CURSOR_API_KEY = 'test-key';
      require('../../infrastructure/config');
    }).not.toThrow();
  });
  
  it('should throw error for missing required variables', () => {
    delete process.env.CURSOR_API_KEY;
    expect(() => {
      require('../../infrastructure/config');
    }).toThrow('Config validation error');
  });
  
  it('should use default values for optional variables', () => {
    process.env.CURSOR_API_KEY = 'test-key';
    const { config } = require('../../infrastructure/config');
    expect(config.port).toBe(3000);
    expect(config.logLevel).toBe('info');
  });
});
```

---

## 🟢 LOW PRIORITY ITEMS

### 7. Add Health Check Endpoint

**Objective**: Provide health monitoring capabilities for production deployments.

**Implementation Plan**:

1. **Add health check endpoint to server.ts**:
   ```typescript
   app.get('/health', async (req, res) => {
     const healthCheck = {
       status: 'healthy',
       timestamp: new Date().toISOString(),
       uptime: process.uptime(),
       version: process.env.npm_package_version || '1.0.0',
       environment: config.nodeEnv,
       memory: {
         used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
         total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
       }
     };
     
     // Optional: Check external API connectivity
     try {
       await cursorClient.listModels();
       healthCheck.externalApi = 'connected';
     } catch (error) {
       healthCheck.externalApi = 'disconnected';
       healthCheck.status = 'degraded';
     }
     
     const statusCode = healthCheck.status === 'healthy' ? 200 : 503;
     res.status(statusCode).json(healthCheck);
   });
   ```

**Acceptance Criteria**:
- [ ] Health check endpoint returns system status
- [ ] Includes uptime, memory usage, and version info
- [ ] Checks external API connectivity
- [ ] Returns 200 for healthy, 503 for degraded
- [ ] Tests verify health check functionality

**Test Implementation**:
```typescript
// Add to src/__tests__/presentation/server.test.ts
describe('Health Check', () => {
  it('should return healthy status', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('healthy');
    expect(response.body.timestamp).toBeDefined();
    expect(response.body.uptime).toBeDefined();
  });
});
```

---

### 8. Implement Graceful Shutdown

**Objective**: Ensure clean shutdown of the server and proper resource cleanup.

**Implementation Plan**:

1. **Update server.ts with graceful shutdown**:
   ```typescript
   import logger from './infrastructure/logger';
   
   const server = app.listen(PORT, () => {
     logger.info(`MCP Cursor Background Agents server running on port ${PORT}`);
     console.log(`MCP Cursor Background Agents server running on port ${PORT}`);
     console.log(`Endpoints:`);
     console.log(`  GET  /manifest     - Get available tools and resources`);
     console.log(`  POST /tool-invoke  - Invoke a tool`);
     console.log(`  POST /resource     - Access a resource`);
     console.log(`  GET  /health       - Health check endpoint`);
   });
   
   // Graceful shutdown handling
   const gracefulShutdown = (signal: string) => {
     logger.info(`${signal} received, shutting down gracefully`);
     console.log(`${signal} received, shutting down gracefully`);
     
     server.close((err) => {
       if (err) {
         logger.error('Error during server shutdown', { error: err.message });
         process.exit(1);
       }
       
       logger.info('Server closed successfully');
       console.log('Server closed successfully');
       process.exit(0);
     });
     
     // Force close after 10 seconds
     setTimeout(() => {
       logger.error('Forced shutdown after timeout');
       console.error('Forced shutdown after timeout');
       process.exit(1);
     }, 10000);
   };
   
   process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
   process.on('SIGINT', () => gracefulShutdown('SIGINT'));
   ```

**Acceptance Criteria**:
- [ ] Server handles SIGTERM and SIGINT signals
- [ ] Graceful shutdown closes server properly
- [ ] 10-second timeout for forced shutdown
- [ ] Proper logging during shutdown process
- [ ] Tests verify graceful shutdown behavior

**Test Implementation**:
```typescript
// Add to src/__tests__/presentation/server.test.ts
describe('Graceful Shutdown', () => {
  it('should handle SIGTERM signal', (done) => {
    const server = app.listen(0, () => {
      process.emit('SIGTERM');
      
      setTimeout(() => {
        expect(server.listening).toBe(false);
        done();
      }, 100);
    });
  });
});
```

---

## Implementation Timeline

### Week 1: High Priority Items
- [ ] Day 1-2: Security Headers (Item #1)
- [ ] Day 3-4: Rate Limiting (Item #2)
- [ ] Day 5: Request Timeouts (Item #3)

### Week 2: Medium Priority Items
- [ ] Day 1-3: Structured Logging (Item #4)
- [ ] Day 4-5: Dependency Scanning (Item #5)

### Week 3: Configuration & Low Priority
- [ ] Day 1-2: Environment Validation (Item #6)
- [ ] Day 3: Health Check Endpoint (Item #7)
- [ ] Day 4: Graceful Shutdown (Item #8)
- [ ] Day 5: Testing and Documentation

## Testing Strategy

### Unit Tests
- Each security feature must have comprehensive unit tests
- Test both success and failure scenarios
- Verify error handling and edge cases

### Integration Tests
- Test security features work together
- Verify no breaking changes to existing functionality
- Test with various input scenarios

### Security Tests
- Verify security headers are present
- Test rate limiting enforcement
- Validate timeout behavior
- Check logging output format

## Documentation Updates

### README.md Updates
- Add security section with implemented features
- Document new environment variables
- Include security best practices

### API Documentation
- Document new endpoints (/health)
- Update error response formats
- Include rate limiting information

### Deployment Guide
- Security configuration checklist
- Environment variable setup
- Monitoring and alerting setup

## Success Metrics

### Security Metrics
- [ ] All security headers implemented and tested
- [ ] Rate limiting prevents abuse scenarios
- [ ] Request timeouts prevent hanging connections
- [ ] Comprehensive logging for audit trails
- [ ] Zero high/critical dependency vulnerabilities

### Quality Metrics
- [ ] 100% test coverage for new security features
- [ ] All existing tests continue to pass
- [ ] No performance degradation
- [ ] Clear documentation for all changes

### Compliance Metrics
- [ ] OWASP Top 10 compliance
- [ ] MCP protocol compliance maintained
- [ ] Security best practices implemented
- [ ] Audit trail capabilities established

---

## Review and Approval

### Code Review Checklist
- [ ] Security implementation follows best practices
- [ ] All tests pass and provide adequate coverage
- [ ] Documentation is updated and accurate
- [ ] No breaking changes to existing API
- [ ] Performance impact is acceptable

### Security Review
- [ ] Security headers properly configured
- [ ] Rate limiting prevents abuse
- [ ] Input validation remains robust
- [ ] Error handling doesn't leak information
- [ ] Logging provides adequate audit trail

### Final Approval
- [ ] All acceptance criteria met
- [ ] Security review completed
- [ ] Performance testing passed
- [ ] Documentation reviewed and approved
- [ ] Ready for production deployment