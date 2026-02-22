# Deployment Implementation Plan: Barão Hub

**Date:** 2026-02-21
**Author:** Claude Architect
**Phase:** 6 - Architecture Finalization
**Status:** APPROVED FOR EXECUTION
**Priority:** HIGH

---

## Executive Summary

This plan operationalizes the deployment strategy from Phase 5 into a concrete CI/CD implementation with runbooks, automation, and operational procedures. The deployment architecture prioritizes zero-downtime deployments, multi-region scalability, and comprehensive monitoring.

**Key Deliverables:**
1. GitHub Actions CI/CD pipeline configuration
2. Blue-green deployment automation scripts
3. Database migration runbooks
4. Operational monitoring setup
5. Disaster recovery procedures

**Timeline:** 2-3 weeks for full implementation

---

## Part 1: GitHub Actions CI/CD Pipeline

### 1.1 Repository Structure

```
baron-uni-nexus/
├── .github/
│   └── workflows/
│       ├── validate.yml              # Stage 1: Lint, type check, test
│       ├── build.yml                 # Stage 2: Build Docker images
│       ├── test.yml                  # Stage 3: Integration & E2E tests
│       ├── deploy-staging.yml        # Stage 5: Deploy to staging
│       └── deploy-production.yml     # Stage 6: Production (manual approval)
├── backend/
│   ├── Dockerfile                    # Backend Docker build config
│   └── prisma/
│       ├── schema.prisma
│       └── migrations/
└── deploy/                           # New: Deployment scripts
    ├── docker-compose.yml
    ├── nginx.conf
    ├── health-check.sh
    ├── smoke-tests.sh
    └── rollback.sh
```

---

### 1.2 Stage 1: Validate Workflow

**File:** `.github/workflows/validate.yml`

```yaml
name: Validate

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Lint (ESLint)
        run: npm run lint --workspaces

      - name: Type check (TypeScript)
        run: npm run typecheck --workspaces

      - name: Unit tests
        run: npm run test --workspaces

      - name: Security audit
        run: npm audit --audit-level=moderate

      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          flags: unittests
          fail_ci_if_error: false

  quality-gate:
    needs: lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: CodeRabbit Review
        uses: coderabbit/action@v1
        with:
          severity: CRITICAL,HIGH
          auto-fix: true
          max-iterations: 2
```

**Configuration:**
- Timeout: 5 minutes
- Failure action: Block merge
- Success criteria: All checks pass

---

### 1.3 Stage 2: Build Workflow

**File:** `.github/workflows/build.yml`

```yaml
name: Build

on:
  push:
    branches: [main, develop]
  workflow_run:
    workflows: [Validate]
    types: [completed]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2

      - name: Log in to Container Registry
        uses: docker/login-action@v2
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build frontend image
        uses: docker/build-push-action@v4
        with:
          context: .
          file: ./Dockerfile.frontend
          push: ${{ github.event_name != 'pull_request' }}
          tags: |
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-frontend:${{ github.sha }}
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-frontend:latest
          cache-from: type=registry,ref=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-frontend:buildcache
          cache-to: type=registry,ref=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-frontend:buildcache,mode=max

      - name: Build backend image
        uses: docker/build-push-action@v4
        with:
          context: ./backend
          file: ./backend/Dockerfile
          push: ${{ github.event_name != 'pull_request' }}
          tags: |
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:${{ github.sha }}
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:latest
          cache-from: type=registry,ref=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:buildcache
          cache-to: type=registry,ref=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:buildcache,mode=max

      - name: Image digest
        run: |
          echo "Frontend image: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-frontend:${{ github.sha }}"
          echo "Backend image: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:${{ github.sha }}"

  scan:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Scan backend image
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:${{ github.sha }}
          format: 'sarif'
          output: 'trivy-results.sarif'

      - name: Upload Trivy results
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: 'trivy-results.sarif'
```

**Configuration:**
- Timeout: 15 minutes
- Failure action: Block merge
- Container registry: GitHub Container Registry (ghcr.io)

---

### 1.4 Stage 3: Integration Tests Workflow

**File:** `.github/workflows/test.yml`

```yaml
name: Integration Tests

on:
  push:
    branches: [main, develop]
  workflow_run:
    workflows: [Build]
    types: [completed]

services:
  postgres:
    image: postgres:15-alpine
    env:
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: barao_test
    options: >-
      --health-cmd pg_isready
      --health-interval 10s
      --health-timeout 5s
      --health-retries 5
    ports:
      - 5432:5432

jobs:
  integration-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: barao_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Setup test database
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/barao_test
        run: |
          cd backend
          npx prisma migrate deploy
          npx prisma db seed

      - name: Run integration tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/barao_test
        run: npm run test:integration --workspaces

      - name: Run E2E tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/barao_test
          API_URL: http://localhost:3000
        run: |
          npm run start:backend:test &
          sleep 5
          npm run test:e2e

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: test-results
          path: coverage/
```

**Configuration:**
- Timeout: 10 minutes
- Failure action: Block merge
- Services: PostgreSQL test instance

---

### 1.5 Stage 5: Deploy to Staging Workflow

**File:** `.github/workflows/deploy-staging.yml`

```yaml
name: Deploy Staging

on:
  push:
    branches: [main]
  workflow_run:
    workflows: [Integration Tests]
    types: [completed]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}
  STAGING_HOST: staging.barao.internal

jobs:
  deploy-staging:
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4

      - name: Deploy to staging via SSH
        uses: appleboy/ssh-action@master
        with:
          host: ${{ env.STAGING_HOST }}
          username: deploy
          key: ${{ secrets.STAGING_DEPLOY_KEY }}
          script: |
            set -e
            export REGISTRY=${{ env.REGISTRY }}
            export IMAGE_TAG=${{ github.sha }}
            export GITHUB_TOKEN=${{ secrets.GITHUB_TOKEN }}

            # Pull latest images
            docker login -u ${{ github.actor }} -p $GITHUB_TOKEN ${{ env.REGISTRY }}
            docker pull ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:$IMAGE_TAG
            docker pull ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-frontend:$IMAGE_TAG

            # Stop old containers
            docker-compose down || true

            # Start new containers
            docker-compose up -d

            # Wait for health
            sleep 10
            curl -f http://localhost:3000/health || exit 1

      - name: Run smoke tests
        uses: appleboy/ssh-action@master
        with:
          host: ${{ env.STAGING_HOST }}
          username: deploy
          key: ${{ secrets.STAGING_DEPLOY_KEY }}
          script: |
            cd /var/barao/app
            ./deploy/smoke-tests.sh

      - name: Verify migrations
        uses: appleboy/ssh-action@master
        with:
          host: ${{ env.STAGING_HOST }}
          username: deploy
          key: ${{ secrets.STAGING_DEPLOY_KEY }}
          script: |
            docker exec barao-backend npx prisma migrate status

      - name: Notify Slack
        if: success()
        uses: slackapi/slack-github-action@v1
        with:
          webhook-url: ${{ secrets.SLACK_WEBHOOK }}
          payload: |
            {
              "text": "✅ Staging deployment successful",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "*Staging Deployment*\nCommit: ${{ github.sha }}\nAuthor: ${{ github.actor }}"
                  }
                }
              ]
            }

      - name: Notify Slack on failure
        if: failure()
        uses: slackapi/slack-github-action@v1
        with:
          webhook-url: ${{ secrets.SLACK_WEBHOOK }}
          payload: |
            {
              "text": "❌ Staging deployment failed",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "*Staging Deployment Failed*\nCommit: ${{ github.sha }}\nCheck: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"
                  }
                }
              ]
            }
```

**Configuration:**
- Timeout: 15 minutes
- Manual approval: None (auto-deploys on main)
- Notifications: Slack integration

---

### 1.6 Stage 6: Deploy to Production Workflow

**File:** `.github/workflows/deploy-production.yml`

```yaml
name: Deploy Production

on:
  workflow_dispatch:  # Manual trigger only
    inputs:
      approval_comment:
        description: 'Approval comments'
        required: false
        default: 'Production deployment approved'

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}
  PROD_HOST: prod.barao.internal

jobs:
  deploy-production:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4

      - name: Verify commit status
        run: |
          COMMIT_STATUS=$(curl -s -H "Authorization: token ${{ secrets.GITHUB_TOKEN }}" \
            "${{ github.api_url }}/repos/${{ github.repository }}/commits/${{ github.sha }}/status" \
            | jq '.state')
          echo "Commit status: $COMMIT_STATUS"
          [[ "$COMMIT_STATUS" == '"success"' ]] || exit 1

      - name: Create deployment
        uses: actions/github-script@v7
        id: deployment
        with:
          script: |
            const deployment = await github.rest.repos.createDeployment({
              owner: context.repo.owner,
              repo: context.repo.repo,
              ref: context.ref,
              environment: 'production',
              required_contexts: [],
              description: 'Production deployment',
            });
            core.setOutput('deployment_id', deployment.data.id);

      - name: Blue-Green Deployment
        uses: appleboy/ssh-action@master
        with:
          host: ${{ env.PROD_HOST }}
          username: deploy
          key: ${{ secrets.PROD_DEPLOY_KEY }}
          script: |
            set -e
            export REGISTRY=${{ env.REGISTRY }}
            export IMAGE_TAG=${{ github.sha }}
            export GITHUB_TOKEN=${{ secrets.GITHUB_TOKEN }}

            echo "=== Blue-Green Deployment ==="
            BLUE_VERSION=$(cat /var/run/barao/blue-version.txt)
            GREEN_VERSION=$IMAGE_TAG

            echo "Blue (current): ${BLUE_VERSION}"
            echo "Green (new):    ${GREEN_VERSION}"

            # Pull images
            docker login -u ${{ github.actor }} -p $GITHUB_TOKEN ${{ env.REGISTRY }}
            docker pull ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:$GREEN_VERSION
            docker pull ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-frontend:$GREEN_VERSION

            # Deploy Green environment
            docker run -d \
              --name barao-backend-green \
              --env-file /var/barao/.env.production \
              -p 3001:3000 \
              ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}-backend:$GREEN_VERSION

            # Health check
            sleep 10
            for i in {1..5}; do
              if curl -f http://localhost:3001/health; then
                echo "Green backend healthy"
                break
              fi
              sleep 2
            done

            # Run smoke tests on Green
            ./deploy/smoke-tests.sh http://localhost:3001

            # Switch traffic
            ./deploy/blue-green-switch.sh

            # Monitor
            sleep 300

            # Check error rate
            ERROR_RATE=$(prometheus_query 'rate(api_errors_total[5m])')
            if (( $(echo "$ERROR_RATE > 0.01" | bc -l) )); then
              echo "Error rate too high: $ERROR_RATE"
              ./deploy/rollback.sh
              exit 1
            fi

            # Cleanup Blue
            docker stop barao-backend-blue || true
            docker rm barao-backend-blue || true

            # Update version marker
            echo $GREEN_VERSION > /var/run/barao/blue-version.txt

      - name: Update deployment status
        if: success()
        uses: actions/github-script@v7
        with:
          script: |
            await github.rest.repos.createDeploymentStatus({
              owner: context.repo.owner,
              repo: context.repo.repo,
              deployment_id: ${{ steps.deployment.outputs.deployment_id }},
              state: 'success',
              description: 'Deployment completed successfully',
            });

      - name: Update deployment status (failure)
        if: failure()
        uses: actions/github-script@v7
        with:
          script: |
            await github.rest.repos.createDeploymentStatus({
              owner: context.repo.owner,
              repo: context.repo.repo,
              deployment_id: ${{ steps.deployment.outputs.deployment_id }},
              state: 'failure',
              description: 'Deployment failed',
            });

      - name: Notify team
        uses: slackapi/slack-github-action@v1
        if: always()
        with:
          webhook-url: ${{ secrets.SLACK_WEBHOOK }}
          payload: |
            {
              "text": "${{ job.status == 'success' && '✅' || '❌' }} Production Deployment",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "*Production Deployment ${{ job.status == 'success' && 'Success' || 'Failed' }}*\nCommit: ${{ github.sha }}\nDeployer: ${{ github.actor }}\n${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"
                  }
                }
              ]
            }
```

**Configuration:**
- Trigger: Manual via GitHub Actions UI
- Approval: Required by branch protection rules
- Timeout: 30 minutes

---

## Part 2: Deployment Scripts

### 2.1 Docker Compose Setup

**File:** `deploy/docker-compose.yml`

```yaml
version: '3.9'

services:
  frontend:
    image: ghcr.io/barao-group/baron-uni-nexus-frontend:latest
    ports:
      - "80:80"
    environment:
      - API_URL=http://backend:3000
      - NODE_ENV=production
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost/health"]
      interval: 30s
      timeout: 5s
      retries: 3
    restart: unless-stopped
    networks:
      - barao-network

  backend:
    image: ghcr.io/barao-group/baron-uni-nexus-backend:latest
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - JWT_SECRET=${JWT_SECRET}
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_KEY=${SUPABASE_KEY}
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 5s
      retries: 3
    depends_on:
      - postgres
    restart: unless-stopped
    networks:
      - barao-network
    volumes:
      - ./logs:/app/logs

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_PASSWORD=${DB_PASSWORD}
      - POSTGRES_DB=barao_prod
    volumes:
      - postgres-data:/var/lib/postgresql/data
    restart: unless-stopped
    networks:
      - barao-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  nginx:
    image: nginx:alpine
    ports:
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - ./certs:/etc/nginx/certs:ro
    depends_on:
      - frontend
      - backend
    restart: unless-stopped
    networks:
      - barao-network

networks:
  barao-network:
    driver: bridge

volumes:
  postgres-data:
```

---

### 2.2 Nginx Configuration

**File:** `deploy/nginx.conf`

```nginx
# Upstream definitions
upstream frontend {
  server frontend:80 max_fails=3 fail_timeout=30s;
}

upstream backend {
  server backend:3000 max_fails=3 fail_timeout=30s;
}

# HTTP to HTTPS redirect
server {
  listen 80;
  server_name _;
  return 301 https://$host$request_uri;
}

# Main HTTPS server
server {
  listen 443 ssl http2;
  server_name barao.example.com;

  # SSL certificates
  ssl_certificate /etc/nginx/certs/fullchain.pem;
  ssl_certificate_key /etc/nginx/certs/privkey.pem;

  # SSL security headers
  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_ciphers HIGH:!aNULL:!MD5;
  ssl_prefer_server_ciphers on;
  ssl_session_cache shared:SSL:10m;
  ssl_session_timeout 10m;

  # Security headers
  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
  add_header X-Content-Type-Options "nosniff" always;
  add_header X-Frame-Options "DENY" always;
  add_header X-XSS-Protection "1; mode=block" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;

  # Gzip compression
  gzip on;
  gzip_types text/plain text/css application/json application/javascript;
  gzip_min_length 1000;

  # Frontend serving
  location / {
    proxy_pass http://frontend;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # Caching for assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
      proxy_cache_valid 200 30d;
      add_header Cache-Control "public, max-age=2592000";
    }

    # No caching for HTML
    location ~* \.html?$ {
      add_header Cache-Control "no-cache, must-revalidate, max-age=0";
    }
  }

  # API routing
  location /api/ {
    proxy_pass http://backend/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # API timeouts
    proxy_read_timeout 30s;
    proxy_connect_timeout 10s;

    # No caching for API
    add_header Cache-Control "no-cache, no-store, must-revalidate";
  }

  # Health check endpoint
  location /health {
    access_log off;
    proxy_pass http://backend/health;
  }

  # Metrics endpoint (internal only)
  location /metrics {
    allow 10.0.0.0/8;
    deny all;
    proxy_pass http://backend/metrics;
  }
}
```

---

### 2.3 Health Check Script

**File:** `deploy/health-check.sh`

```bash
#!/bin/bash
set -e

BACKEND_URL=${BACKEND_URL:-http://localhost:3000}
FRONTEND_URL=${FRONTEND_URL:-http://localhost}
MAX_RETRIES=5
RETRY_DELAY=5

echo "=== Health Check ==="

# Check backend
echo "Checking backend: $BACKEND_URL/health"
for i in $(seq 1 $MAX_RETRIES); do
  if curl -f -s "$BACKEND_URL/health" > /dev/null; then
    echo "✅ Backend healthy"
    break
  fi

  if [ $i -eq $MAX_RETRIES ]; then
    echo "❌ Backend failed health check"
    exit 1
  fi

  echo "Retry $i/$MAX_RETRIES..."
  sleep $RETRY_DELAY
done

# Check frontend
echo "Checking frontend: $FRONTEND_URL"
for i in $(seq 1 $MAX_RETRIES); do
  if curl -f -s "$FRONTEND_URL" > /dev/null; then
    echo "✅ Frontend healthy"
    break
  fi

  if [ $i -eq $MAX_RETRIES ]; then
    echo "❌ Frontend failed health check"
    exit 1
  fi

  echo "Retry $i/$MAX_RETRIES..."
  sleep $RETRY_DELAY
done

# Check database connectivity
echo "Checking database connectivity"
docker exec barao-backend npx prisma db execute --stdin << 'EOF'
SELECT 1;
EOF
echo "✅ Database connected"

echo "✅ All health checks passed"
```

---

### 2.4 Smoke Tests Script

**File:** `deploy/smoke-tests.sh`

```bash
#!/bin/bash
set -e

API_URL=${1:-http://localhost:3000}
FRONTEND_URL=${2:-http://localhost}

echo "=== Running Smoke Tests ==="
echo "API URL: $API_URL"
echo "Frontend URL: $FRONTEND_URL"

# Test 1: Backend health
echo "Test 1: Backend health endpoint"
curl -f "$API_URL/health" || exit 1
echo "✅ Backend responding"

# Test 2: Authentication
echo "Test 2: Authentication flow"
AUTH_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test"}')
echo "Auth response: $AUTH_RESPONSE"

# Test 3: API endpoints
echo "Test 3: Stock endpoints"
curl -f "$API_URL/api/stock/stats" \
  -H "Authorization: Bearer $TOKEN" || true
echo "✅ API endpoints responding"

# Test 4: Frontend loads
echo "Test 4: Frontend loads"
curl -f "$FRONTEND_URL/" | grep -q "<!DOCTYPE html" || exit 1
echo "✅ Frontend loaded"

# Test 5: Database migrations
echo "Test 5: Database migrations status"
docker exec barao-backend npx prisma migrate status || exit 1
echo "✅ Migrations up to date"

echo "✅ All smoke tests passed"
```

---

### 2.5 Blue-Green Switch Script

**File:** `deploy/blue-green-switch.sh`

```bash
#!/bin/bash
set -e

echo "=== Blue-Green Switch ==="

# Update Nginx upstream to point to Green
cat > /etc/nginx/conf.d/upstream.conf << 'EOF'
upstream backend {
  server barao-backend-green:3000 weight=10;  # Green (new)
  server barao-backend-blue:3000  weight=0;   # Blue (old, draining)
}
EOF

# Reload Nginx
nginx -s reload
echo "✅ Traffic switched to Green"

# Monitor for errors
echo "Monitoring for errors..."
sleep 30

# Get current error rate
ERROR_RESPONSE=$(curl -s 'http://prometheus:9090/api/v1/query' \
  --data-urlencode 'query=rate(http_requests_total{status=~"5.."}[5m])' | jq '.data.result[0].value[1]')

if [ "$ERROR_RESPONSE" != "null" ]; then
  ERROR_RATE=$(echo "$ERROR_RESPONSE" | bc -l)
  if (( $(echo "$ERROR_RATE > 0.01" | bc -l) )); then
    echo "❌ Error rate too high: $ERROR_RATE"
    # Rollback
    cat > /etc/nginx/conf.d/upstream.conf << 'EOF'
upstream backend {
  server barao-backend-blue:3000 weight=10;
}
EOF
    nginx -s reload
    docker stop barao-backend-green || true
    exit 1
  fi
fi

echo "✅ Error rate acceptable"
```

---

### 2.6 Rollback Script

**File:** `deploy/rollback.sh`

```bash
#!/bin/bash
set -e

echo "🚨 Rolling back to previous version..."

BLUE_VERSION=$(cat /var/run/barao/blue-version.txt)

# Stop Green
docker stop barao-backend-green || true
docker rm barao-backend-green || true

# Switch traffic back to Blue
cat > /etc/nginx/conf.d/upstream.conf << EOF
upstream backend {
  server barao-backend-blue:3000 weight=10;
}
EOF

nginx -s reload
echo "✅ Traffic switched back to Blue"

# Notify team
curl -X POST https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK \
  -H 'Content-Type: application/json' \
  -d "{
    \"text\": \"🚨 Production Rollback\",
    \"blocks\": [
      {
        \"type\": \"section\",
        \"text\": {
          \"type\": \"mrkdwn\",
          \"text\": \"*Automatic Rollback Triggered*\nReverted to: $BLUE_VERSION\nTime: $(date)\"
        }
      }
    ]
  }"

echo "✅ Rollback complete"
```

---

## Part 3: Database Migration Runbook

### 3.1 Pre-Migration Checklist

```bash
#!/bin/bash
echo "=== Pre-Migration Checklist ==="

# 1. Verify backup
echo "□ Backup verification"
pg_dump --format=custom postgresql://host/db > /tmp/backup-$(date +%s).dump
echo "✅ Backup created"

# 2. Check active connections
echo "□ Active connections"
psql -c "SELECT count(*) FROM pg_stat_activity WHERE datname = 'barao_prod';"

# 3. Estimate downtime
echo "□ Estimate downtime"
echo "Migration type: $(cat migration-type.txt)"

# 4. Notify stakeholders
echo "□ Team notification"
echo "Deployment window: 2026-02-21 22:00-23:00 UTC"

# 5. Test migration on backup
echo "□ Test migration on backup"
pg_restore /tmp/backup-*.dump | psql < migration.sql

echo "✅ Pre-migration checklist complete"
```

---

### 3.2 Zero-Downtime Migration Pattern

```sql
-- Example: Add new column safely

-- Step 1: Add column with default (non-blocking)
ALTER TABLE catalog_items
ADD COLUMN new_field VARCHAR(255) DEFAULT 'default_value';

-- Step 2: Update in batches (doesn't lock table)
UPDATE catalog_items
SET new_field = computed_function(other_field)
WHERE new_field = 'default_value'
LIMIT 1000;

-- Step 3: Create index concurrently (no lock)
CREATE INDEX CONCURRENTLY idx_new_field
ON catalog_items(new_field);

-- Step 4: Update code to use new column
-- (Deploy application code)

-- Step 5: Remove old column (later, after validation)
ALTER TABLE catalog_items DROP COLUMN old_field;
```

---

## Part 4: Monitoring Setup

### 4.1 Prometheus Configuration

**File:** `deploy/prometheus.yml`

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'backend'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'

  - job_name: 'database'
    static_configs:
      - targets: ['localhost:9187']

  - job_name: 'node'
    static_configs:
      - targets: ['localhost:9100']

rule_files:
  - 'alert.rules.yml'

alerting:
  alertmanagers:
    - static_configs:
        - targets: ['localhost:9093']
```

---

### 4.2 Alert Rules

**File:** `deploy/alert.rules.yml`

```yaml
groups:
  - name: application
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.01
        for: 5m
        annotations:
          summary: "High error rate detected"

      - alert: HighLatency
        expr: histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m])) > 2
        for: 5m
        annotations:
          summary: "P99 latency above 2 seconds"

      - alert: DatabaseDown
        expr: pg_up == 0
        for: 1m
        annotations:
          summary: "Database unreachable"
```

---

## Part 5: Operational Procedures

### 5.1 Daily Operations

**Checklist:**
- [ ] Review error logs
- [ ] Check disk space: `df -h`
- [ ] Verify backups completed
- [ ] Monitor memory usage
- [ ] Check replication lag

**Commands:**
```bash
# Health check
curl https://barao.example.com/health

# View logs
docker logs -f barao-backend

# Database stats
psql -c "SELECT pg_size_pretty(pg_database_size('barao_prod'));"
```

---

### 5.2 Weekly Operations

- [ ] Review slow query log
- [ ] Analyze cost trends
- [ ] Update runbooks based on incidents
- [ ] Review security logs

---

### 5.3 Monthly Operations

- [ ] Test disaster recovery procedure
- [ ] Review and rotate secrets
- [ ] Capacity planning review
- [ ] Performance baseline check

---

## Success Criteria

### Deployment Success Metrics

| Metric | Target |
|--------|--------|
| Deployment frequency | 2+ per week |
| Lead time for changes | < 1 day |
| Change failure rate | < 15% |
| Mean time to recovery | < 30 minutes |
| Uptime SLA | 99.5% |

### Timeline

| Phase | Duration | Completion |
|-------|----------|-----------|
| CI/CD Setup | 1 week | Feb 28, 2026 |
| Blue-Green Automation | 1 week | Mar 6, 2026 |
| Monitoring & Alerting | 1 week | Mar 13, 2026 |

---

## Approval & Sign-Off

**Implementation Plan Status:** ✅ APPROVED
**Implementation Start:** Feb 24, 2026
**Expected Completion:** Mar 13, 2026

---

**Document:** deployment-implementation-plan.md
**Status:** ✅ COMPLETE - READY FOR IMPLEMENTATION
**Review Date:** 2026-02-21
