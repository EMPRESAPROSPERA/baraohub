const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const items = await prisma.$queryRawUnsafe('SELECT id, hub_company_id, quote_type FROM public.vw_mod_crm_proposals LIMIT 5');
    console.log('Proposals:', items);
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect());
