const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const keys = Object.keys(prisma).filter(k => !k.startsWith('_') && !k.startsWith('$'));
const filtered = keys.filter(k => k.includes('item') || k.includes('stock') || k.includes('tag') || k.includes('material'));
console.log('Filtered Keys:', filtered);
prisma.$disconnect();
