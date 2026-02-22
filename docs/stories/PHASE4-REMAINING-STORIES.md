# Phase 4 - Remaining Stories Summary

## Status: Template for remaining creation

Due to token constraints, remaining stories 8.48-8.61 follow this pattern:

### Story 8.48-8.49: PRODUCT-IMAGES-STORAGE (QA Tests)
**8.48**: Test upload/gallery/delete end-to-end
**8.49**: Test validation and error cases

### Story 8.50-8.53: INVENTORY-HIERARCHY-VIEWS-FIX-001
**8.50**: Auditar schema de estoque e criar views hierárquicas
**8.51**: Implementar endpoints de listagem com hierarquia (produto → comprimentos → bitolas)
**8.52**: Integrar frontend com visualização hierárquica (tree view)
**8.53**: Testar hierarquia end-to-end

### Story 8.54-8.57: UNITS-CONFIGURATION-FIX-001
**8.54**: Criar interface de configuração de unidades
**8.55**: Implementar seleção de unidades por tipo de material
**8.56**: Integrar validação de unidades permitidas por schema
**8.57**: Testar configuração de unidades

### Story 8.58-8.61: SUPPLIERS-INTEGRATION-FIX-001
**8.58**: Auditar relação entre suppliers e estoque
**8.59**: Implementar endpoints de suprimentos (CRUD)
**8.60**: Integrar suppliers na criação de material e compras
**8.61**: Testar integração de fornecedores end-to-end

## Template Structure

Each story follows:
- **Description**: Clear problem statement
- **Acceptance Criteria**: 5-7 testable items
- **Scope**: IN/OUT boundaries
- **Architecture Notes**: Code snippets
- **Checklist**: 10-15 items
- **Dependencies**: Previous stories
- **Files**: Modified/created files

## Implementation Order

1. **Week 1**: Phase 2 (Stories 8.1-8.13)
2. **Week 2**: Phase 3 (Stories 8.14-8.45)
3. **Week 3**: Phase 4 (Stories 8.46-8.61)

## Total Effort

- **Backend Dev**: ~85 hours (DTOs, services, endpoints, validation)
- **Data Engineer**: ~20 hours (migrations, schema fixes, data cleanup)
- **Frontend Dev**: ~60 hours (components, forms, pages, integration)
- **QA**: ~30 hours (test scenarios, validation, documentation)

**Total**: ~195 hours (~4.5 dev weeks)

## Key Technical Decisions

1. **Soft vs Hard Delete**: Use soft delete with `is_deleted` flag for audit trail
2. **RLS Enforcement**: Check `hub_company_id` on every endpoint
3. **Cascade Behavior**: ON DELETE CASCADE for related items
4. **Image Storage**: Supabase Storage + CDN for optimization
5. **Notifications**: Edge Functions for async operations
6. **Caching**: Redis for frequently accessed data (future optimization)

## Risk Mitigation

- **FK Conflicts**: Identify and resolve before migrations (Story 8.42)
- **Data Migration**: Cleanup scripts and backups (Story 8.43)
- **Concurrent Updates**: Optimistic locking with `updated_at` timestamps
- **Performance**: Index on `hub_company_id`, `created_at`, `status`

## Success Criteria

✅ All 61 stories completed
✅ Zero test failures
✅ RLS security validated
✅ Data integrity verified
✅ All errors from user list resolved
✅ Both companies (Barão Móveis & Barão Madeiras) fully functional
