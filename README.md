# Subdomain DNS Manager

A Cloudflare Worker that provides scoped DNS record management via API keys. Each API key allows updating specific DNS records within defined patterns.

## Setup

1. **Create D1 Database:**

   ```bash
   wrangler d1 create subdomain-manager
   ```

2. **Initialize Database Schema:**

   ```bash
   wrangler d1 execute subdomain-manager --file=schema.sql
   ```

3. **Set Cloudflare API Token Secret:**

   ```bash
   wrangler secret put CF_API_TOKEN
   ```

   Enter your Cloudflare API token with DNS:Edit permissions.

4. **Deploy Worker:**
   ```bash
   npm run deploy
   ```

## API Key Management

Create API keys using the D1 database directly:

```bash
# Generate example commands
node manage-keys.js

# Create API key for ACME challenges
wrangler d1 execute subdomain-manager --command "INSERT INTO api_keys (api_key, domain, record_type, record_pattern) VALUES ('your-generated-key', 'example.com', 'TXT', '_acme-challenge.*');"
```

## Usage

### Create/Update DNS Record

**Endpoint:** `POST /dns/records`

**Headers:**

```
Authorization: Bearer <api_key>
Content-Type: application/json
```

**Request Body:**

```json
{
	"name": "_acme-challenge.example.com",
	"type": "TXT",
	"content": "validation-token-123",
	"ttl": 300
}
```

**Response:**

```json
{
	"success": true,
	"record_id": "abc123"
}
```

## Security

- API keys are scoped to specific domains and record patterns
- Record names must match the allowed pattern for the API key
- TTL is automatically clamped between 60-86400 seconds
- Master Cloudflare token requires only DNS:Edit permissions
