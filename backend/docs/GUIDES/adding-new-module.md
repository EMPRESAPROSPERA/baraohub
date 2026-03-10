# 📖 Guia Completo: Adicionar Novo Módulo no Backend

> **Passo a passo** para criar um novo módulo NestJS no Barão Hub, da estrutura até deploy.

---

## 📋 Checklist Rápido

- [ ] **Passo 1:** Criar estrutura de diretórios
- [ ] **Passo 2:** Criar DTO (Data Transfer Objects)
- [ ] **Passo 3:** Criar Service (lógica de negócio)
- [ ] **Passo 4:** Criar Controller (rotas HTTP)
- [ ] **Passo 5:** Criar Module (registrar tudo)
- [ ] **Passo 6:** Registrar no AppModule
- [ ] **Passo 7:** Adicionar testes E2E
- [ ] **Passo 8:** Atualizar documentação

---

## 🎯 Exemplo: Criar módulo `Reports`

Vamos criar um módulo chamado `reports` que gera relatórios financeiros.

### **Passo 1: Criar Estrutura de Diretórios**

```bash
mkdir -p backend/src/reports/{controllers,services,dto}
```

Resultado:
```
backend/src/reports/
├── controllers/
│   └── reports.controller.ts
├── services/
│   └── reports.service.ts
├── dto/
│   ├── create-report.dto.ts
│   └── report.dto.ts
└── reports.module.ts
```

---

### **Passo 2: Criar DTOs (Data Transfer Objects)**

DTOs definem a estrutura dos dados que entram e saem da API.

**`backend/src/reports/dto/report.dto.ts`**
```typescript
// Define a estrutura do relatório (saída da API)
export class ReportDto {
  id: string;
  hub_company_id: string;
  title: string;
  type: 'financial' | 'inventory' | 'sales';
  data: Record<string, any>;
  generatedAt: Date;
  generatedBy: string;
}
```

**`backend/src/reports/dto/create-report.dto.ts`**
```typescript
// Define o payload que o client envia
export class CreateReportDto {
  title: string;
  type: 'financial' | 'inventory' | 'sales';
  filters?: {
    startDate?: Date;
    endDate?: Date;
    [key: string]: any;
  };
}
```

---

### **Passo 3: Criar Service (Lógica de Negócio)**

Services contêm toda a lógica de negócio.

**`backend/src/reports/services/reports.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateReportDto } from '../dto/create-report.dto';
import { ReportDto } from '../dto/report.dto';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  // ✅ CREATE: Gerar novo relatório
  async create(
    companyId: string,
    userId: string,
    createReportDto: CreateReportDto
  ): Promise<ReportDto> {
    // Validar que a empresa existe
    const company = await this.prisma.hubCompany.findUnique({
      where: { id: companyId },
    });
    if (!company) {
      throw new Error(`Company ${companyId} not found`);
    }

    // Gerar relatório baseado no tipo
    let reportData: Record<string, any> = {};

    if (createReportDto.type === 'financial') {
      reportData = await this.generateFinancialReport(companyId, createReportDto.filters);
    } else if (createReportDto.type === 'inventory') {
      reportData = await this.generateInventoryReport(companyId, createReportDto.filters);
    } else if (createReportDto.type === 'sales') {
      reportData = await this.generateSalesReport(companyId, createReportDto.filters);
    }

    // Salvar relatório no banco
    const report = await this.prisma.report.create({
      data: {
        hub_company_id: companyId,
        title: createReportDto.title,
        type: createReportDto.type,
        data: reportData,
        generatedBy: userId,
      },
    });

    return this.mapToDto(report);
  }

  // ✅ READ: Buscar relatório por ID
  async findOne(companyId: string, reportId: string): Promise<ReportDto> {
    const report = await this.prisma.report.findFirst({
      where: {
        id: reportId,
        hub_company_id: companyId,  // ⭐ Multi-tenancy filter
      },
    });

    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }

    return this.mapToDto(report);
  }

  // ✅ READ: Listar todos os relatórios da empresa
  async findAll(companyId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      this.prisma.report.findMany({
        where: { hub_company_id: companyId },  // ⭐ Multi-tenancy filter
        skip,
        take: limit,
        orderBy: { generatedAt: 'desc' },
      }),
      this.prisma.report.count({
        where: { hub_company_id: companyId },
      }),
    ]);

    return {
      data: reports.map(r => this.mapToDto(r)),
      pagination: { page, limit, total },
    };
  }

  // ✅ UPDATE: Atualizar título/descrição
  async update(
    companyId: string,
    reportId: string,
    updateData: Partial<CreateReportDto>
  ): Promise<ReportDto> {
    // Validar que o relatório pertence à empresa
    const exists = await this.prisma.report.findFirst({
      where: {
        id: reportId,
        hub_company_id: companyId,
      },
    });

    if (!exists) {
      throw new Error(`Report ${reportId} not found`);
    }

    const updated = await this.prisma.report.update({
      where: { id: reportId },
      data: {
        title: updateData.title,
        type: updateData.type,
        updatedAt: new Date(),
      },
    });

    return this.mapToDto(updated);
  }

  // ✅ DELETE: Deletar relatório
  async delete(companyId: string, reportId: string): Promise<void> {
    // Validar que o relatório pertence à empresa
    const exists = await this.prisma.report.findFirst({
      where: {
        id: reportId,
        hub_company_id: companyId,
      },
    });

    if (!exists) {
      throw new Error(`Report ${reportId} not found`);
    }

    await this.prisma.report.delete({
      where: { id: reportId },
    });
  }

  // ========== Private Methods (Helpers) ==========

  private async generateFinancialReport(
    companyId: string,
    filters?: any
  ): Promise<Record<string, any>> {
    // Buscar dados financeiros
    const accounts = await this.prisma.bankAccount.findMany({
      where: { hub_company_id: companyId },
    });

    // Calcular totais
    const totalIncome = accounts
      .filter(a => a.type === 'income')
      .reduce((sum, a) => sum + a.balance, 0);

    return {
      totalIncome,
      totalExpenses: 0,
      net: totalIncome,
      timestamp: new Date(),
    };
  }

  private async generateInventoryReport(
    companyId: string,
    filters?: any
  ): Promise<Record<string, any>> {
    // Similar ao financial, mas para estoque
    return { items: [], timestamp: new Date() };
  }

  private async generateSalesReport(
    companyId: string,
    filters?: any
  ): Promise<Record<string, any>> {
    // Similar ao financial, mas para vendas
    return { sales: [], timestamp: new Date() };
  }

  private mapToDto(report: any): ReportDto {
    return {
      id: report.id,
      hub_company_id: report.hub_company_id,
      title: report.title,
      type: report.type,
      data: report.data,
      generatedAt: report.generatedAt,
      generatedBy: report.generatedBy,
    };
  }
}
```

---

### **Passo 4: Criar Controller (Rotas HTTP)**

Controllers definem as rotas HTTP e chamam o Service.

**`backend/src/reports/controllers/reports.controller.ts`**

```typescript
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ReportsService } from '../services/reports.service';
import { CreateReportDto } from '../dto/create-report.dto';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';

@Controller('api/v1/reports')
@UseGuards(JwtAuthGuard)  // ⭐ Exige JWT válido
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  // ✅ POST /api/v1/reports — Criar novo relatório
  @Post()
  async create(
    @Req() req,
    @Body() createReportDto: CreateReportDto
  ) {
    const companyId = req.user.user_metadata.company_id;
    const userId = req.user.id;

    return this.reportsService.create(companyId, userId, createReportDto);
  }

  // ✅ GET /api/v1/reports — Listar todos
  @Get()
  async list(
    @Req() req,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    const companyId = req.user.user_metadata.company_id;
    return this.reportsService.findAll(companyId, page, limit);
  }

  // ✅ GET /api/v1/reports/:id — Buscar por ID
  @Get(':id')
  async findOne(
    @Req() req,
    @Param('id') id: string
  ) {
    const companyId = req.user.user_metadata.company_id;
    return this.reportsService.findOne(companyId, id);
  }

  // ✅ PATCH /api/v1/reports/:id — Atualizar
  @Patch(':id')
  async update(
    @Req() req,
    @Param('id') id: string,
    @Body() updateData: Partial<CreateReportDto>
  ) {
    const companyId = req.user.user_metadata.company_id;
    return this.reportsService.update(companyId, id, updateData);
  }

  // ✅ DELETE /api/v1/reports/:id — Deletar
  @Delete(':id')
  async delete(
    @Req() req,
    @Param('id') id: string
  ) {
    const companyId = req.user.user_metadata.company_id;
    await this.reportsService.delete(companyId, id);
    return { success: true };
  }
}
```

---

### **Passo 5: Criar Module (Registrar)**

**`backend/src/reports/reports.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { PrismaModule } from '@/prisma/prisma.module';
import { ReportsService } from './services/reports.service';
import { ReportsController } from './controllers/reports.controller';

@Module({
  imports: [PrismaModule],  // ⭐ Importa PrismaService
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],  // ⭐ Se outros módulos precisarem
})
export class ReportsModule {}
```

---

### **Passo 6: Registrar no AppModule**

**`backend/src/app.module.ts`** — Adicionar import

```typescript
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({ /* ... */ }),
    ThrottlerModule.forRoot([ /* ... */ ]),
    SupabaseModule,
    PrismaModule,
    HealthModule,
    AuthModule,
    // ... outros módulos
    ReportsModule,  // ⭐ ADICIONAR AQUI
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
```

---

### **Passo 7: Adicionar Testes E2E**

**`backend/test/reports.e2e-spec.ts`**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '@/app.module';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { MockJwtGuard } from './mocks/mock-jwt.guard';

describe('Reports E2E', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useClass(MockJwtGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/reports', () => {
    it('should create a report', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/reports')
        .send({
          title: 'Financial Report Q1 2026',
          type: 'financial',
          filters: { startDate: '2026-01-01', endDate: '2026-03-31' },
        })
        .expect(201);

      expect(response.body.id).toBeDefined();
      expect(response.body.title).toBe('Financial Report Q1 2026');
    });
  });

  describe('GET /api/v1/reports', () => {
    it('should list reports', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/reports')
        .expect(200);

      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/reports/:id', () => {
    it('should fetch a report by ID', async () => {
      // Primeiro cria um relatório
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/reports')
        .send({ title: 'Test', type: 'financial' })
        .expect(201);

      const reportId = createResponse.body.id;

      // Depois busca
      const getResponse = await request(app.getHttpServer())
        .get(`/api/v1/reports/${reportId}`)
        .expect(200);

      expect(getResponse.body.id).toBe(reportId);
    });
  });

  describe('PATCH /api/v1/reports/:id', () => {
    it('should update a report', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/reports')
        .send({ title: 'Old Title', type: 'financial' })
        .expect(201);

      const reportId = createResponse.body.id;

      const updateResponse = await request(app.getHttpServer())
        .patch(`/api/v1/reports/${reportId}`)
        .send({ title: 'New Title' })
        .expect(200);

      expect(updateResponse.body.title).toBe('New Title');
    });
  });

  describe('DELETE /api/v1/reports/:id', () => {
    it('should delete a report', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/api/v1/reports')
        .send({ title: 'To Delete', type: 'financial' })
        .expect(201);

      const reportId = createResponse.body.id;

      await request(app.getHttpServer())
        .delete(`/api/v1/reports/${reportId}`)
        .expect(200);

      // Verificar que foi deletado
      await request(app.getHttpServer())
        .get(`/api/v1/reports/${reportId}`)
        .expect(404);
    });
  });
});
```

---

### **Passo 8: Rodar Testes**

```bash
# Testes unitários
npm run test

# Testes E2E
npm run test:e2e

# Coverage
npm run test:cov
```

---

## 📝 Checklist Final

```typescript
// ✅ Criar estrutura
backend/src/reports/
├── controllers/reports.controller.ts
├── services/reports.service.ts
├── dto/create-report.dto.ts
├── dto/report.dto.ts
└── reports.module.ts

// ✅ Registrar no AppModule
import { ReportsModule } from './reports/reports.module';
@Module({
  imports: [ReportsModule, ...]
})

// ✅ Rodar testes
npm run test:e2e

// ✅ Verificar endpoints
GET    /api/v1/reports
POST   /api/v1/reports
GET    /api/v1/reports/:id
PATCH  /api/v1/reports/:id
DELETE /api/v1/reports/:id

// ✅ Atualizar docs
docs/ENDPOINTS.md          (adicionar /reports)
docs/ARCHITECTURE.md       (mencionar novo módulo)
README.md                  (se necessário)
```

---

## 🎯 Padrões Importantes

### ✅ FAÇA:
- Sempre filtrar por `hub_company_id` (multi-tenancy)
- Usar DTOs para request/response
- Criar testes E2E para novos endpoints
- Registrar no AppModule
- Usar injeção de dependência (constructor)
- Adicionar `@UseGuards(JwtAuthGuard)` em controllers

### ❌ NÃO FAÇA:
- Supabase.from() direto no controller (use Service)
- Expor dados privados sem RLS
- Esquecer `hub_company_id` em queries
- Criar tabelas no Prisma sem migração
- Módulos circulares (A → B → A)

---

## 🚀 Deploy

Após criar o módulo:

```bash
# 1. Build
npm run build

# 2. Verificar testes
npm run test:e2e

# 3. Verificar lint
npm run lint

# 4. Commit
git add .
git commit -m "feat: add reports module"

# 5. Push (delegado ao @devops)
# git push origin feature/reports
```

---

**Versão:** 1.0
**Atualizado:** Março 2026
**Baseado em:** NestJS Best Practices + Barão Hub Architecture

