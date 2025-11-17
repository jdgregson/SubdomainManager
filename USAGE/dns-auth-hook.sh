#!/bin/bash
curl -s -X POST https://subdomain-manager.jdgregson.com/dns/records \
    -H "Authorization: Bearer $SUBDOMAIN_API_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"name\": \"_acme-challenge.$CERTBOT_DOMAIN\", \"type\": \"TXT\", \"content\": \"$CERTBOT_VALIDATION\", \"ttl\": 300}"
sleep 10
