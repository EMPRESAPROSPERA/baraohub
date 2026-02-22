# Taxonomy API Design - REST Endpoints

**Created by:** Aria (Architect)
**Date:** 2026-02-21
**Status:** Ready for Implementation
**Base URL:** `/api/v1`

---

## 📋 Overview

Complete REST API for managing recursive taxonomies and products:
- ✅ CRUD operations for niches, taxonomy terms, products
- ✅ Hierarchical queries (parent → children, full path)
- ✅ Product attribute management
- ✅ Bulk operations
- ✅ Search and filtering

---

## 🔑 Authentication & Authorization

All endpoints require:
```bash
Authorization: Bearer {JWT_TOKEN}
X-Company-ID: {hubCompanyId}  # Multi-tenancy
```

---

## 📡 API Endpoints

### **SECTION 1: CATALOG NICHES**

#### `GET /niches`
List all niches for company

```bash
curl GET /api/v1/niches \
  -H "Authorization: Bearer {token}" \
  -H "X-Company-ID: {companyId}"

# Response 200 OK
[
  {
    "id": "nicho_wood",
    "slug": "wood-furniture",
    "name": "Madeira & Móveis",
    "description": "Catálogo de madeiras e móveis",
    "icon": "🪵",
    "config": {
      "requireLeafSelection": true,
      "allowMultipleTags": true
    },
    "createdAt": "2026-02-21T10:00:00Z"
  }
]
```

#### `POST /niches`
Create new nicho (Admin only)

```bash
curl POST /api/v1/niches \
  -H "Content-Type: application/json" \
  -d '{
    "slug": "electronics",
    "name": "Eletrônicos",
    "description": "Catálogo de eletrônicos",
    "icon": "⚡",
    "config": {
      "requireLeafSelection": false,
      "allowMultipleTags": true
    }
  }'

# Response 201 Created
{
  "id": "nicho_elec",
  "slug": "electronics",
  "name": "Eletrônicos",
  ...
}
```

#### `GET /niches/{nichoId}`
Get nicho details

```bash
curl GET /api/v1/niches/nicho_wood
```

#### `PATCH /niches/{nichoId}`
Update nicho

```bash
curl PATCH /api/v1/niches/nicho_wood \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Madeira, Móveis & Acabamentos",
    "config": { "requireLeafSelection": true }
  }'
```

---

### **SECTION 2: TAXONOMY TERMS (Recursive)**

#### `GET /niches/{nichoId}/terms`
List all terms in nicho (optionally filtered by parent)

```bash
# Get all root terms
curl GET /api/v1/niches/nicho_wood/terms?parentId=null

# Get all children of a term
curl GET /api/v1/niches/nicho_wood/terms?parentId=term_001

# Response 200 OK
{
  "data": [
    {
      "id": "term_001",
      "parentTermId": null,
      "name": "Madeiras",
      "slug": "madeiras",
      "level": 1,
      "isLeaf": false,
      "position": 0,
      "childrenCount": 3,
      "description": null,
      "icon": null,
      "metadata": {}
    },
    {
      "id": "term_012",
      "parentTermId": null,
      "name": "Móveis",
      "slug": "moveis",
      "level": 1,
      "isLeaf": false,
      "position": 1,
      "childrenCount": 2,
      "description": null
    }
  ],
  "pagination": {
    "total": 2,
    "page": 1,
    "pageSize": 20
  }
}
```

#### `POST /niches/{nichoId}/terms`
Create new taxonomy term

```bash
curl POST /api/v1/niches/nicho_wood/terms \
  -H "Content-Type: application/json" \
  -d '{
    "parentTermId": "term_001",
    "name": "Ipê",
    "slug": "ipe",
    "isLeaf": true,
    "position": 0,
    "description": "Madeira de lei nativa da Amazônia",
    "icon": "🌳",
    "metadata": {
      "color": "#8B4513",
      "hardness": 12,
      "origin": "Amazon"
    }
  }'

# Response 201 Created
{
  "id": "term_004",
  "parentTermId": "term_001",
  "name": "Ipê",
  "slug": "ipe",
  "level": 2,
  "isLeaf": true,
  "position": 0,
  ...
}
```

#### `GET /niches/{nichoId}/terms/{termId}`
Get term details with full path

```bash
curl GET /api/v1/niches/nicho_wood/terms/term_004

# Response 200 OK
{
  "id": "term_004",
  "name": "Ipê",
  "slug": "ipe",
  "level": 2,
  "isLeaf": true,
  "parentTermId": "term_001",

  // Full hierarchical path
  "breadcrumb": [
    { "id": "term_001", "name": "Madeiras", "slug": "madeiras" },
    { "id": "term_004", "name": "Ipê", "slug": "ipe" }
  ],

  // Children (if not leaf)
  "children": [],

  // Parent info
  "parent": {
    "id": "term_001",
    "name": "Madeiras"
  },

  // Statistics
  "productsCount": 12,
  "variationsCount": 48
}
```

#### `GET /niches/{nichoId}/terms/{termId}/breadcrumb`
Get full path from term to root

```bash
curl GET /api/v1/niches/nicho_wood/terms/term_004/breadcrumb

# Response 200 OK
{
  "path": [
    { "id": "term_001", "name": "Madeiras", "slug": "madeiras", "level": 1 },
    { "id": "term_002", "name": "Nativas", "slug": "nativas", "level": 2 },
    { "id": "term_003", "name": "Amazônicas", "slug": "amazonicas", "level": 3 },
    { "id": "term_004", "name": "Ipê", "slug": "ipe", "level": 4 }
  ]
}
```

#### `GET /niches/{nichoId}/terms/{termId}/descendants`
Get all descendant terms (recursive)

```bash
curl GET /api/v1/niches/nicho_wood/terms/term_001/descendants?leavesOnly=true

# Response 200 OK
{
  "data": [
    { "id": "term_004", "name": "Ipê", "slug": "ipe", "isLeaf": true, "level": 4 },
    { "id": "term_005", "name": "Jatobá", "slug": "jatoba", "isLeaf": true, "level": 4 },
    { "id": "term_008", "name": "Cedrela", "slug": "cedrela", "isLeaf": true, "level": 4 },
    { "id": "term_010", "name": "Pinus", "slug": "pinus", "isLeaf": true, "level": 3 }
  ],
  "count": 4
}
```

#### `PATCH /niches/{nichoId}/terms/{termId}`
Update term

```bash
curl PATCH /api/v1/niches/nicho_wood/terms/term_004 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ipê Roxo",
    "description": "Variante roxa do Ipê",
    "position": 1
  }'
```

#### `DELETE /niches/{nichoId}/terms/{termId}`
Delete term (cascade: removes children, affects products)

```bash
curl DELETE /api/v1/niches/nicho_wood/terms/term_004

# Response 200 OK
{
  "deleted": true,
  "id": "term_004",
  "affectedProducts": 12
}
```

#### `POST /niches/{nichoId}/terms/{termId}/move`
Move term to different parent (reorder hierarchy)

```bash
curl POST /api/v1/niches/nicho_wood/terms/term_004/move \
  -H "Content-Type: application/json" \
  -d '{
    "newParentTermId": "term_007"  // Move to different parent
  }'
```

---

### **SECTION 3: PRODUCTS**

#### `GET /products`
List products (filterable by nicho, status, taxonomy)

```bash
# List published products in wood nicho
curl GET '/api/v1/products?nichoId=nicho_wood&status=published&limit=20'

# Filter by taxonomy terms
curl GET '/api/v1/products?nichoId=nicho_wood&taxonomyTermIds=term_004,term_005'

# Search by name
curl GET '/api/v1/products?search=cadeira'

# Response 200 OK
{
  "data": [
    {
      "id": "prod_001",
      "name": "Cadeira de Ipê",
      "nichoId": "nicho_wood",
      "sku": "CADEIRAIPE001",
      "status": "published",
      "isDraft": false,

      // Taxonomy terms
      "taxonomyTerms": [
        {
          "id": "term_013",
          "name": "Cadeiras",
          "slug": "cadeiras",
          "level": 2,
          "termLevel": 2
        },
        {
          "id": "term_004",
          "name": "Ipê",
          "slug": "ipe",
          "level": 4,
          "termLevel": 4
        }
      ],

      // Attributes (JSONB)
      "attributes": {
        "cor": "mel",
        "acabamento": "natural",
        "resistência": "alta"
      },

      "variationsCount": 3,
      "createdAt": "2026-02-21T10:00:00Z"
    }
  ],
  "pagination": {
    "total": 45,
    "page": 1,
    "pageSize": 20
  }
}
```

#### `POST /products`
Create product (with taxonomy terms and attributes)

```bash
curl POST /api/v1/products \
  -H "Content-Type: application/json" \
  -d '{
    "nichoId": "nicho_wood",
    "name": "Cadeira de Ipê Premium",
    "sku": "CADEIRAIPE_PREM_001",
    "status": "draft",

    // Multiple taxonomy terms
    "taxonomyTermIds": [
      "term_013",  // Cadeiras (category)
      "term_014",  // Premium (quality)
      "term_004"   // Ipê (material)
    ],

    // Dynamic attributes based on ProductAttribute
    "attributes": {
      "cor": "mel",
      "acabamento": "natural",
      "resistência": "alta",
      "espessura": "25mm"
    },

    "description": "Cadeira de Ipê Premium com acabamento natural"
  }'

# Response 201 Created
{
  "id": "prod_new_001",
  "name": "Cadeira de Ipê Premium",
  ...
}
```

#### `GET /products/{productId}`
Get product full details

```bash
curl GET /api/v1/products/prod_001

# Response 200 OK
{
  "id": "prod_001",
  "name": "Cadeira de Ipê",
  "nichoId": "nicho_wood",
  "sku": "CADEIRAIPE001",
  "status": "published",

  "taxonomyTerms": [
    {
      "id": "term_013",
      "name": "Cadeiras",
      "breadcrumb": ["Móveis", "Cadeiras"]
    },
    {
      "id": "term_004",
      "name": "Ipê",
      "breadcrumb": ["Madeiras", "Nativas", "Amazônicas", "Ipê"]
    }
  ],

  "attributes": { ... },

  "variations": [
    {
      "id": "var_001",
      "attributes": { "assento": "40x40cm" },
      "costPrice": 150.00,
      "salePrice": 300.00,
      "stockQty": 5
    },
    {
      "id": "var_002",
      "attributes": { "assento": "45x45cm" },
      "costPrice": 160.00,
      "salePrice": 320.00,
      "stockQty": 3
    }
  ],

  "createdAt": "2026-02-21T10:00:00Z",
  "updatedAt": "2026-02-21T12:00:00Z"
}
```

#### `PATCH /products/{productId}`
Update product

```bash
curl PATCH /api/v1/products/prod_001 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Cadeira de Ipê Premium - Edição Limitada",
    "taxonomyTermIds": ["term_013", "term_004"],
    "attributes": {
      "cor": "escuro",
      "acabamento": "acetinado",
      "resistência": "máxima"
    },
    "status": "published"
  }'
```

#### `POST /products/{productId}/variations`
Create product variation

```bash
curl POST /api/v1/products/prod_001/variations \
  -H "Content-Type: application/json" \
  -d '{
    "taxonomyTermId": "term_004",  // Optional: link to material
    "attributes": {
      "assento": "50x50cm",
      "altura": "85cm"
    },
    "costPrice": 170.00,
    "salePrice": 340.00,
    "stockQty": 10
  }'

# Response 201 Created
{
  "id": "var_003",
  ...
}
```

#### `DELETE /products/{productId}`
Delete product (soft or hard delete based on config)

```bash
curl DELETE /api/v1/products/prod_001

# Response 200 OK
{
  "deleted": true,
  "id": "prod_001",
  "variationsDeleted": 3
}
```

---

### **SECTION 4: PRODUCT ATTRIBUTES**

#### `GET /niches/{nichoId}/attributes`
List all attributes for nicho

```bash
curl GET /api/v1/niches/nicho_wood/attributes

# Response 200 OK
[
  {
    "id": "attr_001",
    "name": "Cor",
    "slug": "cor",
    "type": "select",
    "isRequired": true,
    "options": [
      { "label": "Mel", "value": "mel" },
      { "label": "Escuro", "value": "escuro" },
      { "label": "Natural", "value": "natural" }
    ],
    "position": 0
  },
  {
    "id": "attr_002",
    "name": "Acabamento",
    "slug": "acabamento",
    "type": "select",
    "isRequired": true,
    "options": [
      { "label": "Natural", "value": "natural" },
      { "label": "Acetinado", "value": "acetinado" },
      { "label": "Brilho", "value": "brilho" }
    ],
    "position": 1
  }
]
```

#### `POST /niches/{nichoId}/attributes`
Create attribute (Admin only)

```bash
curl POST /api/v1/niches/nicho_wood/attributes \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Cor",
    "slug": "cor",
    "type": "select",
    "isRequired": true,
    "options": [
      { "label": "Mel", "value": "mel" },
      { "label": "Escuro", "value": "escuro" }
    ],
    "position": 0
  }'
```

#### `PATCH /niches/{nichoId}/attributes/{attributeId}`
Update attribute

```bash
curl PATCH /api/v1/niches/nicho_wood/attributes/attr_001 \
  -H "Content-Type: application/json" \
  -d '{
    "options": [
      { "label": "Mel", "value": "mel" },
      { "label": "Escuro", "value": "escuro" },
      { "label": "Claro", "value": "claro" },
      { "label": "Médio", "value": "medio" }
    ]
  }'
```

---

### **SECTION 5: BULK OPERATIONS**

#### `POST /products/bulk-create`
Create multiple products at once

```bash
curl POST /api/v1/products/bulk-create \
  -H "Content-Type: application/json" \
  -d '{
    "products": [
      {
        "nichoId": "nicho_wood",
        "name": "Cadeira Ipê",
        "sku": "CADEIRAIPE001",
        "taxonomyTermIds": ["term_004"]
      },
      {
        "nichoId": "nicho_wood",
        "name": "Cadeira Jatobá",
        "sku": "CADEIRAJATOBA001",
        "taxonomyTermIds": ["term_005"]
      }
    ]
  }'

# Response 201 Created
{
  "created": 2,
  "failed": 0,
  "results": [
    { "status": "success", "id": "prod_new_001" },
    { "status": "success", "id": "prod_new_002" }
  ]
}
```

#### `POST /niches/{nichoId}/terms/bulk-create`
Bulk create taxonomy terms

```bash
curl POST /api/v1/niches/nicho_wood/terms/bulk-create \
  -H "Content-Type: application/json" \
  -d '{
    "parentTermId": "term_001",
    "terms": [
      { "name": "Ipê", "slug": "ipe", "isLeaf": true },
      { "name": "Jatobá", "slug": "jatoba", "isLeaf": true },
      { "name": "Cumaru", "slug": "cumaru", "isLeaf": true }
    ]
  }'
```

---

### **SECTION 6: SEARCH & FILTER**

#### `GET /search`
Global search across products and terms

```bash
curl GET '/api/v1/search?q=ipe&nichoId=nicho_wood'

# Response 200 OK
{
  "products": [
    { "id": "prod_001", "name": "Cadeira de Ipê", "type": "product" }
  ],
  "terms": [
    { "id": "term_004", "name": "Ipê", "type": "taxonomy_term" }
  ]
}
```

#### `GET /products/filter`
Advanced filtering

```bash
curl GET '/api/v1/products/filter?nichoId=nicho_wood&taxonomyTermIds=term_004&status=published'
```

---

## 🔒 Authorization Levels

| Endpoint | Role | Access |
|----------|------|--------|
| GET /niches | Any | Read |
| POST /niches | Admin | Create nicho |
| POST /terms | Manager | Create term |
| POST /products | User | Create product |
| PATCH /products | Owner/Manager | Edit product |
| DELETE /products | Manager/Admin | Delete product |
| POST /attributes | Admin | Manage attributes |

---

## ⚠️ Error Responses

### 400 Bad Request
```json
{
  "error": "VALIDATION_ERROR",
  "message": "Invalid product attributes",
  "details": {
    "attributes.cor": "must be one of: mel, escuro, natural"
  }
}
```

### 404 Not Found
```json
{
  "error": "TERM_NOT_FOUND",
  "message": "Taxonomy term with id 'term_999' not found"
}
```

### 409 Conflict
```json
{
  "error": "DUPLICATE_SLUG",
  "message": "Term with slug 'ipe' already exists in this nicho"
}
```

---

## 📊 Response Formats

All responses follow standard format:

```json
{
  "data": { ... } or [ ... ],
  "meta": {
    "timestamp": "2026-02-21T12:00:00Z",
    "version": "1.0"
  },
  "pagination": {
    "total": 100,
    "page": 1,
    "pageSize": 20,
    "totalPages": 5
  }
}
```

---

## 🚀 Implementation Checklist

- [ ] Create NestJS controller: `taxonomy.controller.ts`
- [ ] Create NestJS services:
  - [ ] `niches.service.ts`
  - [ ] `taxonomy-terms.service.ts`
  - [ ] `products.service.ts`
  - [ ] `product-attributes.service.ts`
- [ ] Create DTOs for validation
- [ ] Create database queries (recursive SQL)
- [ ] Implement authentication guards
- [ ] Add pagination, filtering, sorting
- [ ] Add error handling middleware
- [ ] Test all endpoints

---

**Ready for NestJS implementation!** 🚀

— Aria, arquitetando o futuro 🏗️
