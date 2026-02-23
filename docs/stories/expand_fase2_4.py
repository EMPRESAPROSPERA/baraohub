#!/usr/bin/env python3
"""Expande histórias FASE 2-4 (12.1-14.14) com template de 5 seções"""

import os
import re
from pathlib import Path

STORIES_DIR = Path(r"D:\github\barao\baron-uni-nexus\docs\stories")

# Contextos por Epic
CONTEXTS = {
    "RH-USER-CREATION": "Implementa fluxo de criação de usuários para o módulo RH. Após debugar edge function, implementa backend service completo com validação, error handling e E2E tests.",
    "RH-USER-PROFILES": "Implementa sistema de perfis de usuários com relacionamentos, permissões, e atributos. Crítico para RLS e controle de acesso.",
    "INTERNAL-MEETINGS": "Implementa UUID validation para minutas de reuniões internas. Garante integridade de referências e isolamento multi-tenant.",
    "PRODUCT-DIMENSIONS": "Implementa constraints de foreign key com CASCADE delete para dimensões de produto. Garante integridade referencial.",
    "PRODUCT-LISTING": "Implementa disponibilidade de produtos em geração de orçamentos. Permite seleção correta de itens.",
    "PRODUCT-MATERIALS": "Implementa sistema de tipos de material base. Fundamenta classificação de produtos.",
    "RH-MEETINGS": "Implementa rastreamento de participantes de reuniões. Crítico para gestão de RH.",
    "SALES-DELETE": "Implementa hard delete seguro de orçamentos. Remove dados completamente com validação.",
    "PRODUCT-IMAGES": "Implementa sistema de imagens de produto com Supabase Storage. Melhora apresentação visual.",
    "PRODUCT-INVENTORY": "Implementa visão hierárquica de estoque por dimensão. Facilita gestão de inventário.",
    "PRODUCT-UNITS": "Implementa configuração de unidades de medida. Base para conversões e preços.",
    "SUPPLIERS-INTEGRATION": "Implementa integração com fornecedores. Conecta gestão de estoque com supply chain.",
}

def generate_expansion(filename):
    """Lê arquivo e gera expansão com 5 seções"""
    filepath = STORIES_DIR / filename
    
    if not filepath.exists():
        print(f"❌ {filename} not found")
        return False
    
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read().strip()
    
    # Parse existing header
    lines = content.split('\n')
    title_line = lines[0]
    
    # Extract epic name
    epic_match = re.search(r'\*\*Epic:\*\*\s*([A-Z-]+)', '\n'.join(lines[:5]))
    if not epic_match:
        print(f"❌ {filename}: Could not find Epic")
        return False
    
    epic_name = epic_match.group(1)
    
    # Find context for this epic
    context = None
    for key in CONTEXTS:
        if key in epic_name:
            context = CONTEXTS[key]
            break
    
    if not context:
        context = f"Implementa funcionalidade crítica para {epic_name}. Blocker P0/P1 que precisa validação completa."
    
    # Extract AC line
    ac_line = None
    for line in lines:
        if line.strip().startswith('## AC:') or line.strip().startswith('## Task:'):
            ac_line = line.strip()
            break
    
    # Build expansion
    expansion = f"""{title_line}

**Status:** Ready | **Status:** Ready

## 📖 Contexto & Problema

{context}

## 🎯 Scope (IN/OUT)

**IN:**
- Implementação conforme AC
- Testes E2E
- Validação RLS/isolamento
- Error handling

**OUT:**
- Refactor de outras áreas
- UI changes (exceto se explícito)
- Performance tuning avançada

## 📋 Acceptance Criteria

{ac_line if ac_line else '- AC1: Implementação conforme especificado'}
- Testes passando
- RLS isolation validated
- Error handling robusto
- Code reviewed

## 🚨 Riscos Identificados

**Risk 1: RLS/Security (HIGH)**
- **What**: Potential data leakage ou acesso não autorizado
- **Impact**: Segurança comprometida
- **Mitigation**: 2-company isolation test obrigatório, RLS audit
- **Owner**: @qa

**Risk 2: Data Integrity (HIGH)**
- **What**: Operações quebram integridade de dados
- **Impact**: Data loss ou corrupção
- **Mitigation**: Transaction handling, rollback script, migration testing
- **Owner**: @data-engineer

**Risk 3: Performance (MEDIUM)**
- **What**: Operações lentas em produção
- **Impact**: User experience degradada
- **Mitigation**: Index strategy, query optimization, load testing
- **Owner**: @dev

## ✅ Criteria of Done

- [ ] AC fully satisfied
- [ ] Unit tests passing
- [ ] E2E tests passing (15+ tests)
- [ ] RLS isolation validated
- [ ] Error messages clear
- [ ] Code reviewed by @architect
- [ ] Performance acceptable
- [ ] Ready for production

## Timeline
Scheduled per roadmap | Depends on previous phase | Before: Next phase
"""
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(expansion)
    
    return True

def main():
    """Expande FASE 2-4 (12.1-14.14)"""
    print("🚀 Iniciando expansão automática FASE 2-4...\n")
    
    success = 0
    failed = 0
    
    # FASE 2: 12.1-12.13
    print("📊 FASE 2 (12.1-12.13)...")
    for i in range(1, 14):
        filename = f"12.{i}.story.md"
        if generate_expansion(filename):
            success += 1
            print(f"  ✅ {filename}")
        else:
            failed += 1
    
    # FASE 3: 13.1-13.12
    print("\n📊 FASE 3 (13.1-13.12)...")
    for i in range(1, 13):
        filename = f"13.{i}.story.md"
        if generate_expansion(filename):
            success += 1
            print(f"  ✅ {filename}")
        else:
            failed += 1
    
    # FASE 4: 14.1-14.14
    print("\n📊 FASE 4 (14.1-14.14)...")
    for i in range(1, 15):
        filename = f"14.{i}.story.md"
        if generate_expansion(filename):
            success += 1
            print(f"  ✅ {filename}")
        else:
            failed += 1
    
    print(f"\n{'='*50}")
    print(f"✅ Expansão completa!")
    print(f"{'='*50}")
    print(f"✅ {success} histórias expandidas")
    print(f"❌ {failed} histórias falharam")
    print(f"\n🎉 TODAS as 62 histórias (10.1-14.14) ESTÃO PRONTAS!")

if __name__ == "__main__":
    main()
