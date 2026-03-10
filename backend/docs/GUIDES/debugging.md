# 🐛 Debugging Guide — Backend NestJS

> **Guia prático para diagnosticar e resolver problemas comuns** no backend Barão Hub

---

## 🔍 Ferramentas de Debugging

### 1. **Logs Estruturados**

NestJS por padrão usa Logger:

```typescript
import { Logger } from '@nestjs/common';

@Injectable()
export class MyService {
  private readonly logger = new Logger(MyService.name);

  async doSomething() {
    this.logger.debug('Starting process');
    this.logger.log('Process completed');
    this.logger.warn('Warning message');
    this.logger.error('Error occurred', error.stack);
  }
}
```

Rodar com log debug:
```bash
DEBUG=* npm run start:dev
```

### 2. **Debugging com VS Code**

**.vscode/launch.json**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "NestJS Debugger",
      "skipFiles": ["<node_internals>/**"],
      "program": "${workspaceFolder}/backend/node_modules/.bin/nest",
      "args": ["start", "--debug", "--watch"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen",
      "port": 9229
    }
  ]
}
```

Depois:
1. Clique em Debug (lado esquerdo do VS Code)
2. Selecione "NestJS Debugger"
3. Adicione breakpoints (clique na linha)
4. F5 para rodar

### 3. **HTTP Client (Thunder Client / Postman)**

```bash
# Testando endpoint localmente
curl -X GET http://localhost:3000/api/v1/finance/accounts \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "X-Hub-Company-ID: your-company-uuid"
```

---

## 🚨 Problemas Comuns & Soluções

### **Problema 1: JWT Token Inválido (401 Unauthorized)**

```
Error: JWT malformed
```

**Causas possíveis:**
1. Token expirado
2. Token inválido
3. Guard não ativado

**Como debugar:**

```bash
# Verificar se o token é válido
curl -X GET http://localhost:3000/api/v1/health  # Sem guard
curl -X GET http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer INVALID_TOKEN"
```

**Solução:**

```typescript
// auth/guards/jwt-auth.guard.ts
import { Logger } from '@nestjs/common';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = request.headers.authorization?.split(' ')[1];

    this.logger.debug(`Token received: ${token?.substring(0, 20)}...`);

    try {
      // Validar token
      const payload = await this.validate(token);
      request.user = payload;
      return true;
    } catch (error) {
      this.logger.error(`JWT validation failed: ${error.message}`);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
```

---

### **Problema 2: 403 Forbidden (Company Scope Mismatch)**

```
Error: User company context is required
```

**Causa:** `X-Hub-Company-ID` header não match com `req.user.company_id`

**Como debugar:**

```typescript
// common/interceptors/company-scope.interceptor.ts
@Injectable()
export class CompanyScopeInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CompanyScopeInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest();
    const headerCompanyId = request.headers['x-hub-company-id'];
    const userCompanyId = request.user?.user_metadata?.company_id;

    this.logger.debug(`Header Company ID: ${headerCompanyId}`);
    this.logger.debug(`User Company ID: ${userCompanyId}`);

    if (headerCompanyId && userCompanyId && headerCompanyId !== userCompanyId) {
      this.logger.error('Company scope mismatch!');
      throw new ForbiddenException('User company context does not match');
    }

    return next.handle();
  }
}
```

**Solução:**
```bash
# Verificar que está enviando o header correto
curl -X GET http://localhost:3000/api/v1/finance/accounts \
  -H "Authorization: Bearer TOKEN" \
  -H "X-Hub-Company-ID: 550e8400-e29b-41d4-a716-446655440000"  # UUID correto!
```

---

### **Problema 3: Database Connection Error**

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Causas:**
1. PostgreSQL não está rodando
2. DATABASE_URL incorreta
3. Credenciais inválidas

**Como debugar:**

```bash
# Verificar DATABASE_URL
echo $DATABASE_URL

# Testar conexão com psql
psql postgresql://user:password@localhost:5432/db

# Se usando Supabase, verificar pooler
psql postgresql://user:password@aws-1-sa-east-1.pooler.supabase.com:5432/postgres
```

**Solução:**

```typescript
// prisma/prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('✅ Database connected successfully');
    } catch (error) {
      this.logger.error(`❌ Database connection failed: ${error.message}`);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

**Verificar variáveis de ambiente:**
```bash
# Rodar com .env.local
echo "DATABASE_URL=postgresql://..." > .env.local
npm run start:dev
```

---

### **Problema 4: N+1 Query (Performance Slow)**

```
Query 1: SELECT * FROM orders (1000 rows)
Query 2: SELECT * FROM customers WHERE id = 1  <- N vezes! 🔴
```

**Como detectar:**
```bash
# Rodar com query logging
export DEBUG=prisma:* npm run start:dev
```

**Solução:**
```typescript
// ❌ RUIM
async getOrders() {
  const orders = await this.prisma.order.findMany();
  for (const order of orders) {
    order.customer = await this.prisma.customer.findUnique({
      where: { id: order.customerId }
    });
  }
  return orders;
}

// ✅ BOM: Usar include
async getOrders() {
  return this.prisma.order.findMany({
    include: {
      customer: true  // JOIN em 1 query!
    }
  });
}
```

---

### **Problema 5: CORS Error (401 from Frontend)**

```
Access to XMLHttpRequest at 'http://localhost:3000/api/v1/...'
from origin 'http://localhost:5173' has been blocked by CORS policy
```

**Cause:** FRONTEND_URL não está na lista de allowed origins

**Solução:**

```typescript
// main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS configuration
  const allowedOrigins = (process.env.FRONTEND_URL || '').split(',');

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Hub-Company-ID'],
  });

  await app.listen(3000);
}
bootstrap();
```

**Verificar no .env:**
```env
FRONTEND_URL=http://localhost:5173,https://nexus.chatprospero.com.br
```

---

### **Problema 6: RLS Policy Violation (500 Error)**

```
Error: new row violates row-level security policy for table "orders"
```

**Causa:** Supabase RLS policy está bloqueando a operação

**Como debugar:**

```sql
-- Query no Supabase SQL editor
SELECT * FROM orders WHERE hub_company_id = 'your-uuid';

-- Ver se tem políticas ativas
SELECT * FROM pg_policies WHERE tablename = 'orders';
```

**Solução:**

```typescript
// Sempre incluir hub_company_id em INSERT/UPDATE
async createOrder(companyId: string, data: CreateOrderDto) {
  return this.prisma.order.create({
    data: {
      ...data,
      hub_company_id: companyId,  // ⭐ CRÍTICO!
    },
  });
}
```

---

### **Problema 7: Test Failures (Jest/E2E)**

```
FAIL  test/finance.e2e-spec.ts
  ● Finance Module › GET /finance/accounts › should return accounts
```

**Como debugar:**

```bash
# Rodar teste específico com verbose output
npm run test:e2e -- finance.e2e-spec.ts --verbose

# Com coverage
npm run test:cov

# Modo watch
npm run test:watch
```

**Adicionar logs ao teste:**

```typescript
describe('Finance Module', () => {
  it('should return accounts', async () => {
    console.log('Starting test...');

    const response = await request(app.getHttpServer())
      .get('/api/v1/finance/accounts')
      .set('Authorization', 'Bearer ' + mockToken)
      .set('X-Hub-Company-ID', mockCompanyId)
      .expect(200);

    console.log('Response:', response.body);
    expect(response.body).toBeDefined();
  });
});
```

---

## 🛠️ Ferramentas Úteis

### **1. Prisma Studio (Visual Database Browser)**

```bash
cd backend
npx prisma studio
```

Abre em http://localhost:5555 — veja todas as tabelas visualmente.

### **2. Supabase Dashboard**

```
https://app.supabase.com/project/soaajmlthzewgdqlcwuj
```

- Ver dados em tempo real
- Rodar queries SQL
- Verificar RLS policies
- Ver logs

### **3. API Testing (cURL / Postman)**

```bash
# Criar um token mock para testes locais
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
export COMPANY="550e8400-e29b-41d4-a716-446655440000"

# Testar endpoint
curl -X GET http://localhost:3000/api/v1/finance/accounts \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Hub-Company-ID: $COMPANY" \
  -H "Content-Type: application/json" \
  -v  # verbose para ver headers
```

### **4. Node Inspector (Chrome DevTools)**

```bash
npm run start:dev --inspect
```

Depois abra: `chrome://inspect`

---

## 📊 Checklist de Debugging

### Quando algo não funciona:

- [ ] Verificar **logs** (`npm run start:dev` com DEBUG)
- [ ] Testar **endpoint direto** com curl/Postman
- [ ] Confirmar **JWT token** é válido
- [ ] Confirmar **X-Hub-Company-ID** header está presente
- [ ] Rodar **testes unitários** (`npm run test`)
- [ ] Rodar **testes E2E** (`npm run test:e2e`)
- [ ] Verificar **DATABASE_URL** e conexão
- [ ] Verificar **RLS policies** no Supabase
- [ ] Adicionar logs no Service
- [ ] Usar debugger (VS Code breakpoints)

---

## 🎯 Logging Best Practices

```typescript
@Injectable()
export class MyService {
  private readonly logger = new Logger(MyService.name);

  async doSomething(input: string) {
    // 1. Log entrada
    this.logger.debug(`Entering doSomething with input: ${input}`);

    try {
      // 2. Log passos principais
      this.logger.log(`Processing ${input}...`);
      const result = await this.heavyOperation(input);

      // 3. Log sucesso
      this.logger.log(`✅ Successfully processed ${input}`);
      return result;
    } catch (error) {
      // 4. Log erro com stack
      this.logger.error(`❌ Failed to process ${input}: ${error.message}`, error.stack);
      throw error;
    }
  }
}
```

---

## 📞 Quando Pedir Ajuda

Inclua sempre:
1. **Erro exato** (copiar a mensagem completa)
2. **Logs** (output do `npm run start:dev`)
3. **Variáveis de ambiente** relevantes
4. **Request** (curl command ou Postman export)
5. **Passos para reproduzir** (como você chegou ao erro)

---

**Última atualização:** Março 2026
**Versão:** 1.0
**Mantido por:** @architect team
