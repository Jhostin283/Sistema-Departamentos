import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    {
      name: 'externalize-node-sqlite',
      resolveId(id) {
        if (id === 'node:sqlite' || id === 'sqlite') {
          return { id: 'node:sqlite', external: true };
        }
      },
    },
  ],
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'cobertura'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/server.ts',
        'src/domain/ports/**',
        'src/domain/entities/Building.ts',
        'src/domain/entities/RealEstate.ts',
      ],
    },
  },
});
