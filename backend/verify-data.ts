
import { PrismaClient } from '@prisma/client';

async function main() {
  console.log('--- TESTE DE INTEGRAÇÃO SUPABASE ---');
  const prisma = new PrismaClient();

  try {
    console.log('1. Conectando ao banco...');
    await prisma.$connect();
    console.log('✅ Conexão estabelecida!');

    console.log('2. Testando query simples (SELECT NOW())...');
    const now = await prisma.$queryRaw`SELECT NOW()`;
    console.log('✅ Resposta do DB:', now);

    // Tentar contar tabelas no schema public via raw query já que não sabemos os models exatos ainda
    console.log('3. Contando tabelas no schema public...');
    const result = (await prisma.$queryRaw`SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'`) as Array<Record<string, unknown>>;
    console.log('✅ Total de tabelas públicas:', (result[0] as Record<string, unknown>)?.count);

  } catch (e) {
    console.error('❌ ERRO:', e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
