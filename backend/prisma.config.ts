import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Prisma 7: la URL de conexión ya no vive en schema.prisma sino aquí.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: { url: env('DATABASE_URL') },
});
