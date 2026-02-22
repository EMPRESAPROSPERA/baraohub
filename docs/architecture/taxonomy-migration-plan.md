# Taxonomy Migration Plan - From Fixed Levels to Recursive

**Created by:** Aria (Architect)
**Date:** 2026-02-21
**Status:** Ready for Implementation
**Estimated Duration:** 2-3 weeks (phased approach)
**Risk Level:** Medium (data-sensitive operation)

---

## 📋 Overview

Migration strategy for transforming the current **fixed-level taxonomy** to a **recursive, unlimited-depth taxonomy**.

**Current State (Fixed):**
```
Product
├─ category_id UUID
├─ subcategory_id UUID
├─ material_id UUID
└─ attributes JSONB
```

**Target State (Recursive):**
```
Product
├─ taxonomyTerms[] (many-to-many via ProductTaxonomy)
└─ attributes JSONB (same)
```

---

## 🎯 Migration Phases

### **Phase 1: Setup & Planning (Week 1)**

#### 1.1 Backup Production Database
```bash
# Create full backup before any changes
pg_dump barão_hub_prod > barão_hub_prod_backup_$(date +%Y%m%d).sql

# Verify backup
pg_restore --list barão_hub_prod_backup_$(date +%Y%m%d).sql | head -20
```

#### 1.2 Create Staging Environment
```bash
# Clone production to staging
createdb barão_hub_staging -T barão_hub_prod
```

#### 1.3 Create New Tables (Non-destructive)
```sql
-- Run ONLY in staging first
CREATE TABLE "CatalogNiche" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "hubCompanyId" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "icon" TEXT,
  "config" JSONB NOT NULL DEFAULT '{}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

-- ... (other tables from schema)
```

#### 1.4 Document Current State
```bash
# Analyze current data
SELECT COUNT(*) FROM "Product";
SELECT COUNT(DISTINCT category_id) FROM "Product";
SELECT COUNT(DISTINCT material_id) FROM "Product";

# Export CSV for migration mapping
COPY (
  SELECT DISTINCT category_id, category_name, subcategory_id, subcategory_name, material_id, material_name
  FROM products_with_taxonomy
) TO '/tmp/taxonomy_mapping.csv' WITH CSV HEADER;
```

---

### **Phase 2: Data Migration (Week 2)**

#### 2.1 Create Nicho Entry
```sql
-- Insert Madeira & Móveis nicho
INSERT INTO "CatalogNiche" (id, "hubCompanyId", slug, name, description, config)
VALUES (
  'nicho_wood_001',
  '{{HUB_COMPANY_ID}}',
  'wood-furniture',
  'Madeira & Móveis',
  'Catálogo de madeiras e móveis',
  jsonb_build_object(
    'requireLeafSelection', true,
    'allowMultipleTags', true
  )
);
```

#### 2.2 Migrate Taxonomy Terms

**Strategy:** Build hierarchy from CSV mapping

```python
# Python migration script: migrate_taxonomy.py
import psycopg2
import csv
from uuid import uuid4

conn = psycopg2.connect("dbname=barão_hub_staging user=postgres")
cur = conn.cursor()

nicho_id = 'nicho_wood_001'
term_map = {}  # Map old IDs to new recursive terms

# Read mapping CSV
with open('/tmp/taxonomy_mapping.csv') as f:
    reader = csv.DictReader(f)

    for row in reader:
        cat_id = row['category_id']
        cat_name = row['category_name']
        subcat_id = row['subcategory_id']
        subcat_name = row['subcategory_name']
        mat_id = row['material_id']
        mat_name = row['material_name']

        # Create or get category (level 1)
        if cat_id not in term_map:
            term_id = str(uuid4())
            cur.execute("""
                INSERT INTO "TaxonomyTerm"
                (id, "nichoId", "parentTermId", name, slug, level, "isLeaf", position)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                term_id, nicho_id, None,
                cat_name, cat_name.lower().replace(' ', '-'),
                1, False, 0
            ))
            term_map[cat_id] = term_id

        # Create subcategory (level 2)
        subcat_key = f"{cat_id}_{subcat_id}"
        if subcat_key not in term_map:
            term_id = str(uuid4())
            cur.execute("""
                INSERT INTO "TaxonomyTerm"
                (id, "nichoId", "parentTermId", name, slug, level, "isLeaf", position)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                term_id, nicho_id, term_map[cat_id],
                subcat_name, subcat_name.lower().replace(' ', '-'),
                2, False, 0
            ))
            term_map[subcat_key] = term_id

        # Create material (level 3 - LEAF)
        if mat_id not in term_map:
            term_id = str(uuid4())
            cur.execute("""
                INSERT INTO "TaxonomyTerm"
                (id, "nichoId", "parentTermId", name, slug, level, "isLeaf", position)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                term_id, nicho_id, term_map[subcat_key],
                mat_name, mat_name.lower().replace(' ', '-'),
                3, True, 0
            ))
            term_map[mat_id] = term_id

conn.commit()
cur.close()
print(f"✅ Created {len(term_map)} taxonomy terms")
```

#### 2.3 Migrate Products & Create Junction Records

```python
# Continuation of migrate_taxonomy.py
cur = conn.cursor()

# Step 1: Add nicho_id to existing products (temporary, will drop old cols later)
cur.execute("""
    UPDATE "Product"
    SET "nichoId" = %s
    WHERE "nichoId" IS NULL
""", (nicho_id,))

# Step 2: Create ProductTaxonomy records
cur.execute("""
    SELECT id, category_id, subcategory_id, material_id
    FROM "Product"
    WHERE "nichoId" = %s
""", (nicho_id,))

products = cur.fetchall()
for product_id, cat_id, subcat_id, mat_id in products:
    # Link category
    if cat_id in term_map:
        cur.execute("""
            INSERT INTO "ProductTaxonomy" (id, "productId", "taxonomyTermId", "termLevel")
            VALUES (%s, %s, %s, %s)
        """, (str(uuid4()), product_id, term_map[cat_id], 1))

    # Link subcategory
    subcat_key = f"{cat_id}_{subcat_id}"
    if subcat_key in term_map:
        cur.execute("""
            INSERT INTO "ProductTaxonomy" (id, "productId", "taxonomyTermId", "termLevel")
            VALUES (%s, %s, %s, %s)
        """, (str(uuid4()), product_id, term_map[subcat_key], 2))

    # Link material (leaf)
    if mat_id in term_map:
        cur.execute("""
            INSERT INTO "ProductTaxonomy" (id, "productId", "taxonomyTermId", "termLevel")
            VALUES (%s, %s, %s, %s)
        """, (str(uuid4()), product_id, term_map[mat_id], 3))

conn.commit()
print(f"✅ Migrated {len(products)} products")
```

#### 2.4 Verify Migration

```sql
-- Check taxonomy terms created
SELECT COUNT(*) as term_count FROM "TaxonomyTerm" WHERE "nichoId" = 'nicho_wood_001';
-- Expected: ~20-50 terms

-- Check product taxonomy links
SELECT COUNT(*) as link_count FROM "ProductTaxonomy";
-- Expected: products * 3 (cat + subcat + material)

-- Verify data integrity
SELECT p.id, p.name, COUNT(pt.id) as term_count
FROM "Product" p
LEFT JOIN "ProductTaxonomy" pt ON p.id = pt."productId"
GROUP BY p.id
HAVING COUNT(pt.id) < 2
-- Should return empty (all products should have ≥2 terms)
```

---

### **Phase 3: Dual-Write Mode (Week 2-3)**

#### 3.1 Deploy New API Endpoints (Read-Only)

```bash
# Deploy NestJS controllers for new API
git checkout -b feature/taxonomy-migration
# Add new endpoints (GET only, no mutations)
# Tests should pass
git push origin feature/taxonomy-migration
# Create PR for review
```

#### 3.2 Run Dual-Write Code

**Backend changes to write to BOTH systems:**

```tsx
// src/products/products.service.ts

async createProduct(dto: CreateProductDto) {
  // Write to old system (backward compatibility)
  const product = await this.prisma.product.create({
    data: {
      ...dto,
      categoryId: dto.categoryId,
      subcategoryId: dto.subcategoryId,
      materialId: dto.materialId
    }
  });

  // Write to new system (ProductTaxonomy)
  const taxonomyTermIds = [
    dto.categoryId,
    dto.subcategoryId,
    dto.materialId  // Assumes old IDs == new taxonomy term IDs
  ].filter(Boolean);

  for (const termId of taxonomyTermIds) {
    await this.prisma.productTaxonomy.create({
      data: {
        productId: product.id,
        taxonomyTermId: termId
      }
    });
  }

  return product;
}

// Reads from NEW system (preferred)
async getProduct(id: string) {
  const product = await this.prisma.product.findUnique({
    include: {
      taxonomyTerms: {
        include: { taxonomyTerm: true }
      }
    },
    where: { id }
  });
  return product;
}
```

#### 3.3 Test in Staging
```bash
# Create/update products in staging
# Verify both systems have data
# Test API endpoints return correct data
# Run performance tests (recursive queries)
```

---

### **Phase 4: Cutover (Week 3)**

#### 4.1 Final Validation
```sql
-- Ensure all data is migrated
SELECT
  (SELECT COUNT(*) FROM "Product") as product_count,
  (SELECT COUNT(*) FROM "ProductTaxonomy") as taxonomy_link_count,
  (SELECT COUNT(*) FROM "TaxonomyTerm") as term_count;
```

#### 4.2 Deprecate Old Columns
```sql
-- Add deprecation warning
COMMENT ON COLUMN "Product"."categoryId" IS 'DEPRECATED: Use ProductTaxonomy instead';
COMMENT ON COLUMN "Product"."subcategoryId" IS 'DEPRECATED: Use ProductTaxonomy instead';
COMMENT ON COLUMN "Product"."materialId" IS 'DEPRECATED: Use ProductTaxonomy instead';
```

#### 4.3 Deploy to Production
```bash
# Merge feature branch
# Run Prisma migration on production
npx prisma migrate deploy

# Deploy dual-write code
# Monitor for errors for 24 hours
```

#### 4.4 Remove Dual-Write Code
```bash
# After 24h of stable dual-write operation
# Remove code that writes to old columns
# Keep code that reads from new system only
# Deploy final version
```

#### 4.5 Deprecate Old Tables (Phase Out)
```sql
-- Keep old columns for 2 weeks, then drop
-- Keep old tables for 1 month (archive), then drop

-- Week 4: Drop columns from Product
ALTER TABLE "Product" DROP COLUMN "categoryId";
ALTER TABLE "Product" DROP COLUMN "subcategoryId";
ALTER TABLE "Product" DROP COLUMN "materialId";

-- Week 5: Drop old taxonomy tables (if they exist)
-- DROP TABLE old_categories;
-- DROP TABLE old_subcategories;
-- DROP TABLE old_materials;
```

---

## ⚠️ Rollback Plan

If issues arise during migration:

### **Option 1: Rollback to Staging**
```sql
-- Use backup from Phase 1
pg_restore barão_hub_prod_backup_20260221.sql --clean --if-exists -d barão_hub_prod
```

### **Option 2: Gradual Rollback**
```tsx
// Keep dual-write code, revert reads to old system
async getProduct(id: string) {
  // Read from OLD system instead
  return this.prisma.product.findUnique({
    include: {
      category: true,
      subcategory: true,
      material: true
    },
    where: { id }
  });
}
```

### **Option 3: Feature Flag**
```tsx
// Use feature flag to toggle between systems
const USE_NEW_TAXONOMY = process.env.USE_NEW_TAXONOMY === 'true';

async getProduct(id: string) {
  if (USE_NEW_TAXONOMY) {
    return this.getProductNewTaxonomy(id);
  } else {
    return this.getProductOldTaxonomy(id);
  }
}
```

---

## 📊 Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Data loss | High | ✅ Full backup before migration |
| Query performance | High | ✅ Index optimization in Phase 1 |
| API downtime | Medium | ✅ Dual-write mode, gradual rollout |
| Product data corruption | High | ✅ Validation queries after each step |
| Old code still using old columns | Medium | ✅ Deprecation warnings, tests |

---

## ✅ Pre-Migration Checklist

- [ ] Full database backup created and verified
- [ ] Staging environment cloned from production
- [ ] All new tables created in staging
- [ ] Migration scripts tested end-to-end
- [ ] Validation queries prepared
- [ ] Rollback procedure documented and tested
- [ ] Feature flags prepared
- [ ] Monitoring/alerting setup
- [ ] Team trained on new API endpoints
- [ ] Documentation updated
- [ ] Load test on staging with realistic data volume

---

## 📅 Timeline

| Phase | Duration | Activities |
|-------|----------|-----------|
| Phase 1: Setup | 3-4 days | Backup, staging, planning |
| Phase 2: Migration | 3-4 days | Data migration, verification |
| Phase 3: Dual-Write | 3-5 days | Testing, monitoring |
| Phase 4: Cutover | 1-2 days | Production deployment |
| **Total** | **2-3 weeks** | |

---

## 📝 Runbook for Production Cutover

### Day 1: Preparation
```bash
# 08:00 - Start
# - Team meeting
# - Announce maintenance window (if needed)
# - Monitor staging one last time

# 14:00 - Begin migration
# - Backup production
# - Run migration scripts in staging
# - Validate all checks pass
```

### Day 2: Deployment
```bash
# 09:00 - Start
# - Deploy dual-write code
# - Verify logs show both systems being written
# - Monitor for 2 hours

# 11:00 - Switch reads to new system
# - Deploy code that reads from ProductTaxonomy
# - Run smoke tests
# - Monitor error rates

# 17:00 - End of day review
# - Check for any issues
# - Run integrity checks
```

### Day 3-10: Stabilization
```bash
# Monitor for issues
# Keep old code deployed (rollback ready)
# No changes to taxonomy system
```

### Day 11: Cleanup
```bash
# Remove dual-write code
# Drop deprecation warnings from code
# Deploy final version
```

### Week 4: Archive
```bash
# Keep old tables for reference (no queries)
# Archive backup
```

---

## 📞 Communication Plan

**Before Migration:**
- Announce to team 1 week in advance
- Document new API endpoints
- Schedule training session

**During Migration:**
- Real-time Slack updates
- Monitor dashboard visible to team
- Point person available 24/7

**After Migration:**
- Post-mortem (what went well, improvements)
- Update documentation
- Celebrate! 🎉

---

**Ready for migration!** 🚀

— Aria, arquitetando o futuro 🏗️
