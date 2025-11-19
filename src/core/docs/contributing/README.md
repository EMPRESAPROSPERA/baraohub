# 🤝 Como Contribuir para o Baron Hub Core

> Guia completo para contribuir com o Core

**Bem-vindo!** Estamos felizes que você quer contribuir. Este guia explica como fazer isso de forma eficiente.

---

## 📋 Índice

1. [Código de Conduta](#código-de-conduta)
2. [Como Posso Contribuir?](#como-posso-contribuir)
3. [Processo de Contribuição](#processo-de-contribuição)
4. [Padrões de Código](#padrões-de-código)
5. [Commits e PR](#commits-e-pr)
6. [Checklist](#checklist)

---

## 📜 Código de Conduta

Este projeto adere a um código de conduta. Ao participar, você deve:

- ✅ Ser respeitoso e inclusivo
- ✅ Aceitar críticas construtivas
- ✅ Focar no que é melhor para a comunidade
- ❌ Não usar linguagem ofensiva
- ❌ Não fazer ataques pessoais

---

## 🎯 Como Posso Contribuir?

### 1. Reportar Bugs

**Antes de reportar**:
- Verifique se já não existe um issue similar
- Use a versão mais recente do core
- Tente reproduzir o bug

**Ao reportar**, inclua:
- Descrição clara do bug
- Passos para reproduzir
- Comportamento esperado vs atual
- Screenshots (se aplicável)
- Versão do core, browser, SO

**Template**:
```markdown
## Descrição
[Descrição clara do bug]

## Passos para Reproduzir
1. Ir para '...'
2. Clicar em '...'
3. Ver erro

## Comportamento Esperado
[O que deveria acontecer]

## Comportamento Atual
[O que está acontecendo]

## Ambiente
- Core: v1.0.0
- Browser: Chrome 120
- SO: Windows 11
```

### 2. Sugerir Melhorias

**Antes de sugerir**:
- Verifique se já não existe
- Considere se é útil para maioria

**Ao sugerir**, inclua:
- Descrição clara da melhoria
- Por que seria útil
- Como deveria funcionar
- Exemplos de código (se aplicável)

### 3. Corrigir Bugs

1. Procure issues com label `bug`
2. Comente que vai trabalhar nisso
3. Crie branch `bugfix/nome-do-bug`
4. Faça a correção
5. Adicione testes
6. Faça PR

### 4. Implementar Features

1. Procure issues com label `enhancement`
2. Discuta a abordagem antes de implementar
3. Crie branch `feature/nome-da-feature`
4. Implemente
5. Adicione testes e documentação
6. Faça PR

### 5. Melhorar Documentação

- Correção de typos
- Adicionar exemplos
- Clarificar seções confusas
- Traduzir documentação

---

## 🔄 Processo de Contribuição

### 1. Fork e Clone

```bash
# Fork no GitHub
# Depois clone seu fork

git clone https://github.com/SEU-USER/baron-uni-nexus.git
cd baron-uni-nexus
git remote add upstream https://github.com/ORIGINAL/baron-uni-nexus.git
```

### 2. Criar Branch

```bash
# Atualizar main
git checkout main
git pull upstream main

# Criar branch
git checkout -b feature/minha-feature

# OU para bugfix
git checkout -b bugfix/meu-bug
```

### 3. Fazer Mudanças

```bash
# Fazer alterações
# Testar localmente
npm run dev
npm test

# Verificar linter
npm run lint
```

### 4. Commit

```bash
# Add arquivos
git add .

# Commit semântico
git commit -m "feat(auth): add password reset"
```

### 5. Push e PR

```bash
# Push para seu fork
git push origin feature/minha-feature

# Abrir PR no GitHub
# Preencher template de PR
```

### 6. Code Review

- Responder comentários
- Fazer ajustes solicitados
- Aguardar aprovação
- Merge!

---

## 💻 Padrões de Código

### TypeScript

```typescript
// ✅ BOM: Tipos explícitos
interface UserData {
  id: string;
  name: string;
}

function getUser(id: string): UserData {
  // ...
}

// ❌ RUIM: any
function getUser(id: any): any {
  // ...
}
```

### React Components

```typescript
// ✅ BOM: Componente bem tipado
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'default', size = 'md', ...props }, ref) => {
    return <button ref={ref} {...props} />;
  }
);

Button.displayName = 'Button';

// ❌ RUIM: Sem tipos
export const Button = ({ onClick, children }) => {
  return <button onClick={onClick}>{children}</button>;
};
```

### Naming Conventions

```typescript
// Componentes: PascalCase
export function UserCard() {}

// Hooks: camelCase com use*
export function useAuth() {}

// Funções: camelCase
export function formatDate() {}

// Constantes: UPPER_SNAKE_CASE
export const API_BASE_URL = '...';

// Tipos: PascalCase
export interface UserData {}
export type UserRole = 'admin' | 'user';
```

### File Organization

```typescript
// index.ts - apenas re-exports
export { Button } from './Button';
export { Card } from './Card';

// Button.tsx - componente
export function Button() {}

// types.ts - tipos compartilhados
export interface ButtonProps {}
```

---

## 📝 Commits e PR

### Commits Semânticos

Formato: `tipo(escopo): descrição`

**Tipos**:
- `feat`: Nova funcionalidade
- `fix`: Correção de bug
- `docs`: Mudanças em documentação
- `style`: Formatação, sem mudança de código
- `refactor`: Refactoring sem mudar comportamento
- `perf`: Melhorias de performance
- `test`: Adicionar/atualizar testes
- `chore`: Mudanças em build, CI, etc

**Exemplos**:
```bash
git commit -m "feat(auth): add password reset functionality"
git commit -m "fix(sidebar): update menu when module registered"
git commit -m "docs(readme): add installation guide"
git commit -m "refactor(hooks): extract user logic to custom hook"
git commit -m "perf(table): virtualize long lists"
git commit -m "test(auth): add login tests"
```

### Pull Request Template

```markdown
## Descrição

[Descrição clara das mudanças]

## Motivação e Contexto

[Por que essas mudanças são necessárias? Qual problema resolvem?]

## Tipo de Mudança

- [ ] Bug fix (mudança que corrige um issue)
- [ ] New feature (mudança que adiciona funcionalidade)
- [ ] Breaking change (mudança que quebra compatibilidade)
- [ ] Documentation update

## Como Foi Testado?

[Descreva os testes que você executou]

- [ ] Testes unitários
- [ ] Testes de integração
- [ ] Testes manuais

## Screenshots (se aplicável)

[Adicione screenshots]

## Checklist

- [ ] Meu código segue os padrões do projeto
- [ ] Fiz self-review do meu código
- [ ] Comentei código complexo
- [ ] Atualizei a documentação
- [ ] Minhas mudanças não geram warnings
- [ ] Adicionei testes
- [ ] Todos os testes passam
- [ ] Atualizei o CHANGELOG (se aplicável)
```

---

## ✅ Checklist de Qualidade

### Antes de Fazer PR

#### Código
- [ ] TypeScript sem erros (`npm run type-check`)
- [ ] ESLint sem warnings (`npm run lint`)
- [ ] Prettier formatado (`npm run format`)
- [ ] Sem console.log esquecidos
- [ ] Imports organizados

#### Testes
- [ ] Testes unitários adicionados
- [ ] Testes passando (`npm test`)
- [ ] Coverage adequado (>80%)
- [ ] Casos de erro testados

#### Documentação
- [ ] JSDoc em funções públicas
- [ ] README atualizado (se necessário)
- [ ] Exemplos de uso incluídos
- [ ] CHANGELOG atualizado (se feature/fix importante)

#### Performance
- [ ] Componentes memoizados (se necessário)
- [ ] Hooks otimizados
- [ ] Lazy loading implementado (se aplicável)
- [ ] Bundle size verificado

#### Acessibilidade
- [ ] ARIA labels apropriados
- [ ] Navegação por teclado funciona
- [ ] Contraste adequado
- [ ] Screen reader testado

---

## 🔍 Review Process

### O Que Revisores Vão Verificar

1. **Código**
   - Segue padrões do projeto?
   - É legível e manutenível?
   - Tem performance adequada?

2. **Testes**
   - Cobertura suficiente?
   - Casos de borda cobertos?
   - Testes são confiáveis?

3. **Documentação**
   - Mudanças documentadas?
   - Exemplos claros?
   - API documentada?

4. **Design**
   - Solução apropriada?
   - Considera edge cases?
   - É extensível?

### Tempo de Resposta

- PRs simples: 1-2 dias
- PRs complexos: 3-5 dias
- Urgentes (bugs críticos): <24h

---

## 💡 Dicas

### Para Iniciantes

1. Comece com issues marcados `good first issue`
2. Leia a documentação completa
3. Pergunte se tiver dúvidas
4. Faça PRs pequenos primeiro

### Para Mudanças Grandes

1. Abra issue para discutir primeiro
2. Divida em PRs menores
3. Documente bem
4. Comunique-se com mantenedores

### Para Melhor Review

1. Faça self-review primeiro
2. Adicione screenshots/GIFs
3. Explique decisões não-óbvias
4. Mantenha PR focado

---

## 📞 Precisa de Ajuda?

- **Dúvidas sobre código**: Abra issue com label `question`
- **Discussão de design**: Abra issue com label `discussion`
- **Bugs**: Abra issue com label `bug`
- **Features**: Abra issue com label `enhancement`

---

## 🎉 Obrigado!

Sua contribuição é muito apreciada! Juntos, tornamos o Core melhor para todos.

---

**Última Atualização**: 06/11/2025  
**Versão do Core**: 1.0.0










