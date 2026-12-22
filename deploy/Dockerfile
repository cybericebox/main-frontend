# main-frontend — static export, served by nginx. NEXT_PUBLIC_* are baked as
# placeholders (= variable names) and substituted at container start by the
# entrypoint, so env is configurable at RUNTIME without a rebuild.
# Build with: docker build -f deploy/Dockerfile .
# Run with:   -e NEXT_PUBLIC_DOMAIN=… -e NEXT_PUBLIC_{SUPPORT_EMAIL,CONTACT_EMAIL,PRIVACY_EMAIL,SECURITY_EMAIL}=… [-e NEXT_PUBLIC_GOOGLE_ANALYTICS_ID=…] [-e NEXT_PUBLIC_SOURCE_URL=…] [-e WARMUP_SEED=…]
# The only host input is NEXT_PUBLIC_DOMAIN: every host derives from it (main = DOMAIN, api./id./admin./exercises.DOMAIN, events <tag>.DOMAIN, cookies DOMAIN).
FROM mirror.gcr.io/library/node:26.14.0-alpine@sha256:454d0b047f8c94058fee4e5c4c05c6ff84eb61989321c334cbb6f343f295a9eb AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

ENV NEXT_PUBLIC_DOMAIN="__NEXT_PUBLIC_DOMAIN__"
ENV NEXT_PUBLIC_SUPPORT_EMAIL="__NEXT_PUBLIC_SUPPORT_EMAIL__"
ENV NEXT_PUBLIC_CONTACT_EMAIL="__NEXT_PUBLIC_CONTACT_EMAIL__"
ENV NEXT_PUBLIC_PRIVACY_EMAIL="__NEXT_PUBLIC_PRIVACY_EMAIL__"
ENV NEXT_PUBLIC_SECURITY_EMAIL="__NEXT_PUBLIC_SECURITY_EMAIL__"
ENV NEXT_PUBLIC_SOURCE_URL="__NEXT_PUBLIC_SOURCE_URL__"
ENV NEXT_PUBLIC_API_ENABLED="__NEXT_PUBLIC_API_ENABLED__"
ENV NEXT_PUBLIC_GOOGLE_ANALYTICS_ID="__NEXT_PUBLIC_GOOGLE_ANALYTICS_ID__"
# The warm-up seed is NOT a build input here: the build bakes hash placeholders and the entrypoint derives the flag
# hashes + hint files from WARMUP_SEED at container start (deploy/warmup-flag.sh; no seed: a random one per start).
ENV WARMUP_PLACEHOLDER=1
# rsc-placeholders.mjs: no placeholder may sit in a length-prefixed text row of the RSC payload (its substitution breaks the page).
RUN npm run build && node scripts/csp-inline.mjs && node scripts/rsc-placeholders.mjs

FROM mirror.gcr.io/library/nginx:1.31.10-alpine-slim@sha256:c293b28729906d97fa5302fce3bd79bd27a3ea9a5d9604e21c6ff0ebf14549fc AS runner
COPY --from=build /app/out /usr/share/nginx/html
COPY deploy/nginx/nginx.conf deploy/nginx/server.conf /etc/nginx/
COPY deploy/nginx/listen-http.conf deploy/nginx/listen-https.conf deploy/nginx/client-auth.conf deploy/nginx/health.conf /etc/nginx/snippets/
COPY deploy/docker-entrypoint.sh /docker-entrypoint.d/40-next-public-env.sh
# The base-domain derivation (NEXT_PUBLIC_DOMAIN check, the API host for the CSP), sourced by 40-next-public-env.sh and 50-csp.sh.
COPY deploy/base-domain.sh /usr/local/lib/base-domain.sh
# The warm-up flags: the rule (shell) and its wordlist, used by 40-next-public-env.sh.
COPY deploy/warmup-flag.sh /usr/local/lib/warmup-flag.sh
COPY scripts/warmup-words.txt /usr/local/share/warmup-words.txt
# 50-csp.sh runs after the env substitution: it hashes the inline scripts and writes the CSP header
# snippet that server.conf includes (see the header comment in deploy/csp.sh).
COPY deploy/csp.sh /docker-entrypoint.d/50-csp.sh
# 60-nginx-config.sh renders the listener snippets and runs nginx -t. Defaults (all overridable by env): HTTP 8080, HTTPS 8443 with /tls/tls.crt and
# /tls/tls.key when both exist, client auth "require" when /aop/ca.crt exists, health listener 8081.
COPY deploy/nginx-entrypoint.sh /docker-entrypoint.d/60-nginx-config.sh
RUN chmod +x /docker-entrypoint.d/40-next-public-env.sh /docker-entrypoint.d/50-csp.sh /docker-entrypoint.d/60-nginx-config.sh
EXPOSE 8080 8443 8081
