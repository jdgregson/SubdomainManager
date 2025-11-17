interface Env {
	DB: D1Database;
	CF_API_TOKEN: string;
}

interface ApiKey {
	domain: string;
	record_type: string;
	record_pattern: string;
}

interface DNSRecord {
	name: string;
	type: string;
	content: string;
	ttl?: number;
}

async function getApiKeyPermissions(db: D1Database, apiKey: string): Promise<ApiKey | null> {
	const result = await db.prepare('SELECT domain, record_type, record_pattern FROM api_keys WHERE api_key = ?').bind(apiKey).first();
	return result as ApiKey | null;
}

async function getZoneId(domain: string, cfToken: string): Promise<string | null> {
	const response = await fetch(`https://api.cloudflare.com/client/v4/zones?name=${domain}`, {
		headers: {Authorization: `Bearer ${cfToken}`},
	});
	const data = (await response.json()) as any;
	return data.result?.[0]?.id || null;
}

function validateRecord(record: DNSRecord, permissions: ApiKey): boolean {
	if (record.type !== permissions.record_type) return false;
	if (!record.name.endsWith(permissions.domain)) return false;

	const pattern = permissions.record_pattern.replace(/\*/g, '.*');
	const regex = new RegExp(`^${pattern}$`);
	return regex.test(record.name);
}

async function upsertDNSRecord(zoneId: string, record: DNSRecord, cfToken: string): Promise<string> {
	// Get existing record
	const listResponse = await fetch(
		`https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records?name=${record.name}&type=${record.type}`,
		{headers: {Authorization: `Bearer ${cfToken}`}},
	);
	const listData = (await listResponse.json()) as any;

	const ttl = Math.max(60, Math.min(86400, record.ttl || 300));
	const recordData = {name: record.name, type: record.type, content: record.content, ttl};

	if (listData.result?.length > 0) {
		// Update existing record
		const recordId = listData.result[0].id;
		const updateResponse = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records/${recordId}`, {
			method: 'PUT',
			headers: {Authorization: `Bearer ${cfToken}`, 'Content-Type': 'application/json'},
			body: JSON.stringify(recordData),
		});
		if (!updateResponse.ok) throw new Error('Failed to update record');
		return recordId;
	} else {
		// Create new record
		const createResponse = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records`, {
			method: 'POST',
			headers: {Authorization: `Bearer ${cfToken}`, 'Content-Type': 'application/json'},
			body: JSON.stringify(recordData),
		});
		if (!createResponse.ok) throw new Error('Failed to create record');
		const createData = (await createResponse.json()) as any;
		if (!createData.result?.id) throw new Error('No record ID returned');
		return createData.result.id;
	}
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		try {
			if (request.method !== 'POST' || !request.url.endsWith('/dns/records')) {
				return new Response('Not Found', {status: 404});
			}

			const authHeader = request.headers.get('Authorization');
			if (!authHeader?.startsWith('Bearer ')) {
				return new Response('Unauthorized', {status: 401});
			}

			const apiKey = authHeader.slice(7);
			const permissions = await getApiKeyPermissions(env.DB, apiKey);
			if (!permissions) {
				return new Response('Forbidden', {status: 403});
			}

			let record: DNSRecord;
			try {
				record = (await request.json()) as DNSRecord;
			} catch {
				return new Response('Invalid JSON', {status: 400});
			}

			if (!record.name || !record.type || !record.content) {
				return new Response('Missing required fields', {status: 400});
			}
			if (!validateRecord(record, permissions)) {
				return new Response('Invalid record', {status: 400});
			}

			const zoneId = await getZoneId(permissions.domain, env.CF_API_TOKEN);
			if (!zoneId) {
				return new Response('Zone not found', {status: 404});
			}

			const recordId = await upsertDNSRecord(zoneId, record, env.CF_API_TOKEN);
			return Response.json({success: true, record_id: recordId});
		} catch (error) {
			console.error('DNS operation failed:', error);
			return Response.json({success: false, error: 'DNS operation failed'}, {status: 500});
		}
	},
} satisfies ExportedHandler<Env>;
