# Security Documentation

## Implemented Security Features

### 1. Authentication & Authorization
- **JWT-based authentication** with token expiration
- **Password hashing** using bcrypt (via passlib)
- **Protected routes** requiring valid JWT tokens
- **User verification** system ready for email confirmation

### 2. Rate Limiting
Implemented using `slowapi` to prevent API abuse:

- **Login endpoint**: 10 requests/minute per IP
- **Register endpoint**: 5 requests/hour per IP
- **General API**: Can be extended to other endpoints as needed

```python
@limiter.limit("10/minute")
def login(request: Request, ...):
    ...
```

### 3. CORS Configuration
- **Restrictive CORS** policy:
  - Development: Allows localhost origins
  - Production: Only allows configured FRONTEND_URL
  - Explicit HTTP methods only (GET, POST, PUT, PATCH, DELETE)
  - Explicit headers only (Content-Type, Authorization)
  - Credentials allowed for authenticated requests
  - Preflight cache: 1 hour

### 4. Secrets Management
- **Environment variables** for all sensitive data
- **.env.example** file provided for documentation
- **.gitignore** configured to never commit .env files
- **Optional secrets** (like Claude API key) for graceful degradation

### 5. API Documentation
- **Swagger/OpenAPI docs** disabled in production
- Only accessible in development environment

### 6. Input Validation
- **Pydantic v2** schemas with strict validation
- Email validation with `email-validator`
- Password requirements:
  - Minimum 8 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number

### 7. Database Security
- **SQLAlchemy ORM** to prevent SQL injection
- **Parameterized queries** by default
- **UUID primary keys** instead of sequential integers

## Security Checklist for Production

### Before Deployment:

- [ ] Generate a strong SECRET_KEY (32+ characters)
  ```bash
  python -c "import secrets; print(secrets.token_urlsafe(32))"
  ```

- [ ] Set ENVIRONMENT=production in .env

- [ ] Update FRONTEND_URL to your production domain

- [ ] Configure PostgreSQL with:
  - [ ] Strong password
  - [ ] Limited user permissions
  - [ ] SSL/TLS connection if hosted remotely

- [ ] Set up HTTPS for both frontend and backend

- [ ] Configure firewall rules:
  - [ ] Allow only necessary ports
  - [ ] Restrict database access to backend only

- [ ] Enable Redis for rate limiting in production

- [ ] Review and tighten CORS allowed origins

- [ ] Set shorter ACCESS_TOKEN_EXPIRE_MINUTES for sensitive operations

- [ ] Implement refresh tokens for long sessions

- [ ] Set up monitoring and logging:
  - [ ] Track failed login attempts
  - [ ] Monitor rate limit violations
  - [ ] Log authentication events

### Regular Maintenance:

- [ ] Rotate SECRET_KEY periodically
- [ ] Update dependencies regularly
- [ ] Review access logs
- [ ] Monitor for suspicious activity
- [ ] Keep database backups encrypted
- [ ] Test disaster recovery procedures

## Additional Recommendations

### Future Security Enhancements:

1. **Two-Factor Authentication (2FA)**
   - TOTP (Time-based One-Time Password)
   - SMS or email verification codes

2. **Refresh Tokens**
   - Longer-lived refresh tokens
   - Token rotation on use
   - Refresh token blacklist

3. **Account Security**
   - Account lockout after N failed attempts
   - Password reset via email
   - Security questions or recovery codes

4. **Audit Logging**
   - Log all authentication events
   - Track data access and modifications
   - Retain logs for compliance

5. **Advanced Rate Limiting**
   - Per-user rate limits (not just IP)
   - Adaptive rate limiting based on behavior
   - Redis-backed distributed rate limiting

6. **Content Security**
   - Input sanitization for XSS prevention
   - File upload validation
   - Size limits on requests

7. **Network Security**
   - HTTPS enforcement
   - HSTS headers
   - Certificate pinning
   - DDoS protection (via Cloudflare/AWS Shield)

## Reporting Security Issues

If you discover a security vulnerability, please email:
security@gestion-vida.com (replace with actual email)

**DO NOT** create a public GitHub issue for security vulnerabilities.

## Security Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [FastAPI Security Documentation](https://fastapi.tiangolo.com/tutorial/security/)
- [Python Security Best Practices](https://python.readthedocs.io/en/stable/library/security_warnings.html)
