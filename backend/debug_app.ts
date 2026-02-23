import { Test } from '@nestjs/testing';
import { AppModule } from './src/app.module';
import { PrismaService } from './src/prisma/prisma.service';

async function bootstrap() {
  console.log('Starting debug bootstrap...');
  try {
    process.env.DATABASE_URL = 'postgresql://dummy@localhost:5432/dummy';
    process.env.JWT_SECRET = 'test-secret-must-be-long-enough-for-hs256';
    process.env.FRONTEND_URL = 'http://localhost:3000';
    process.env.NODE_ENV = 'test';

    console.log('Creating testing module...');
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: () => Promise.resolve(),
        $disconnect: () => Promise.resolve(),
        onModuleInit: () => Promise.resolve(),
      })
      .compile();
    
    console.log('Module compiled successfully');
    const app = moduleFixture.createNestApplication();
    console.log('Initializing app...');
    await app.init();
    console.log('App initialized successfully');
    await app.close();
  } catch (e) {
    console.error('BOOTSTRAP FAILED WITH ERROR:');
    console.error(e);
    process.exit(1);
  }
}

bootstrap();
