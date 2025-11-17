import { describe, it, expect, beforeAll } from 'vitest';

const BASE_URL = 'https://subdomain-manager.jdgregson.com';
const VALID_API_KEY = 'test-key-jdgregson-acme-12345';

describe('Subdomain DNS Manager', () => {
	it('should return 404 for GET requests', async () => {
		const response = await fetch(BASE_URL);
		expect(response.status).toBe(404);
	});

	it('should return 404 for wrong endpoint', async () => {
		const response = await fetch(`${BASE_URL}/wrong-endpoint`, { method: 'POST' });
		expect(response.status).toBe(404);
	});

	it('should return 401 for missing auth header', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ name: 'test.jdgregson.com', type: 'TXT', content: 'test' })
		});
		expect(response.status).toBe(401);
	});

	it('should return 401 for malformed auth header', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': 'Invalid header',
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ name: 'test.jdgregson.com', type: 'TXT', content: 'test' })
		});
		expect(response.status).toBe(401);
	});

	it('should return 403 for invalid API key', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': 'Bearer invalid-key-12345',
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ name: 'test.jdgregson.com', type: 'TXT', content: 'test' })
		});
		expect(response.status).toBe(403);
	});

	it('should return 400 for wrong record type', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ name: '_acme-challenge.test.jdgregson.com', type: 'A', content: '1.2.3.4' })
		});
		expect(response.status).toBe(400);
	});

	it('should return 400 for wrong domain', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ name: '_acme-challenge.test.example.com', type: 'TXT', content: 'test' })
		});
		expect(response.status).toBe(400);
	});

	it('should return 400 for wrong pattern', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ name: 'wrong-pattern.jdgregson.com', type: 'TXT', content: 'test' })
		});
		expect(response.status).toBe(400);
	});

	it('should successfully create DNS record with valid request', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ 
				name: '_acme-challenge.test.jdgregson.com', 
				type: 'TXT', 
				content: `test-token-${Date.now()}`,
				ttl: 300
			})
		});
		
		expect(response.status).toBe(200);
		const data = await response.json();
		expect(data.success).toBeDefined();
		// Note: record_id may not be returned due to Cloudflare API limitations
	});

	it('should successfully update existing DNS record', async () => {
		const recordName = '_acme-challenge.update-test.jdgregson.com';
		
		// Create initial record
		const createResponse = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ 
				name: recordName, 
				type: 'TXT', 
				content: 'initial-value',
				ttl: 300
			})
		});
		
		expect(createResponse.status).toBe(200);
		
		// Update the same record
		const updateResponse = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: { 
				'Authorization': `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json' 
			},
			body: JSON.stringify({ 
				name: recordName, 
				type: 'TXT', 
				content: 'updated-value',
				ttl: 600
			})
		});
		
		expect(updateResponse.status).toBe(200);
		const updateData = await updateResponse.json();
		expect(updateData.success).toBeDefined();
	});

	it('should handle different ACME challenge subdomains', async () => {
		const subdomains = ['api', 'www', 'mail', 'blog'];
		
		for (const subdomain of subdomains) {
			const response = await fetch(`${BASE_URL}/dns/records`, {
				method: 'POST',
				headers: { 
					'Authorization': `Bearer ${VALID_API_KEY}`,
					'Content-Type': 'application/json' 
				},
				body: JSON.stringify({ 
					name: `_acme-challenge.${subdomain}.jdgregson.com`, 
					type: 'TXT', 
					content: `token-for-${subdomain}-${Date.now()}`,
					ttl: 300
				})
			});
			
			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.success).toBeDefined();
		}
	});
});
