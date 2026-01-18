# Environment Variables Setup Guide

## Backend Configuration (.env)

The backend `.env` file contains all necessary configuration for the application.

### Database Configuration

```env
DB_HOST=localhost          # PostgreSQL host
DB_PORT=5432              # PostgreSQL port
DB_NAME=executive_management  # Database name
DB_USER=postgres          # PostgreSQL username
DB_PASSWORD=your_password # PostgreSQL password
```

**Note:** Make sure PostgreSQL is running and the credentials are correct.

### JWT Configuration

```env
JWT_SECRET=your_secret_key_here  # Secret key for JWT tokens
JWT_EXPIRE=7d                    # Token expiration (7 days)
```

**Important:** In production, generate a strong random secret:
```bash
openssl rand -base64 32
```

### Email Configuration

For **Gmail** (recommended for development):

1. Enable 2-Step Verification on your Google account
2. Generate an App Password:
   - Go to Google Account → Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
   - Use this password in `EMAIL_PASS`

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password_here
EMAIL_FROM=noreply@executivemanagement.com
```

For **Other SMTP Providers**:

- **Outlook/Hotmail**: `smtp-mail.outlook.com`, port `587`
- **Yahoo**: `smtp.mail.yahoo.com`, port `587`
- **Custom SMTP**: Use your provider's SMTP settings

### Redmine Integration

```env
REDMINE_URL=https://your-redmine-instance.com
REDMINE_API_KEY=your_api_key_here
```

**To get Redmine API Key:**
1. Log in to Redmine
2. Go to "My Account"
3. Click on "API access key"
4. Copy the key and paste it in `REDMINE_API_KEY`

### Frontend URL

```env
FRONTEND_URL=http://localhost:3000
```

Used for:
- CORS configuration
- Email links (leave application notifications, etc.)

## Frontend Configuration (.env)

The frontend `.env` file is optional. If not specified, it uses the proxy configuration from `package.json`.

```env
REACT_APP_API_URL=http://localhost:5000/api
```

## Setup Steps

1. **Copy the example file:**
   ```bash
   cd backend
   cp .env.example .env
   ```

2. **Edit `.env` file** with your actual values

3. **For Gmail email setup:**
   - Use your Gmail address
   - Generate App Password (not your regular password)
   - Enable "Less secure app access" if App Passwords don't work

4. **For Redmine integration:**
   - Enter your Redmine instance URL
   - Get API key from Redmine account settings

5. **Generate JWT Secret** (for production):
   ```bash
   openssl rand -base64 32
   ```

## Security Notes

⚠️ **Never commit `.env` files to version control!**

The `.gitignore` file already excludes `.env` files, but double-check:
- `.env` should be in `.gitignore`
- Use `.env.example` as a template
- Keep production secrets secure

## Testing Configuration

After setting up `.env`, test the configuration:

```bash
# Test database connection
npm run create-db

# Test server startup
npm run dev
```

If you see "Database connected successfully", your database config is correct.

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running: `pg_isready`
- Check credentials match PostgreSQL setup
- Ensure database exists: `npm run create-db`

### Email Issues
- For Gmail: Use App Password, not regular password
- Check firewall/network allows SMTP port (587)
- Verify email credentials are correct

### Redmine Integration Issues
- Verify Redmine URL is accessible
- Check API key is correct
- Ensure Redmine API is enabled

## Production Checklist

Before deploying to production:

- [ ] Change `JWT_SECRET` to a strong random string
- [ ] Set `NODE_ENV=production`
- [ ] Use production database credentials
- [ ] Configure production email service
- [ ] Update `FRONTEND_URL` to production domain
- [ ] Set up SSL/HTTPS
- [ ] Review and adjust rate limiting
- [ ] Enable proper logging
- [ ] Set up database backups

