/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
/* eslint-disable class-methods-use-this */
/* eslint-disable no-param-reassign */
import { BaseRecord, BaseResource, Filter, flat } from 'adminjs';
import { orm } from '@prisma/orm-family-sql/orm-client';

import { Prisma8Property } from './Property.js';
import type { Prisma8Client, Prisma8Contract, Prisma8Model } from './types.js';

type Sort = { sortBy?: string; direction?: 'asc' | 'desc' };

const parseValue = (property: Prisma8Property, value: any): any => {
  if (value === undefined || value === null) return value;

  if (property.type() === 'number' && typeof value === 'string') {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? value : parsed;
  }

  if (property.type() === 'boolean' && typeof value === 'string') {
    const normalized = value.toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
    return value;
  }

  if (property.type() === 'datetime' && typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed;
  }

  if (property.type() === 'mixed' && typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  return value;
};

const resolveCollection = (client: Prisma8Client, model: Prisma8Model): any => {
  const findCollection = (ormClient: any) =>
    ormClient?.[model.namespace]?.[model.name] ?? ormClient?.[model.name];

  let collection = findCollection(client.orm);

  if (!collection && typeof client.runtime === 'function' && client.context) {
    collection = findCollection(
      orm({
        runtime: client.runtime(),
        context: client.context,
      }),
    );
  }

  if (!collection) {
    throw new Error(`Prisma 8 client does not expose model "${model.name}"`);
  }

  return collection;
};

export class Prisma8Resource extends BaseResource {
  protected client: Prisma8Client;

  protected contract: Prisma8Contract;

  protected model: Prisma8Model;

  protected manager: any;

  protected propertiesObject: Record<string, Prisma8Property>;

  protected idProperty: Prisma8Property;

  constructor(args: {
    client: Prisma8Client;
    contract: Prisma8Contract;
    model: Prisma8Model;
  }) {
    super(args);

    this.client = args.client;
    this.contract = args.contract;
    this.model = args.model;
    this.manager = resolveCollection(this.client, this.model);

    this.propertiesObject = Object.entries(this.model.fields).reduce(
      (properties, [name, field]) => {
        const kind =
          typeof field.type === 'string' ? field.kind : field.type.kind;
        if (!['scalar', 'enum'].includes(kind)) return properties;

        properties[name] = new Prisma8Property(
          name,
          field,
          this.model,
          Object.keys(properties).length,
        );
        return properties;
      },
      {} as Record<string, Prisma8Property>,
    );

    const idProperties = this.properties().filter((property) =>
      property.isId(),
    );
    if (idProperties.length !== 1) {
      throw new Error(
        `Prisma 8 model "${this.model.name}" must have one primary-key field for AdminJS`,
      );
    }

    [this.idProperty] = idProperties;
  }

  public databaseName(): string {
    return 'prisma';
  }

  public databaseType(): string {
    return this.contract.target === 'postgres'
      ? 'postgresql'
      : this.contract.target;
  }

  public id(): string {
    return this.model.name;
  }

  public properties(): Array<Prisma8Property> {
    return Object.values(this.propertiesObject);
  }

  public property(path: string): Prisma8Property | null {
    return this.propertiesObject[path] ?? null;
  }

  public build(params: Record<string, any>): BaseRecord {
    return new BaseRecord(flat.unflatten(params), this);
  }

  public async count(filter: Filter): Promise<number> {
    const query = this.applyFilter(this.manager, filter);
    const result = await query.aggregate((aggregate: any) => ({
      total: aggregate.count(),
    }));
    return result.total;
  }

  public async find(
    filter: Filter,
    params: { limit?: number; offset?: number; sort?: Sort } = {},
  ): Promise<Array<BaseRecord>> {
    const { limit = 10, offset = 0, sort = {} } = params;
    let query = this.applyFilter(this.manager, filter);
    const sortBy = sort.sortBy ?? this.idProperty.name();
    const direction = sort.direction ?? 'desc';

    if (this.property(sortBy)) {
      query = query.orderBy((fields: any) => fields[sortBy][direction]());
    }

    const results = await query.offset(offset).limit(limit).all();
    return results.map((result: Record<string, any>) =>
      this.build(this.prepareReturnValues(result)),
    );
  }

  public async findOne(id: string | number): Promise<BaseRecord | null> {
    const results = await this.manager
      .where({ [this.idProperty.name()]: parseValue(this.idProperty, id) })
      .limit(1)
      .all();

    return results[0] ? this.build(this.prepareReturnValues(results[0])) : null;
  }

  public async findMany(
    ids: Array<string | number>,
  ): Promise<Array<BaseRecord>> {
    if (!ids.length) return [];

    const idProperty = this.idProperty.name();
    const results = await this.manager
      .where((fields: any) =>
        fields[idProperty].in(ids.map((id) => parseValue(this.idProperty, id))),
      )
      .all();

    return results.map((result: Record<string, any>) =>
      this.build(this.prepareReturnValues(result)),
    );
  }

  public async create(
    params: Record<string, any>,
  ): Promise<Record<string, any>> {
    const result = await this.manager.create(this.prepareParams(params));
    return this.prepareReturnValues(result);
  }

  public async update(
    pk: string | number,
    params: Record<string, any> = {},
  ): Promise<Record<string, any>> {
    const result = await this.manager
      .where({ [this.idProperty.name()]: parseValue(this.idProperty, pk) })
      .updateFirst(this.prepareParams(params));

    return result ? this.prepareReturnValues(result) : {};
  }

  public async delete(id: string | number): Promise<void> {
    await this.manager
      .where({ [this.idProperty.name()]: parseValue(this.idProperty, id) })
      .deleteFirst();
  }

  public static isAdapterFor(args: {
    model?: Prisma8Model;
    client?: Prisma8Client;
  }): boolean {
    return Boolean(args.model?.fields && args.client?.orm);
  }

  protected applyFilter(collection: any, filter?: Filter): any {
    const filters = filter?.filters ?? {};
    return Object.entries(filters).reduce((query, [name, item]) => {
      const property = this.property(name);
      if (!property) return query;

      const filterValue = (item as { value?: any }).value;
      if (
        filterValue === undefined ||
        filterValue === null ||
        filterValue === ''
      )
        return query;

      if (
        ['date', 'datetime'].includes(property.type()) &&
        typeof filterValue === 'object'
      ) {
        if (filterValue.from) {
          query = query.where((fields: any) =>
            fields[name].gte(parseValue(property, filterValue.from)),
          );
        }
        if (filterValue.to) {
          query = query.where((fields: any) =>
            fields[name].lte(parseValue(property, filterValue.to)),
          );
        }
        return query;
      }

      if (
        typeof filterValue !== 'string' ||
        property.isEnum() ||
        property.type() !== 'string'
      ) {
        return query.where({ [name]: parseValue(property, filterValue) });
      }

      const pattern = `%${filterValue}%`;
      const operation = this.contract.target === 'postgres' ? 'ilike' : 'like';
      return query.where((fields: any) => fields[name][operation](pattern));
    }, collection);
  }

  protected prepareParams(params: Record<string, any>): Record<string, any> {
    return this.properties().reduce(
      (prepared, property) => {
        const value = flat.get(params, property.name());
        if (value === undefined) return prepared;

        prepared[property.name()] =
          property.isArray() && Array.isArray(value)
            ? value.map((item) => parseValue(property, item))
            : parseValue(property, value);
        return prepared;
      },
      {} as Record<string, any>,
    );
  }

  protected prepareReturnValues(
    params: Record<string, any>,
  ): Record<string, any> {
    return this.properties().reduce(
      (values, property) => {
        const value = flat.get(params, property.name());
        if (value !== undefined) values[property.name()] = value;
        return values;
      },
      {} as Record<string, any>,
    );
  }
}
