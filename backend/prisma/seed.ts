import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed for Taxonomy System (Story 4.1)...');

  // Default company ID (adjust as needed)
  const DEFAULT_COMPANY_ID = '550e8400-e29b-41d4-a716-446655440000';

  // 1. Create catalog niche: Madeira & Móveis
  console.log('📦 Creating catalog niche: Madeira & Móveis...');
  const niche = await prisma.catalog_niches.upsert({
    where: { slug: 'madeira-moveis' },
    update: {},
    create: {
      hub_company_id: DEFAULT_COMPANY_ID,
      slug: 'madeira-moveis',
      name: 'Madeira & Móveis',
      description: 'Taxonomia para produtos de madeira e móveis',
      icon: '🪵',
      config: {
        multiSelect: false,
        allowCustomTerms: false,
        requireLeafOnly: true,
      },
    },
  });

  console.log(`✅ Niche created: ${niche.name}`);

  // 2. Create L1 (root) taxonomy terms
  console.log('📝 Creating L1 (root) taxonomy terms...');
  const l1Terms = await Promise.all([
    prisma.taxonomy_terms.upsert({
      where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' },
      update: {},
      create: {
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: null,
        name: 'Madeiras Nativas',
        slug: 'madeiras-nativas',
        description: 'Espécies nativas da América do Sul',
        level: 1,
        is_leaf: false,
        position: 0,
      },
    }),
    prisma.taxonomy_terms.upsert({
      where: { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' },
      update: {},
      create: {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: null,
        name: 'Madeiras Exóticas',
        slug: 'madeiras-exoticas',
        description: 'Espécies de alto valor agregado',
        level: 1,
        is_leaf: false,
        position: 1,
      },
    }),
    prisma.taxonomy_terms.upsert({
      where: { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc' },
      update: {},
      create: {
        id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: null,
        name: 'Madeiras Reflorestadas',
        slug: 'madeiras-reflorestadas',
        description: 'Espécies de reflorestamento sustentável',
        level: 1,
        is_leaf: false,
        position: 2,
      },
    }),
  ]);

  console.log(`✅ L1 terms created: ${l1Terms.map((t) => t.name).join(', ')}`);

  // 3. Create L2 (intermediate) taxonomy terms
  console.log('📝 Creating L2 (intermediate) taxonomy terms...');
  const l2Terms = await Promise.all([
    // Amazônicas (under Madeiras Nativas)
    prisma.taxonomy_terms.upsert({
      where: { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd' },
      update: {},
      create: {
        id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[0].id,
        name: 'Amazônicas',
        slug: 'amazonicas',
        description: 'Espécies da região amazônica',
        level: 2,
        is_leaf: false,
        position: 0,
      },
    }),
    // Cerrado (under Madeiras Nativas)
    prisma.taxonomy_terms.upsert({
      where: { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee' },
      update: {},
      create: {
        id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[0].id,
        name: 'Cerrado',
        slug: 'cerrado',
        description: 'Espécies do bioma cerrado',
        level: 2,
        is_leaf: false,
        position: 1,
      },
    }),
    // Teca (under Madeiras Exóticas)
    prisma.taxonomy_terms.upsert({
      where: { id: 'ffffffff-ffff-ffff-ffff-ffffffffffff' },
      update: {},
      create: {
        id: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[1].id,
        name: 'Teca',
        slug: 'teca',
        description: 'Madeira teca de qualidade superior',
        level: 2,
        is_leaf: false,
        position: 0,
      },
    }),
    // Mogno (under Madeiras Exóticas)
    prisma.taxonomy_terms.upsert({
      where: { id: '00000000-0000-0000-0000-000000000001' },
      update: {},
      create: {
        id: '00000000-0000-0000-0000-000000000001',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[1].id,
        name: 'Mogno',
        slug: 'mogno',
        description: 'Madeira mogno premium',
        level: 2,
        is_leaf: false,
        position: 1,
      },
    }),
    // Eucalipto (under Madeiras Reflorestadas)
    prisma.taxonomy_terms.upsert({
      where: { id: '00000000-0000-0000-0000-000000000002' },
      update: {},
      create: {
        id: '00000000-0000-0000-0000-000000000002',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[2].id,
        name: 'Eucalipto',
        slug: 'eucalipto',
        description: 'Reflorestamento de eucalipto',
        level: 2,
        is_leaf: false,
        position: 0,
      },
    }),
    // Pinus (under Madeiras Reflorestadas)
    prisma.taxonomy_terms.upsert({
      where: { id: '00000000-0000-0000-0000-000000000003' },
      update: {},
      create: {
        id: '00000000-0000-0000-0000-000000000003',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[2].id,
        name: 'Pinus',
        slug: 'pinus',
        description: 'Reflorestamento de pinus',
        level: 2,
        is_leaf: false,
        position: 1,
      },
    }),
    // Paricá (under Madeiras Reflorestadas)
    prisma.taxonomy_terms.upsert({
      where: { id: '00000000-0000-0000-0000-000000000004' },
      update: {},
      create: {
        id: '00000000-0000-0000-0000-000000000004',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[2].id,
        name: 'Paricá',
        slug: 'parica',
        description: 'Reflorestamento de paricá',
        level: 2,
        is_leaf: false,
        position: 2,
      },
    }),
    // Tauari (under Madeiras Reflorestadas)
    prisma.taxonomy_terms.upsert({
      where: { id: '00000000-0000-0000-0000-000000000005' },
      update: {},
      create: {
        id: '00000000-0000-0000-0000-000000000005',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        parent_term_id: l1Terms[2].id,
        name: 'Tauari',
        slug: 'tauari',
        description: 'Reflorestamento de tauari',
        level: 2,
        is_leaf: false,
        position: 3,
      },
    }),
  ]);

  console.log(
    `✅ L2 terms created: ${l2Terms.length} intermediate categories`,
  );

  // 4. Create L3 (leaf) taxonomy terms
  console.log('📝 Creating L3 (leaf) taxonomy terms...');
  const l3TermsData = [
    { parent_id: l2Terms[0].id, name: 'Ipê', slug: 'ipe' },
    { parent_id: l2Terms[0].id, name: 'Jatobá', slug: 'jatoba' },
    { parent_id: l2Terms[0].id, name: 'Cumaru', slug: 'cumaru' },
    { parent_id: l2Terms[1].id, name: 'Angelim', slug: 'angelim' },
    { parent_id: l2Terms[1].id, name: 'Cedro', slug: 'cedro' },
    { parent_id: l2Terms[1].id, name: 'Cabreúva', slug: 'cabreuva' },
    { parent_id: l2Terms[2].id, name: 'Teca Premium', slug: 'teca-premium' },
    { parent_id: l2Terms[3].id, name: 'Mogno Cobiçado', slug: 'mogno-cobicado' },
    { parent_id: l2Terms[4].id, name: 'Eucalipto Branco', slug: 'eucalipto-branco' },
    { parent_id: l2Terms[5].id, name: 'Pinus Silvestre', slug: 'pinus-silvestre' },
    { parent_id: l2Terms[6].id, name: 'Peroba', slug: 'peroba' },
  ];

  const l3Terms = await Promise.all(
    l3TermsData.map((data, index) =>
      prisma.taxonomy_terms.create({
        data: {
          hub_company_id: DEFAULT_COMPANY_ID,
          nicho_id: niche.id,
          parent_term_id: data.parent_id,
          name: data.name,
          slug: data.slug,
          level: 3,
          is_leaf: true,
          position: index,
        },
      }),
    ),
  );

  console.log(`✅ L3 (leaf) terms created: ${l3Terms.length} materials`);

  // 5. Create product attributes for the niche
  console.log('📝 Creating product attributes...');
  const attributes = await Promise.all([
    prisma.product_attributes.upsert({
      where: { id: '11111111-1111-1111-1111-111111111111' },
      update: {},
      create: {
        id: '11111111-1111-1111-1111-111111111111',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        name: 'Resistência',
        slug: 'resistencia',
        description: 'Classe de resistência da madeira',
        type: 'select',
        is_required: true,
        options: ['C20', 'C30', 'C40', 'C50', 'C60'],
        position: 0,
      },
    }),
    prisma.product_attributes.upsert({
      where: { id: '11111111-1111-1111-1111-111111111112' },
      update: {},
      create: {
        id: '11111111-1111-1111-1111-111111111112',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        name: 'Acabamento',
        slug: 'acabamento',
        description: 'Tipo de acabamento da superfície',
        type: 'select',
        is_required: false,
        options: ['Natural', 'Lixado', 'Envernizado', 'Encerado'],
        position: 1,
      },
    }),
    prisma.product_attributes.upsert({
      where: { id: '11111111-1111-1111-1111-111111111113' },
      update: {},
      create: {
        id: '11111111-1111-1111-1111-111111111113',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        name: 'Cor',
        slug: 'cor',
        description: 'Coloração natural da madeira',
        type: 'text',
        is_required: false,
        position: 2,
      },
    }),
    prisma.product_attributes.upsert({
      where: { id: '11111111-1111-1111-1111-111111111114' },
      update: {},
      create: {
        id: '11111111-1111-1111-1111-111111111114',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        name: 'Teor de Umidade',
        slug: 'teor-umidade',
        description: 'Percentual de umidade da madeira',
        type: 'number',
        is_required: false,
        validation: { min: 0, max: 100 },
        position: 3,
      },
    }),
    prisma.product_attributes.upsert({
      where: { id: '11111111-1111-1111-1111-111111111115' },
      update: {},
      create: {
        id: '11111111-1111-1111-1111-111111111115',
        hub_company_id: DEFAULT_COMPANY_ID,
        nicho_id: niche.id,
        name: 'Classe de Durabilidade',
        slug: 'classe-durabilidade',
        description: 'Classe de durabilidade natural',
        type: 'select',
        is_required: false,
        options: ['Classe 1', 'Classe 2', 'Classe 3', 'Classe 4', 'Classe 5'],
        position: 4,
      },
    }),
  ]);

  console.log(`✅ Product attributes created: ${attributes.length} attributes`);

  console.log('\n✨ Seed completed successfully!');
  console.log(`
📊 Summary:
  - 1 Niche: Madeira & Móveis
  - 3 L1 Terms (roots)
  - 8 L2 Terms (intermediates)
  - 11 L3 Terms (leaves)
  - 5 Product Attributes

Default company ID: ${DEFAULT_COMPANY_ID}
  `);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
