import {
  getPrisma8ModelByName,
  getPrisma8Models,
} from '../../src/prisma8/utils/get-model-by-name.js';
import type { Prisma8Contract } from '../../src/prisma8/types.js';

const contract: Prisma8Contract = {
  target: 'postgres',
  domain: {
    namespaces: {
      public: {
        models: {
          User: {
            fields: {
              id: {
                nullable: false,
                type: { codecId: 'pg/uuid@1', kind: 'scalar' },
              },
              email: {
                nullable: false,
                type: { codecId: 'pg/text@1', kind: 'scalar' },
              },
            },
            storage: {
              fields: { id: { column: 'id' }, email: { column: 'email' } },
              namespaceId: 'public',
              table: 'User',
            },
          },
        },
      },
    },
  },
  storage: {
    namespaces: {
      public: {
        entries: {
          table: {
            User: { primaryKey: { columns: ['id'] } },
          },
        },
      },
    },
  },
};

describe('Prisma 8 contract model lookup', () => {
  it('enumerates models with their namespace and contract metadata', () => {
    expect(getPrisma8Models(contract)).toEqual([
      expect.objectContaining({
        name: 'User',
        namespace: 'public',
        primaryKey: ['id'],
        fields: expect.objectContaining({ email: expect.any(Object) }),
      }),
    ]);
  });

  it('resolves a model by name and optional namespace', () => {
    expect(getPrisma8ModelByName(contract, 'User', 'public').name).toBe('User');
    expect(() => getPrisma8ModelByName(contract, 'User', 'missing')).toThrow(
      'Prisma 8 model "User" was not found in the contract',
    );
  });
});
