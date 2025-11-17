// Simple script to manage API keys via D1 database
// Usage: wrangler d1 execute subdomain-manager --command "INSERT INTO api_keys (api_key, domain, record_type, record_pattern) VALUES ('your-key', 'example.com', 'TXT', '_acme-challenge.*');"

const crypto = require('crypto');

function generateApiKey() {
	return crypto.randomBytes(32).toString('hex');
}

function createInsertSQL(domain, recordType, recordPattern) {
	const apiKey = generateApiKey();
	return `INSERT INTO api_keys (api_key, domain, record_type, record_pattern) VALUES ('${apiKey}', '${domain}', '${recordType}', '${recordPattern}');`;
}

// Example usage
console.log('Example API key creation commands:');
console.log('\n1. ACME challenge for foo.jdgregson.com:');
console.log(`wrangler d1 execute subdomain-manager --command "${createInsertSQL('foo.jdgregson.com', 'TXT', '_acme-challenge.*')}"`);

console.log('\n2. DMARC record for bar.jdgregson.com:');
console.log(`wrangler d1 execute subdomain-manager --command "${createInsertSQL('bar.jdgregson.com', 'TXT', '_dmarc')}"`);
