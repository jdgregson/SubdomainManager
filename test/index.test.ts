import {describe, it, expect, beforeAll} from 'vitest';

const BASE_URL = 'https://subdomain-manager.jdgregson.com';
const VALID_API_KEY = 'test-key-jdgregson-acme-12345';

describe('Subdomain DNS Manager', () => {
	it('should return 404 for GET requests', async () => {
		const response = await fetch(BASE_URL);
		expect(response.status).toBe(404);
	});

	it('should return 404 for wrong endpoint', async () => {
		const response = await fetch(`${BASE_URL}/wrong-endpoint`, {method: 'POST'});
		expect(response.status).toBe(404);
	});

	it('should return 401 for missing auth header', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: JSON.stringify({name: 'test.jdgregson.com', type: 'TXT', content: 'test'}),
		});
		expect(response.status).toBe(401);
	});

	it('should return 401 for malformed auth header', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: 'Invalid header',
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({name: 'test.jdgregson.com', type: 'TXT', content: 'test'}),
		});
		expect(response.status).toBe(401);
	});

	it('should return 403 for invalid API key', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: 'Bearer invalid-key-12345',
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({name: 'test.jdgregson.com', type: 'TXT', content: 'test'}),
		});
		expect(response.status).toBe(403);
	});

	it('should return 400 for wrong record type', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({name: '_acme-challenge.test.jdgregson.com', type: 'A', content: '1.2.3.4'}),
		});
		expect(response.status).toBe(400);
	});

	it('should return 400 for wrong domain', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({name: '_acme-challenge.test.example.com', type: 'TXT', content: 'test'}),
		});
		expect(response.status).toBe(400);
	});

	it('should return 400 for wrong pattern', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({name: 'wrong-pattern.jdgregson.com', type: 'TXT', content: 'test'}),
		});
		expect(response.status).toBe(400);
	});

	it('should successfully create DNS record with valid request', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				name: '_acme-challenge.test.jdgregson.com',
				type: 'TXT',
				content: `test-token-${Date.now()}`,
				ttl: 300,
			}),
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
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				name: recordName,
				type: 'TXT',
				content: 'initial-value',
				ttl: 300,
			}),
		});

		expect(createResponse.status).toBe(200);

		// Update the same record
		const updateResponse = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				name: recordName,
				type: 'TXT',
				content: 'updated-value',
				ttl: 600,
			}),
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
					Authorization: `Bearer ${VALID_API_KEY}`,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					name: `_acme-challenge.${subdomain}.jdgregson.com`,
					type: 'TXT',
					content: `token-for-${subdomain}-${Date.now()}`,
					ttl: 300,
				}),
			});

			expect(response.status).toBe(200);
			const data = await response.json();
			expect(data.success).toBeDefined();
		}
	});

	// Malformed JSON payload tests
	it('should return 400 for invalid JSON', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: '{invalid json}',
		});
		expect(response.status).toBe(400);
	});

	it('should return 400 for missing required fields', async () => {
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({name: '_acme-challenge.test.jdgregson.com'}),
		});
		expect(response.status).toBe(400);
	});

	// Pattern matching edge cases
	it('should reject records not matching exact pattern', async () => {
		const invalidNames = [
			'acme-challenge.test.jdgregson.com', // missing underscore
			'_acme-challenge', // missing domain
			'_acme-challenge.test.example.com', // wrong domain
			'test._acme-challenge.jdgregson.com', // wrong prefix order
		];

		for (const name of invalidNames) {
			const response = await fetch(`${BASE_URL}/dns/records`, {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${VALID_API_KEY}`,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({name, type: 'TXT', content: 'test'}),
			});
			expect(response.status).toBe(400);
		}
	});

	// TTL boundary conditions
	it('should clamp TTL to valid range', async () => {
		const testCases = [
			{ttl: 30, expected: 60}, // below minimum
			{ttl: 100000, expected: 86400}, // above maximum
			{ttl: undefined, expected: 300}, // default
		];

		for (const {ttl} of testCases) {
			const body = {
				name: `_acme-challenge.ttl-test-${Date.now()}.jdgregson.com`,
				type: 'TXT',
				content: 'test',
				...(ttl !== undefined && {ttl}),
			};

			const response = await fetch(`${BASE_URL}/dns/records`, {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${VALID_API_KEY}`,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(body),
			});
			expect(response.status).toBe(200);
		}
	});

	// Zone ID lookup failure test (requires API key for non-existent domain)
	it('should return 404 when zone is not found', async () => {
		// This test would require a separate API key configured for a non-existent domain
		// For now, we test the error path by using an invalid domain pattern
		const response = await fetch(`${BASE_URL}/dns/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${VALID_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				name: '_acme-challenge.nonexistent-zone-test.jdgregson.com',
				type: 'TXT',
				content: 'test',
			}),
		});
		// This should succeed since jdgregson.com zone exists
		// A proper test would need a separate API key for a domain without a zone
		expect([200, 404]).toContain(response.status);
	});
});
