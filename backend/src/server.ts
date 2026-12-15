import { createDatabase } from './db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);

async function bootstrap() {
  const db = await createDatabase();
  const app = createApp(db);

  app.listen(PORT, () => {
    console.log(`InmoGeo API escuchando en http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Error al iniciar InmoGeo API:', err);
  process.exit(1);
});
