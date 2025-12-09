#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Script para corrigir caracteres corrompidos no arquivo UnifiedEvolutionConfig.tsx"""

import sys

file_path = 'src/modules/plataforma/integracoes/nicho/madereira/components/evolution/UnifiedEvolutionConfig.tsx'

# Ler arquivo
try:
    with open(file_path, 'rb') as f:
        raw_content = f.read()
    
    # Tentar decodificar como UTF-8 com tratamento de erros
    content = raw_content.decode('utf-8', errors='replace')
    
    # Substituições específicas para caracteres corrompidos
    replacements = [
        ('Configurao', 'Configuração'),
        ('instncias', 'instâncias'),
        ('sincronizaes', 'sincronizações'),
        ('Configuraes', 'Configurações'),
        ('instncia', 'instância'),
        ('integraes', 'integrações'),
        ('integrao', 'integração'),
        ('possvel', 'possível'),
        ('No', 'Não'),
        ('No h', 'Não há'),
        ('invlidas', 'inválidas'),
        ('no encontrada', 'não encontrada'),
        ('Seleo', 'Seleção'),
        ('Comunicao', 'Comunicação'),
        ('Paginao', 'Paginação'),
    ]
    
    # Aplicar substituições
    for old, new in replacements:
        content = content.replace(old, new)
    
    # Escrever arquivo corrigido
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"✅ Arquivo {file_path} corrigido com sucesso!")
    
except Exception as e:
    print(f"❌ Erro: {e}")
    sys.exit(1)

