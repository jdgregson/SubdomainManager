#!/bin/bash

HOST=content-int.jdgregson.com

# Request new cert with automated DNS challenge
certbot certonly \
    --preferred-challenges dns \
    --server https://acme-v02.api.letsencrypt.org/directory \
    --manual \
    --manual-auth-hook './dns-auth-hook.sh' \
    --force-renewal \
    -d "$HOST"

# Create PFX file
cd "/etc/letsencrypt/live/$HOST"
fullchain=$(ls | grep fullchain | tail -n 1)
privkey=$(ls | grep privkey | tail -n 1)
openssl pkcs12 -export -in "$fullchain" -inkey "$privkey" -out "$HOST.pfx" -passout pass:PFX_PASSWORD
