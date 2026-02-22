# Taxonomy Recursive Schema - Prisma Complete Design

**Created by:** Aria (Architect)
**Date:** 2026-02-21
**Status:** Ready for Implementation
**Complexity:** Medium

---

## 📋 Overview

This document defines a **recursively hierarchical taxonomy system** that supports:
- ✅ Unlimited nesting levels (Categoria → Subcategoria → Sub-subcategoria → Material → ...)
- ✅ Multi-nicho support (Madeira, Eletrônicos, Tintas, etc)
- ✅ Flexible product attributes per nicho
- ✅ Dynamic variations by leaf terms
- ✅ Performance-optimized queries

---

## 🔧 Complete Prisma Schema

```prisma
// ============================================
// 1. CATALOG NICHES (Admin-configurable)
// ============================================

model CatalogNiche {
  id                String            @id @default(cuid())
  hubCompanyId      String

  // Identification
  slug              String            @unique  // 'wood-furniture', 'electronics'
  name              String            // "Madeira & Móveis"
  description       String?
  icon              String?           // Emoji or URL

  // Configuration (JSON)
  config            Json              // { "requireLeafSelection": true, "allowMultipleTags": true }

  // Relations
  taxonomyTerms     TaxonomyTerm[]
  productAttributes ProductAttribute[]
  products          Product[]

  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@index([hubCompanyId])
  @@index([slug])
}

// ============================================
// 2. RECURSIVE TAXONOMY TERMS
// ============================================

model TaxonomyTerm {
  id                String            @id @default(cuid())
  hubCompanyId      String
  nichoId           String

  // Recursive hierarchy
  parentTermId      String?           // NULL = root level
  parentTerm        TaxonomyTerm?     @relation("TermHierarchy", fields: [parentTermId], references: [id], onDelete: Cascade)
  childTerms        TaxonomyTerm[]    @relation("TermHierarchy")

  // Information
  name              String            // "Ipê", "Amazônicas", "Madeiras Nativas"
  slug              String            // URL-friendly: madeiras-nativas-amazonicas-ipe
  description       String?
  icon              String?

  // Hierarchy info
  level             Int               // Calculated: 1 (root), 2, 3, 4, ...
  isLeaf            Boolean           @default(false)  // True if this term can be selected (final selection)

  // Display
  position          Int               @default(0)      // Order among siblings
  metadata          Json?             // Type-specific data (color, image, extra info)

  // Relations
  nicho             CatalogNiche      @relation(fields: [nichoId], references: [id], onDelete: Cascade)
  productVariations ProductVariation[]
  productTerms      ProductTaxonomy[]

  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@unique([nichoId, slug, parentTermId])
  @@index([nichoId])
  @@index([parentTermId])
  @@index([isLeaf])
}

// ============================================
// 3. PRODUCTS (Generic, multi-nicho)
// ============================================

model Product {
  id                String            @id @default(cuid())
  hubCompanyId      String
  nichoId           String

  // Basic info
  name              String
  description       String?
  sku               String            @unique

  // Status
  status            String            @default("draft")  // draft, published, archived
  isDraft           Boolean           @default(true)

  // Taxonomy (Many-to-many with leaf terms)
  taxonomyTerms     ProductTaxonomy[]

  // Dynamic attributes (JSONB - specific to nicho + selected terms)
  attributes        Json              // { "cor": "ipê", "resistência": "alta", "acabamento": "natural" }

  // Variations
  variations        ProductVariation[]

  // Relations
  nicho             CatalogNiche      @relation(fields: [nichoId], references: [id], onDelete: Cascade)

  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@index([hubCompanyId])
  @@index([nichoId])
  @@index([status])
  @@index([isDraft])
}

// ============================================
// 4. PRODUCT-TAXONOMY JUNCTION
// ============================================

model ProductTaxonomy {
  id                String            @id @default(cuid())
  productId         String
  taxonomyTermId    String

  // Which level this term belongs to (for reference)
  termLevel         Int               // 1 (Categoria), 2 (Subcategoria), 3 (Material), etc

  product           Product           @relation(fields: [productId], references: [id], onDelete: Cascade)
  taxonomyTerm      TaxonomyTerm      @relation(fields: [taxonomyTermId], references: [id], onDelete: Cascade)

  createdAt         DateTime          @default(now())

  @@unique([productId, taxonomyTermId])
  @@index([productId])
  @@index([taxonomyTermId])
  @@index([termLevel])
}

// ============================================
// 5. PRODUCT VARIATIONS
// ============================================

model ProductVariation {
  id                String            @id @default(cuid())
  productId         String
  taxonomyTermId    String?           // Optional: link to specific material (leaf term)

  // Variation-specific attributes
  attributes        Json              // { "thickness": "25mm", "width": "150mm", "color": "natural" }

  // Pricing
  costPrice         Decimal           @db.Decimal(10, 2)
  salePrice         Decimal           @db.Decimal(10, 2)

  // Inventory
  stockQty          Int               @default(0)

  // Relations
  product           Product           @relation(fields: [productId], references: [id], onDelete: Cascade)
  taxonomyTerm      TaxonomyTerm?     @relation(fields: [taxonomyTermId], references: [id])

  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@index([productId])
  @@index([taxonomyTermId])
}

// ============================================
// 6. PRODUCT ATTRIBUTES (Dynamic per nicho)
// ============================================

model ProductAttribute {
  id                String            @id @default(cuid())
  hubCompanyId      String
  nichoId           String

  // Attribute definition
  name              String            // "Cor", "Resistência", "Acabamento"
  slug              String            // URL-friendly
  description       String?

  // Type & validation
  type              String            // 'select', 'text', 'number', 'multiselect', 'date'
  isRequired        Boolean           @default(false)

  // Options (for select/multiselect)
  options           Json?             // [{ "label": "Vermelho", "value": "red" }, ...]

  // Validation rules
  validation        Json?             // { "min": 0, "max": 100, "pattern": "^[A-Z]" }

  // Display
  position          Int               @default(0)
  metadata          Json?             // Extra rendering info

  // Relations
  nicho             CatalogNiche      @relation(fields: [nichoId], references: [id], onDelete: Cascade)

  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@unique([nichoId, slug])
  @@index([nichoId])
}

// ============================================
// 7. AUDIT/HISTORY (Track changes)
// ============================================

model TaxonomyAudit {
  id                String            @id @default(cuid())
  hubCompanyId      String

  entityType        String            // "TaxonomyTerm", "Product", "ProductAttribute"
  entityId          String

  action            String            // "create", "update", "delete"
  changes           Json              // What changed: { "name": { "old": "...", "new": "..." } }

  userId            String?           // Who made the change

  createdAt         DateTime          @default(now())

  @@index([hubCompanyId])
  @@index([entityType, entityId])
}
```

---

## 📊 Database Visualization

```
CatalogNiche (one)
  └─ TaxonomyTerm (many) ← Recursive (parent_term_id)
      ├─ TaxonomyTerm (children)
      │   └─ TaxonomyTerm (grandchildren)
      │       └─ ... (unlimited depth)
      │
      └─ ProductVariation (many)
      └─ ProductTaxonomy (junction)

Product (one)
  ├─ ProductTaxonomy (many) ← Multiple terms possible
  │   └─ TaxonomyTerm
  └─ ProductVariation (many)
      ├─ TaxonomyTerm (optional, for material-specific variations)
      └─ ProductAttribute values (in JSON)

ProductAttribute (per nicho)
  └─ Defines schema for Product.attributes (JSONB)
```

---

## 🔑 Key Design Decisions

### **1. Why JSONB for Attributes?**
```prisma
attributes Json  // Instead of separate columns or tables
```

**Pros:**
- ✅ Flexible (add attributes without migrations)
- ✅ Scalable across nichos (Madeira has different attrs than Electronics)
- ✅ Queryable (PostgreSQL JSON operators)
- ✅ Versionable (history in JSON)

**Cons:**
- ⚠️ Need validation layer (validate against ProductAttribute schema)

### **2. Why Recursive parent_term_id?**
```prisma
parentTermId String?  // Enables unlimited nesting
```

**Instead of:**
```prisma
// ❌ Fixed levels (bad)
level1Id String?
level2Id String?
level3Id String?
```

### **3. Why is_leaf Boolean?**
```prisma
isLeaf Boolean @default(false)
```

**Reason:**
- Marks which terms can be selected (final selection)
- Madeira → Nativas → Amazônicas → **Ipê** (is_leaf = true)
- Prevents selecting intermediate levels

### **4. Why ProductTaxonomy Junction Table?**
```prisma
model ProductTaxonomy {
  productId String
  taxonomyTermId String
}
```

**Reason:**
- Products can be tagged with multiple terms (category + tags)
- Example: Product "Cadeira Premium de Ipê"
  - Term 1: Categoria "Móveis"
  - Term 2: Especificidade "Premium"
  - Term 3: Material "Ipê"

---

## 🏗️ Example Data Structure

### **Nicho: wood-furniture**

```
CatalogNiche {
  id: "nicho_wood",
  slug: "wood-furniture",
  name: "Madeira & Móveis",
  config: {
    "requireLeafSelection": true,
    "allowMultipleTags": true
  }
}

TaxonomyTerms:
├─ id: "term_001", parentTermId: null, name: "Madeiras", level: 1, isLeaf: false
│  ├─ id: "term_002", parentTermId: "term_001", name: "Nativas", level: 2, isLeaf: false
│  │  ├─ id: "term_003", parentTermId: "term_002", name: "Amazônicas", level: 3, isLeaf: false
│  │  │  ├─ id: "term_004", parentTermId: "term_003", name: "Ipê", level: 4, isLeaf: true
│  │  │  ├─ id: "term_005", parentTermId: "term_003", name: "Jatobá", level: 4, isLeaf: true
│  │  │  └─ id: "term_006", parentTermId: "term_003", name: "Cumaru", level: 4, isLeaf: true
│  │  └─ id: "term_007", parentTermId: "term_002", name: "Atlânticas", level: 3, isLeaf: false
│  │     └─ id: "term_008", parentTermId: "term_007", name: "Cedrela", level: 4, isLeaf: true
│  └─ id: "term_009", parentTermId: "term_001", name: "Reflorestadas", level: 2, isLeaf: false
│     ├─ id: "term_010", parentTermId: "term_009", name: "Pinus", level: 3, isLeaf: true
│     └─ id: "term_011", parentTermId: "term_009", name: "Eucalipto", level: 3, isLeaf: true
│
└─ id: "term_012", parentTermId: null, name: "Móveis", level: 1, isLeaf: false
   ├─ id: "term_013", parentTermId: "term_012", name: "Cadeiras", level: 2, isLeaf: false
   │  ├─ id: "term_014", parentTermId: "term_013", name: "Premium", level: 3, isLeaf: true
   │  └─ id: "term_015", parentTermId: "term_013", name: "Econômica", level: 3, isLeaf: true
   └─ id: "term_016", parentTermId: "term_012", name: "Mesas", level: 2, isLeaf: false
      ├─ id: "term_017", parentTermId: "term_016", name: "Jantar", level: 3, isLeaf: true
      └─ id: "term_018", parentTermId: "term_016", name: "Escritório", level: 3, isLeaf: true

Product:
{
  id: "prod_cadeira_001",
  nichoId: "nicho_wood",
  name: "Cadeira de Ipê Premium",
  status: "published",
  attributes: {
    "material": "Ipê",
    "acabamento": "natural",
    "espessura": "25mm",
    "cor": "Mel",
    "resistência": "Alta"
  },
  taxonomyTerms: [
    { taxonomyTermId: "term_013", termLevel: 2 },  // Cadeiras
    { taxonomyTermId: "term_014", termLevel: 3 },  // Premium
    { taxonomyTermId: "term_004", termLevel: 4 }   // Ipê (material)
  ],
  variations: [
    { attributes: { "assento": "40x40cm" }, costPrice: 150, salePrice: 300 },
    { attributes: { "assento": "45x45cm" }, costPrice: 160, salePrice: 320 }
  ]
}
```

---

## 🗂️ Migration File

Create: `prisma/migrations/YYYYMMDD000001_add_recursive_taxonomy.sql`

```sql
-- Create CatalogNiche table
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

-- Create TaxonomyTerm table (recursive)
CREATE TABLE "TaxonomyTerm" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "hubCompanyId" TEXT NOT NULL,
  "nichoId" TEXT NOT NULL,
  "parentTermId" TEXT,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "icon" TEXT,
  "level" INTEGER NOT NULL DEFAULT 1,
  "isLeaf" BOOLEAN NOT NULL DEFAULT false,
  "position" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TaxonomyTerm_nichoId_fkey" FOREIGN KEY ("nichoId") REFERENCES "CatalogNiche"("id") ON DELETE CASCADE,
  CONSTRAINT "TaxonomyTerm_parentTermId_fkey" FOREIGN KEY ("parentTermId") REFERENCES "TaxonomyTerm"("id") ON DELETE CASCADE
);

-- Create indexes
CREATE UNIQUE INDEX "TaxonomyTerm_nichoId_slug_parentTermId_key" ON "TaxonomyTerm"("nichoId", "slug", "parentTermId");
CREATE INDEX "TaxonomyTerm_nichoId_idx" ON "TaxonomyTerm"("nichoId");
CREATE INDEX "TaxonomyTerm_parentTermId_idx" ON "TaxonomyTerm"("parentTermId");
CREATE INDEX "TaxonomyTerm_isLeaf_idx" ON "TaxonomyTerm"("isLeaf");

-- Create Product table (updated)
CREATE TABLE "Product" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "hubCompanyId" TEXT NOT NULL,
  "nichoId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "sku" TEXT NOT NULL UNIQUE,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "isDraft" BOOLEAN NOT NULL DEFAULT true,
  "attributes" JSONB DEFAULT '{}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Product_nichoId_fkey" FOREIGN KEY ("nichoId") REFERENCES "CatalogNiche"("id") ON DELETE CASCADE
);

-- Create ProductTaxonomy junction
CREATE TABLE "ProductTaxonomy" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "taxonomyTermId" TEXT NOT NULL,
  "termLevel" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductTaxonomy_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE,
  CONSTRAINT "ProductTaxonomy_taxonomyTermId_fkey" FOREIGN KEY ("taxonomyTermId") REFERENCES "TaxonomyTerm"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "ProductTaxonomy_productId_taxonomyTermId_key" ON "ProductTaxonomy"("productId", "taxonomyTermId");
CREATE INDEX "ProductTaxonomy_productId_idx" ON "ProductTaxonomy"("productId");
CREATE INDEX "ProductTaxonomy_taxonomyTermId_idx" ON "ProductTaxonomy"("taxonomyTermId");

-- Create ProductVariation
CREATE TABLE "ProductVariation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "taxonomyTermId" TEXT,
  "attributes" JSONB DEFAULT '{}',
  "costPrice" DECIMAL(10,2) NOT NULL,
  "salePrice" DECIMAL(10,2) NOT NULL,
  "stockQty" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductVariation_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE,
  CONSTRAINT "ProductVariation_taxonomyTermId_fkey" FOREIGN KEY ("taxonomyTermId") REFERENCES "TaxonomyTerm"("id")
);

-- Create ProductAttribute
CREATE TABLE "ProductAttribute" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "hubCompanyId" TEXT NOT NULL,
  "nichoId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "type" TEXT NOT NULL,
  "isRequired" BOOLEAN NOT NULL DEFAULT false,
  "options" JSONB,
  "validation" JSONB,
  "position" INTEGER NOT NULL DEFAULT 0,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductAttribute_nichoId_fkey" FOREIGN KEY ("nichoId") REFERENCES "CatalogNiche"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "ProductAttribute_nichoId_slug_key" ON "ProductAttribute"("nichoId", "slug");
CREATE INDEX "ProductAttribute_nichoId_idx" ON "ProductAttribute"("nichoId");
```

---

## ✅ Implementation Checklist

- [ ] Copy Prisma schema above into `prisma/schema.prisma`
- [ ] Create migration file with SQL above
- [ ] Run `npx prisma migrate dev`
- [ ] Generate Prisma client: `npx prisma generate`
- [ ] Seed initial data (Madeira nicho + terms)
- [ ] Create API endpoints (next document)
- [ ] Create React components (next document)

---

**Ready for Prisma implementation!** 🚀

— Aria, arquitetando o futuro 🏗️
