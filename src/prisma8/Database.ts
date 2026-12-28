import { BaseDatabase } from 'adminjs';

import { Prisma8Resource } from './Resource.js';
import type { Prisma8Client, Prisma8Contract, Prisma8Model } from './types.js';

export class Prisma8Database extends BaseDatabase {
  protected client: Prisma8Client;

  protected contract: Prisma8Contract;

  protected models: Array<Prisma8Model>;

  constructor(args: {
    client: Prisma8Client;
    contract: Prisma8Contract;
    models: Array<Prisma8Model>;
  }) {
    super(args);
    this.client = args.client;
    this.contract = args.contract;
    this.models = args.models;
  }

  public resources(): Array<Prisma8Resource> {
    return this.models.map((model) => new Prisma8Resource({
      model,
      client: this.client,
      contract: this.contract,
    }));
  }

  public static isAdapterFor(args: { client?: Prisma8Client }): boolean {
    return Boolean(args.client?.orm);
  }
}
