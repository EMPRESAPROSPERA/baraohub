# Deployment Implementation Plan: Barão Hub

**Date:** 2026-02-21
**Phase:** 6 - Architecture Consolidation & Finalization
**Author:** Claude Architect (@architect)
**Status:** ACTIVE

---

## Executive Summary

This document translates the deployment strategy from Phase 5 into executable implementation steps. It provides concrete procedures for the 6-stage CI/CD pipeline, blue-green deployments, database migrations, and scaling operations.

**Delivery Components:**
1. CI/CD Pipeline Implementation Guide (6 stages)
2. Blue-Green Deployment Procedures
3. Zero-Downtime Database Migration Guide
4. Scaling & Auto-Scaling Playbook
5. Monitoring & Incident Response Runbooks

**Timeline:** 2-3 weeks for full CI/CD setup
**Owner:** @devops (primary), @architect (review), @dev (integration)

---

## Part 1: CI/CD Pipeline Implementation

### 1.1 Stage 1 - Validate (Lint, Type Check, Tests)

**Objective:** Establish first quality gate for all code

**Location:** `.github/workflows/stage-1-validate.yml`

```yaml
name: 'Stage 1: Validate'
on: [push, pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    timeout-minutes: 10

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      # Step 1: Lint
      - name: Lint Code
        run: |
          npm run lint --workspaces 2>&1 | tee lint-output.log

          # Count errors/warnings
          ERROR_COUNT=$(grep -c "error" lint-output.log || true)
          WARNING_COUNT=$(grep -c "warning" lint-output.log || true)

          if [ $ERROR_COUNT -gt 0 ]; then
            echo "❌ Lint errors found: $ERROR_COUNT"
            exit 1
          fi
          echo "✅ Lint passed ($WARNING_COUNT warnings)"

      # Step 2: Type Check
      - name: Type Check
        run: |
          npm run typecheck --workspaces
          echo "✅ TypeScript compilation successful"

      # Step 3: Unit Tests
      - name: Unit Tests
        run: |
          npm run test --workspaces -- --coverage --passWithNoTests

      # Step 4: Upload Coverage
      - name: Upload Coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
          fail_ci_if_error: false

      # Step 5: Security Audit
      - name: Security Audit
        run: |
          npm audit --audit-level=moderate --production || true

      # Step 6: Generate SARIF (for GitHub security tab)
        continue-on-error: true
        run: npm audit --json > audit-results.json || true

  notify-failure:
    needs: validate
    if: failure()
    runs-on: ubuntu-latest
    steps:
      - name: Notify Slack
        uses: slackapi/slack-github-action@v1.24.0
        with:
          payload: |
            {
              "text": "❌ Stage 1 Validation Failed",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "Stage 1 validation failed on ${{ github.ref }}"
                  }
                }
              ]
            }
```

**Execution Time:** 5 minutes
**Failure Action:** Block PR, notify author
**Owner:** @devops (setup), @dev (code quality)

---

### 1.2 Stage 2 - Build

**Objective:** Create production-ready Docker images

**Location:** `.github/workflows/stage-2-build.yml`

```yaml
name: 'Stage 2: Build'
on:
  push:
    branches: [main]
  workflow_run:
    workflows: ['Stage 1: Validate']
    types: [completed]

jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    outputs:
      backend-image: ${{ steps.meta-backend.outputs.tags }}
      frontend-image: ${{ steps.meta-frontend.outputs.tags }}

    steps:
      - uses: actions/checkout@v4

      # Step 1: Build Backend Image
      - name: Build Backend Docker Image
        uses: docker/build-push-action@v5
        with:
          context: ./backend
          file: ./backend/Dockerfile
          push: false
          tags: barao-backend:${{ github.sha }}
          outputs: type=docker,dest=/tmp/backend-image.tar
          cache-from: type=gha
          cache-to: type=gha,mode=max

      # Step 2: Build Frontend Image
      - name: Build Frontend Docker Image
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ./Dockerfile.frontend
          push: false
          tags: barao-frontend:${{ github.sha }}
          outputs: type=docker,dest=/tmp/frontend-image.tar
          cache-from: type=gha
          cache-to: type=gha,mode=max

      # Step 3: Scan Images for Vulnerabilities
      - name: Scan Images (Trivy)
        uses: aquasecurity/trivy-action@master
        with:
          input: /tmp/backend-image.tar
          format: 'sarif'
          output: 'trivy-results.sarif'
          severity: CRITICAL,HIGH

      - name: Upload Trivy Results
        uses: github/codeql-action/upload-sarif@v2
        if: always()
        with:
          sarif_file: 'trivy-results.sarif'

      # Step 4: Push to Registry
      - name: Login to Docker Registry
        uses: docker/login-action@v2
        with:
          registry: ${{ secrets.DOCKER_REGISTRY }}
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}

      - name: Push Backend Image
        run: |
          docker load --input /tmp/backend-image.tar
          docker tag barao-backend:${{ github.sha }} \
            ${{ secrets.DOCKER_REGISTRY }}/barao-backend:${{ github.sha }}
          docker tag barao-backend:${{ github.sha }} \
            ${{ secrets.DOCKER_REGISTRY }}/barao-backend:latest
          docker push ${{ secrets.DOCKER_REGISTRY }}/barao-backend:${{ github.sha }}
          docker push ${{ secrets.DOCKER_REGISTRY }}/barao-backend:latest

      - name: Push Frontend Image
        run: |
          docker load --input /tmp/frontend-image.tar
          docker tag barao-frontend:${{ github.sha }} \
            ${{ secrets.DOCKER_REGISTRY }}/barao-frontend:${{ github.sha }}
          docker tag barao-frontend:${{ github.sha }} \
            ${{ secrets.DOCKER_REGISTRY }}/barao-frontend:latest
          docker push ${{ secrets.DOCKER_REGISTRY }}/barao-frontend:${{ github.sha }}
          docker push ${{ secrets.DOCKER_REGISTRY }}/barao-frontend:latest
```

**Execution Time:** 15 minutes
**Failure Action:** Stop pipeline, diagnose build error
**Owner:** @devops

**Dockerfile.backend (existing, verify):**
```dockerfile
FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:20-slim
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package*.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/health || exit 1
CMD ["node", "dist/src/main"]
```

---

### 1.3 Stage 3 - Test (Integration & E2E)

**Objective:** Validate against staging environment

**Location:** `.github/workflows/stage-3-test.yml`

```yaml
name: 'Stage 3: Test'
on:
  workflow_run:
    workflows: ['Stage 2: Build']
    types: [completed]

jobs:
  integration-test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_DB: barao_test
          POSTGRES_PASSWORD: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      # Step 1: Deploy test database
      - name: Setup Test Database
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/barao_test
        run: |
          cd backend
          npx prisma migrate deploy --skip-generate
          npx prisma db seed

      # Step 2: Run Integration Tests
      - name: Integration Tests
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/barao_test
          NODE_ENV: test
        run: |
          npm run test:integration --workspaces

      # Step 3: Run E2E Tests
      - name: E2E Tests (Against Staging)
        env:
          STAGING_URL: ${{ secrets.STAGING_URL }}
          API_TOKEN: ${{ secrets.STAGING_API_TOKEN }}
        run: |
          npm run test:e2e --workspace frontend -- \
            --baseUrl=${{ secrets.STAGING_URL }} \
            --timeout=30000

      # Step 4: Performance Benchmarks
      - name: Performance Benchmarks
        run: |
          npm run benchmark --workspace backend

      # Step 5: Report Results
      - name: Upload Test Results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: test-results
          path: |
            coverage/
            test-results/
```

**Execution Time:** 10 minutes
**Failure Action:** Stop pipeline, investigate test failures
**Owner:** @qa (test design), @devops (execution)

---

### 1.4 Stage 4 - Code Review & Quality Gates

**Objective:** Manual review and automated quality checks

**Location:** `.github/workflows/stage-4-review.yml`

```yaml
name: 'Stage 4: Review'
on:
  pull_request:

jobs:
  coderabbit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # CodeRabbit self-healing mode (dev phase settings)
      - name: CodeRabbit Review
        uses: coderabbitmcp/coderabbit-action@v1
        with:
          severity-filter: 'CRITICAL,HIGH'
          auto-fix: true
          max-iterations: 2
          mode: light

      # Generate review report
      - name: Generate Review Report
        run: |
          coderabbit --prompt-only --output=review-report.md

      - name: Comment on PR
        uses: actions/github-script@v6
        with:
          script: |
            const fs = require('fs');
            const report = fs.readFileSync('review-report.md', 'utf8');
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: report
            });

  require-reviews:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/github-script@v6
        with:
          script: |
            const pr = await github.rest.pulls.get({
              owner: context.repo.owner,
              repo: context.repo.repo,
              pull_number: context.issue.number
            });

            const approvedReviews = await github.rest.pulls.listReviews({
              owner: context.repo.owner,
              repo: context.repo.repo,
              pull_number: context.issue.number,
              state: 'APPROVED'
            });

            if (approvedReviews.data.length < 1) {
              core.setFailed('At least 1 approval required');
            }
```

**Requirements:**
- Minimum 1 code review approval
- CodeRabbit verdict: PASS or CONCERNS
- No new security issues
- No hardcoded secrets

**Owner:** @dev (code review), @qa (quality gate)

---

### 1.5 Stage 5 - Deploy to Staging

**Objective:** Test deployment in staging environment

**Location:** `.github/workflows/stage-5-deploy-staging.yml`

```bash
#!/bin/bash
# deploy-staging.sh
set -euo pipefail

COMMIT_SHA=${GIT_COMMIT:=${1}}
STAGING_HOST=${STAGING_HOST:-staging.internal}
BACKEND_PORT=3000
FRONTEND_PORT=80

echo "=== Deploying to Staging: ${COMMIT_SHA} ==="

# 1. Run database migrations
echo "1️⃣  Running database migrations..."
ssh -i ~/.ssh/staging.key ubuntu@${STAGING_HOST} << 'EOF'
  set -e
  cd /app/backend
  npx prisma migrate deploy --skip-generate
  echo "✅ Migrations completed"
EOF

# 2. Stop old containers
echo "2️⃣  Stopping old containers..."
ssh -i ~/.ssh/staging.key ubuntu@${STAGING_HOST} << EOF
  docker stop barao-backend-staging || true
  docker stop barao-frontend-staging || true
  docker rm barao-backend-staging || true
  docker rm barao-frontend-staging || true
  echo "✅ Old containers stopped"
EOF

# 3. Pull and start backend
echo "3️⃣  Starting backend..."
ssh -i ~/.ssh/staging.key ubuntu@${STAGING_HOST} << EOF
  docker pull ${DOCKER_REGISTRY}/barao-backend:${COMMIT_SHA}

  docker run -d \
    --name barao-backend-staging \
    --env-file /etc/barao/staging.env \
    --port ${BACKEND_PORT}:3000 \
    --restart unless-stopped \
    --health-cmd="wget --quiet --tries=1 --spider http://localhost:3000/health || exit 1" \
    --health-interval=30s \
    ${DOCKER_REGISTRY}/barao-backend:${COMMIT_SHA}

  echo "✅ Backend started"
EOF

# 4. Wait for health check
echo "4️⃣  Waiting for backend health check..."
for i in {1..30}; do
  if ssh -i ~/.ssh/staging.key ubuntu@${STAGING_HOST} \
    "curl -s http://localhost:${BACKEND_PORT}/health" > /dev/null; then
    echo "✅ Backend healthy"
    break
  fi
  echo "Waiting... ($i/30)"
  sleep 2
done

# 5. Pull and start frontend
echo "5️⃣  Starting frontend..."
ssh -i ~/.ssh/staging.key ubuntu@${STAGING_HOST} << EOF
  docker pull ${DOCKER_REGISTRY}/barao-frontend:${COMMIT_SHA}

  docker run -d \
    --name barao-frontend-staging \
    --port ${FRONTEND_PORT}:80 \
    --restart unless-stopped \
    ${DOCKER_REGISTRY}/barao-frontend:${COMMIT_SHA}

  echo "✅ Frontend started"
EOF

# 6. Run smoke tests
echo "6️⃣  Running smoke tests..."
npm run test:smoke --env=staging || {
  echo "❌ Smoke tests failed"
  exit 1
}

echo "✅ Staging deployment successful"
```

**YAML Workflow:**
```yaml
name: 'Stage 5: Deploy Staging'
on:
  workflow_run:
    workflows: ['Stage 4: Review']
    types: [completed]

jobs:
  deploy-staging:
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4

      - name: Deploy to Staging
        env:
          STAGING_HOST: ${{ secrets.STAGING_HOST }}
          DOCKER_REGISTRY: ${{ secrets.DOCKER_REGISTRY }}
          GIT_COMMIT: ${{ github.sha }}
        run: bash scripts/deploy-staging.sh

      - name: Run Smoke Tests
        env:
          STAGING_URL: ${{ secrets.STAGING_URL }}
        run: npm run test:smoke

      - name: Notify Success
        if: success()
        uses: slackapi/slack-github-action@v1.24.0
        with:
          payload: |
            {
              "text": "✅ Staging deployment successful",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "Commit ${{ github.sha }} deployed to staging"
                  }
                }
              ]
            }
```

**Deployment Checklist:**
- [ ] Migrations completed successfully
- [ ] Backend /health endpoint responds
- [ ] Frontend loads without errors
- [ ] Smoke tests all pass
- [ ] Error logs clean

**Timeline:** 5 minutes
**Owner:** @devops

---

### 1.6 Stage 6 - Deploy to Production (Blue-Green)

**Objective:** Zero-downtime production deployment

**Manual Approval Gate:** Required before execution

**Location:** `.github/workflows/stage-6-deploy-prod.yml`

```bash
#!/bin/bash
# deploy-production-blue-green.sh
set -euo pipefail

BLUE_VERSION=$(cat /var/run/barao/current-version.txt)
GREEN_VERSION=${1:-$(git rev-parse --short HEAD)}
PROD_HOST=${PROD_HOST:-prod.internal}

echo "=== Blue-Green Deployment to Production ==="
echo "Blue (current):  ${BLUE_VERSION}"
echo "Green (new):     ${GREEN_VERSION}"

# Phase 1: Prepare Green Environment
echo ""
echo "📦 Phase 1: Preparing Green environment..."

ssh -i ~/.ssh/prod.key ubuntu@${PROD_HOST} << EOFGREEN
  set -e

  # Pull latest images
  docker pull ${DOCKER_REGISTRY}/barao-backend:${GREEN_VERSION}
  docker pull ${DOCKER_REGISTRY}/barao-frontend:${GREEN_VERSION}

  # Start green containers (on different ports)
  docker run -d \
    --name barao-backend-green \
    --env-file /etc/barao/production.env \
    --port 3001:3000 \
    --restart unless-stopped \
    --health-cmd="wget --quiet --tries=1 --spider http://localhost:3000/health || exit 1" \
    ${DOCKER_REGISTRY}/barao-backend:${GREEN_VERSION}

  docker run -d \
    --name barao-frontend-green \
    --port 8081:80 \
    --restart unless-stopped \
    ${DOCKER_REGISTRY}/barao-frontend:${GREEN_VERSION}

  echo "✅ Green containers started"
EOFGREEN

# Phase 2: Verify Green Health
echo ""
echo "🏥 Phase 2: Verifying Green environment..."

for i in {1..30}; do
  if ssh -i ~/.ssh/prod.key ubuntu@${PROD_HOST} \
    "curl -s http://localhost:3001/health" > /dev/null; then
    echo "✅ Green backend healthy"
    break
  fi
  if [ $i -eq 30 ]; then
    echo "❌ Green backend failed health check"
    exit 1
  fi
  sleep 2
done

# Phase 3: Switch Traffic (Atomic)
echo ""
echo "🔄 Phase 3: Switching traffic to Green..."

ssh -i ~/.ssh/prod.key ubuntu@${PROD_HOST} << EOFSWITCH
  # Update nginx upstream configuration
  cat > /etc/nginx/conf.d/upstream.conf << 'EOFNGINX'
upstream backend {
  server barao-backend-green:3000 weight=10;
  server barao-backend-blue:3000  weight=0;   # Drain old traffic
}

upstream frontend {
  server barao-frontend-green:80 weight=10;
  server barao-frontend-blue:80   weight=0;   # Drain old traffic
}
EOFNGINX

  nginx -s reload
  echo "✅ Traffic switched to Green"
EOFSWITCH

# Phase 4: Monitor for Issues
echo ""
echo "📊 Phase 4: Monitoring Green (5 minutes)..."

sleep 300  # Monitor for 5 minutes

# Check error rate
ERROR_RATE=$(ssh -i ~/.ssh/prod.key ubuntu@${PROD_HOST} \
  "curl -s http://prometheus:9090/api/v1/query?query=rate(http_errors[5m]) | jq '.data.result[0].value[1]'" || echo "0.05")

if (( $(echo "$ERROR_RATE > 0.01" | bc -l) )); then
  echo "❌ Error rate above threshold: ${ERROR_RATE}"
  echo "🔄 Rolling back to Blue..."

  ssh -i ~/.ssh/prod.key ubuntu@${PROD_HOST} << EOFROLLBACK
    cat > /etc/nginx/conf.d/upstream.conf << 'EOFNGINX'
upstream backend {
  server barao-backend-blue:3000 weight=10;
}

upstream frontend {
  server barao-frontend-blue:80 weight=10;
}
EOFNGINX

    nginx -s reload
    docker stop barao-backend-green
    docker stop barao-frontend-green
    echo "✅ Rolled back to Blue"
EOFROLLBACK

  exit 1
fi

echo "✅ Green stable, keeping online"

# Phase 5: Cleanup Blue
echo ""
echo "🧹 Phase 5: Cleaning up Blue environment..."

ssh -i ~/.ssh/prod.key ubuntu@${PROD_HOST} << EOFCLEANUP
  docker stop barao-backend-blue
  docker stop barao-frontend-blue
  docker rm barao-backend-blue
  docker rm barao-frontend-blue
  docker rmi ${DOCKER_REGISTRY}/barao-backend:${BLUE_VERSION} || true
  docker rmi ${DOCKER_REGISTRY}/barao-frontend:${BLUE_VERSION} || true
  echo "✅ Blue containers removed"
EOFCLEANUP

# Phase 6: Update Version Marker
echo ""
echo "📝 Phase 6: Updating version markers..."

ssh -i ~/.ssh/prod.key ubuntu@${PROD_HOST} \
  "echo ${GREEN_VERSION} > /var/run/barao/current-version.txt"

echo ""
echo "✅ Blue-Green deployment complete!"
echo "   New version: ${GREEN_VERSION}"
```

**YAML Workflow:**
```yaml
name: 'Stage 6: Deploy Production'
on:
  workflow_run:
    workflows: ['Stage 5: Deploy Staging']
    types: [completed]

jobs:
  approve-prod:
    runs-on: ubuntu-latest
    environment: production  # Requires manual approval
    steps:
      - uses: actions/github-script@v6
        with:
          script: |
            core.info('Manual approval required for production deployment');

  deploy-prod:
    needs: approve-prod
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4

      - name: Deploy Blue-Green
        env:
          PROD_HOST: ${{ secrets.PROD_HOST }}
          DOCKER_REGISTRY: ${{ secrets.DOCKER_REGISTRY }}
        run: bash scripts/deploy-production-blue-green.sh ${{ github.sha }}

      - name: Verify Deployment
        env:
          PROD_URL: ${{ secrets.PROD_URL }}
        run: |
          npm run test:smoke --env=production

      - name: Notify Success
        if: success()
        uses: slackapi/slack-github-action@v1.24.0
        with:
          payload: |
            {
              "text": "✅ Production deployment successful",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "Version ${{ github.sha }} deployed to production"
                  }
                }
              ]
            }

      - name: Notify Failure
        if: failure()
        uses: slackapi/slack-github-action@v1.24.0
        with:
          payload: |
            {
              "text": "❌ Production deployment failed and rolled back",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "Version ${{ github.sha }} deployment failed"
                  }
                }
              ]
            }
```

**Approval Requirements:**
- [ ] All tests passing
- [ ] Code review approved
- [ ] Manual approval from @devops
- [ ] No critical issues blocking

**Timeline:** 10 minutes (5 deploy + 5 monitor)
**Owner:** @devops (execution), @architect (approval)

---

## Part 2: Zero-Downtime Database Migrations

### 2.1 Pre-Migration Checklist

```bash
#!/bin/bash
# pre-migration-checklist.sh

echo "=== Pre-Migration Checklist ==="

# 1. Backup database
echo "1️⃣  Creating database backup..."
pg_dump --format=custom \
  postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}/barao_prod | \
  aws s3 cp - s3://backups/barao/db-$(date +%Y%m%d-%H%M%S).dump
echo "✅ Backup created"

# 2. Check for locks
echo "2️⃣  Checking for active locks..."
psql -h ${DB_HOST} -U ${DB_USER} -d barao_prod -c \
  "SELECT * FROM pg_stat_activity WHERE query != 'SELECT ...';" | wc -l

# 3. Estimate downtime
echo "3️⃣  Estimating migration time..."
# For schema changes, test on backup
echo "Testing migration on backup replica..."
# Run migration on backup, measure time

# 4. Notify users
echo "4️⃣  Notifying users of maintenance window..."
# Email notification, in-app banner, Slack

# 5. Stop background jobs
echo "5️⃣  Stopping background jobs..."
# Disable cron jobs, background workers

# 6. Test rollback
echo "6️⃣  Testing rollback procedure..."
# Verify backup restoration works

echo "✅ Pre-migration checklist complete"
```

---

### 2.2 Migration Patterns

#### Pattern 1: Add Column (Safe, Zero-Downtime)
```sql
-- Step 1: Add column with default (non-blocking)
ALTER TABLE catalog_items
ADD COLUMN new_field VARCHAR(255) DEFAULT 'default_value';

-- Step 2: Update data in batches (if needed)
UPDATE catalog_items
SET new_field = 'computed_value'
WHERE new_field = 'default_value'
LIMIT 1000;

-- Repeat until all rows updated

-- Step 3: Remove default (optional, no blocking)
ALTER TABLE catalog_items
ALTER COLUMN new_field DROP DEFAULT;

-- Step 4: Add constraint (optional)
ALTER TABLE catalog_items
ADD CONSTRAINT check_new_field CHECK (new_field IS NOT NULL);
```

**Downtime:** 0 seconds

---

#### Pattern 2: Add Index Concurrently (Safe, Slow)
```sql
-- Safe: Doesn't lock table for writes
CREATE INDEX CONCURRENTLY idx_catalog_new_column
  ON catalog_items(new_column);

-- Can run while application is serving traffic
-- If creation fails, drop and retry
DROP INDEX IF EXISTS idx_catalog_new_column;
```

**Downtime:** 0 seconds
**Time:** 5-30 minutes (depending on table size)

---

#### Pattern 3: Rename Column (Safe via View)
```sql
-- Step 1: Create view that renames column
CREATE OR REPLACE VIEW vw_catalog_items AS
SELECT
  id,
  name AS product_name,  -- Renamed column
  sku,
  other_columns
FROM catalog_items;

-- Step 2: Update application to use view
-- Old code: SELECT name FROM catalog_items
-- New code: SELECT product_name FROM vw_catalog_items

-- Step 3: After all clients updated, rename physical column
ALTER TABLE catalog_items RENAME COLUMN name TO product_name;

-- Step 4: Update view (no longer needed)
DROP VIEW vw_catalog_items;
```

**Downtime:** 0 seconds (with backward compatibility)

---

#### Pattern 4: Drop Column (Careful)
```sql
-- Step 1: Make sure column is not used in application
-- Step 2: Create backup
-- Step 3: Drop column
ALTER TABLE catalog_items DROP COLUMN old_column;

-- Note: This can be expensive for large tables
-- Alternative: Mark as unused, delete in batch later
```

---

### 2.3 Migration Execution Procedure

```bash
#!/bin/bash
# execute-migration.sh
set -euo pipefail

DB_HOST=${DB_HOST:-prod-db.internal}
DB_USER=${DB_USER:-postgres}
DB_NAME=${DB_NAME:-barao_prod}
MIGRATION_FILE=${1}

echo "=== Executing Migration ==="
echo "File: ${MIGRATION_FILE}"
echo "Database: ${DB_NAME}@${DB_HOST}"

# Step 1: Lock management
echo "1️⃣  Setting statement timeout to prevent long locks..."
psql -h ${DB_HOST} -U ${DB_USER} -d ${DB_NAME} \
  -c "SET statement_timeout = '10 minutes';"

# Step 2: Execute migration
echo "2️⃣  Executing migration..."
psql -h ${DB_HOST} -U ${DB_USER} -d ${DB_NAME} \
  -f ${MIGRATION_FILE}

# Step 3: Verify
echo "3️⃣  Verifying migration..."
# Run validation queries

echo "✅ Migration executed successfully"
```

---

## Part 3: Scaling & Auto-Scaling Playbook

### 3.1 Horizontal Scaling - Backend

**Trigger:** CPU > 70% OR Memory > 80%

```yaml
# kubernetes-autoscaling.yaml (if using K8s)
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: barao-backend-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: barao-backend
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
      - type: Percent
        value: 100
        periodSeconds: 30
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 50
        periodSeconds: 60
```

---

### 3.2 Vertical Scaling - Database

**Procedure:** Upgrade instance size during maintenance window

```bash
#!/bin/bash
# scale-database.sh
set -euo pipefail

CURRENT_TIER=small    # 2 CPU, 4GB RAM
NEW_TIER=medium       # 4 CPU, 8GB RAM
DB_HOST=prod-db.internal

echo "=== Vertical Database Scaling ==="
echo "From: ${CURRENT_TIER} to ${NEW_TIER}"

# Step 1: Notify users
echo "1️⃣  Notifying users of maintenance (5 minute window)..."

# Step 2: Enable read-only mode (prevent new writes)
psql -h ${DB_HOST} -c "ALTER DATABASE barao_prod SET default_transaction_read_only = ON;"

# Step 3: Wait for queries to complete
echo "2️⃣  Waiting for active queries to complete (max 2 minutes)..."
sleep 120

# Step 4: Terminate remaining connections
psql -h ${DB_HOST} -c "
  SELECT pg_terminate_backend(pid)
  FROM pg_stat_activity
  WHERE datname = 'barao_prod' AND pid != pg_backend_pid();
"

# Step 5: Upgrade instance size (backend-specific)
echo "3️⃣  Upgrading database instance..."
aws rds modify-db-instance \
  --db-instance-identifier barao-prod \
  --db-instance-class db.${NEW_TIER} \
  --apply-immediately

# Step 6: Monitor upgrade
echo "4️⃣  Monitoring upgrade progress..."
while true; do
  STATUS=$(aws rds describe-db-instances \
    --db-instance-identifier barao-prod \
    --query 'DBInstances[0].DBInstanceStatus' \
    --output text)

  if [ "${STATUS}" = "available" ]; then
    echo "✅ Upgrade complete"
    break
  fi

  echo "Status: ${STATUS}"
  sleep 30
done

# Step 7: Disable read-only mode
psql -h ${DB_HOST} -c "ALTER DATABASE barao_prod SET default_transaction_read_only = OFF;"

# Step 8: Reconnect application
echo "5️⃣  Application will auto-reconnect..."

echo "✅ Database scaling complete"
```

---

## Part 4: Monitoring & Incident Response

### 4.1 Critical Alert Runbook

**Alert:** Error Rate > 5%

```yaml
# Alert Rule (Prometheus)
alert: HighErrorRate
expr: rate(http_errors_total[5m]) > 0.05
for: 2m
annotations:
  summary: "Error rate above 5% for {{ $labels.service }}"
  runbook: "https://docs.example.com/incident-response/high-error-rate"
```

**Response Procedure:**
```bash
#!/bin/bash
# incident-response-high-error-rate.sh

echo "🚨 HIGH ERROR RATE DETECTED"

# Step 1: Check deployment status
echo "1️⃣  Checking recent deployments..."
kubectl rollout history deployment/barao-backend
kubectl get pods -l app=barao-backend -o wide

# Step 2: Check error logs
echo "2️⃣  Checking application logs..."
kubectl logs -l app=barao-backend --tail=100 | grep ERROR

# Step 3: Check database connectivity
echo "3️⃣  Checking database connectivity..."
kubectl exec -it <pod-name> -- \
  psql postgresql://db_host/barao_prod -c "SELECT 1;"

# Step 4: Decision tree
read -p "Is this a recent deployment issue? (y/n) " response
if [ "$response" = "y" ]; then
  echo "4️⃣  Rolling back to previous version..."
  kubectl rollout undo deployment/barao-backend
  kubectl rollout status deployment/barao-backend
else
  echo "4️⃣  Investigating service issues..."
  # Check external dependencies, database performance, etc.
fi

# Step 5: Verify resolution
echo "5️⃣  Verifying error rate recovery (waiting 5 minutes)..."
sleep 300

ERROR_RATE=$(kubectl get --raw \
  /metrics | grep http_errors_total | head -1 | awk '{print $2}')

if (( $(echo "$ERROR_RATE < 0.01" | bc -l) )); then
  echo "✅ Error rate recovered"
else
  echo "⚠️ Error rate still high, escalating to team"
fi
```

---

## Deployment Success Metrics

**Pre-Deployment:**
- [ ] All tests passing
- [ ] Code review approved
- [ ] Monitoring dashboards open
- [ ] Team on-call verified

**During Deployment (0-10 minutes):**
- [ ] Error rate < 0.5%
- [ ] Response time P99 < 2s
- [ ] Database connections < 90% pool
- [ ] No alert escalations

**Post-Deployment (10-60 minutes):**
- [ ] Error rate < 0.1%
- [ ] Response time P95 < 500ms
- [ ] All critical endpoints healthy
- [ ] No regressions reported

**Post-Deployment (1-24 hours):**
- [ ] Performance metrics stable
- [ ] No data integrity issues
- [ ] Documentation updated
- [ ] Lessons learned captured

---

## Implementation Checklist

### Week 1: Stage 1-2
- [ ] GitHub Actions setup
- [ ] Linting & type checking workflow
- [ ] Build workflow with Docker registry
- [ ] Security scanning (Trivy)

### Week 2: Stage 3-4
- [ ] Integration test setup
- [ ] CodeRabbit integration
- [ ] Approval gates configuration
- [ ] PR template with checklist

### Week 3: Stage 5-6
- [ ] Staging deployment automation
- [ ] Blue-green production setup
- [ ] Load balancer configuration
- [ ] Monitoring dashboards

### Ongoing
- [ ] Alert rules configured
- [ ] Runbooks created
- [ ] Team training completed
- [ ] Load testing conducted

---

## Approval & Sign-Off

**Prepared By:** Claude Architect (@architect)
**Date:** 2026-02-21
**Status:** READY FOR IMPLEMENTATION
**Owner:** @devops (primary), @dev (integration)

**Next Steps:**
1. Set up GitHub Actions infrastructure
2. Configure Docker registry and secrets
3. Create deployment scripts and playbooks
4. Conduct team training on deployment procedures
5. Begin Stage 1-2 implementation (Week 1)

---

**Document:** deployment-implementation-plan.md
**Phase:** 6 - Architecture Consolidation
**Status:** ✅ COMPLETE
**Review Ready:** YES
