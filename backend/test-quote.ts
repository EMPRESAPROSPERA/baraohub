import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const quoteId = "76afa24f-b67a-459e-895f-b90deb0b65b6";
  const paramsCompanyId = "f7e8d9c0-1234-5678-9abc-def012345678";
  
  console.log('Querying raw proposals...');
  const res: unknown = await prisma.$queryRaw`SELECT * FROM public.vw_mod_crm_proposals WHERE id = ${quoteId}::uuid`;
  console.log('Result length:', res.length);
  if (res.length > 0) {
    console.log('Found:', JSON.stringify(res[0], null, 2));
    console.log('Company match?', res[0].hub_company_id === paramsCompanyId);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
