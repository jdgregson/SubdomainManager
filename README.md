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

```sqlite
INSERT INTO api_keys (api_key, domain, record_type, record_pattern) VALUES ('xxxkeyvalue', 'jdgregson.com', 'TXT', '_acme-challenge.subdomain.jdgregson.com');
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
   "name": "_acme-challenge.subdomain.jdgregson.com",
   "type": "TXT",
   "content": "\"validation-token-123\"",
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

**Example:**

```bash
curl -X POST https://subdomain-manager.jdgregson.com/dns/records \
  -H "Authorization: Bearer 11974a3a-7b28-418e-b7ba-37f55cb1ed0f" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "_acme-challenge.subdomain.jdgregson.com",
    "type": "TXT",
    "content": "\"validation-token-123\"",
    "ttl": 300
  }'
```

## Security

- API keys are scoped to specific domains and record patterns
- Record names must match the allowed pattern for the API key
- TTL is automatically clamped between 60-86400 seconds
- Master Cloudflare token requires only DNS:Edit permissions
