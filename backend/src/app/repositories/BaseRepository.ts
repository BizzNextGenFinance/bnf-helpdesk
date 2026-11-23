import { Model, ModelStatic, WhereOptions, FindOptions, Transaction } from 'sequelize';

export interface PaginationParams {
    page: number;
    pageSize: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
    data: T[];
    pagination: {
        page: number;
        pageSize: number;
        totalItems: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
}

export interface BaseRepositoryOptions {
    includeDeleted?: boolean;
    transaction?: Transaction;
}

export abstract class BaseRepository<TModel extends Model, TAttributes, TCreationAttributes> {
    protected model: ModelStatic<TModel>;

    constructor(model: ModelStatic<TModel>) {
        this.model = model;
    }

    async findById(id: string, options?: BaseRepositoryOptions): Promise<TModel | null> {
        const findOptions: FindOptions = {
            transaction: options?.transaction,
        };

        if (options?.includeDeleted) {
            findOptions.paranoid = false;
        }

        return this.model.findByPk(id, findOptions);
    }

    async findAll(options?: BaseRepositoryOptions): Promise<TModel[]> {
        const findOptions: FindOptions = {
            transaction: options?.transaction,
        };

        if (options?.includeDeleted) {
            findOptions.paranoid = false;
        }

        return this.model.findAll(findOptions);
    }

    async findOne(
        where: WhereOptions<TAttributes>,
        options?: BaseRepositoryOptions
    ): Promise<TModel | null> {
        const findOptions: FindOptions = {
            where,
            transaction: options?.transaction,
        };

        if (options?.includeDeleted) {
            findOptions.paranoid = false;
        }

        return this.model.findOne(findOptions);
    }

    async findMany(
        where: WhereOptions<TAttributes>,
        options?: BaseRepositoryOptions
    ): Promise<TModel[]> {
        const findOptions: FindOptions = {
            where,
            transaction: options?.transaction,
        };

        if (options?.includeDeleted) {
            findOptions.paranoid = false;
        }

        return this.model.findAll(findOptions);
    }

    async create(data: TCreationAttributes, options?: BaseRepositoryOptions): Promise<TModel> {
        return this.model.create(data as never, {
            transaction: options?.transaction,
        });
    }

    async bulkCreate(
        data: TCreationAttributes[],
        options?: BaseRepositoryOptions
    ): Promise<TModel[]> {
        return this.model.bulkCreate(data as never[], {
            transaction: options?.transaction,
        });
    }

    async update(
        id: string,
        data: Partial<TAttributes>,
        options?: BaseRepositoryOptions
    ): Promise<TModel | null> {
        const instance = await this.findById(id, options);
        if (!instance) return null;

        return instance.update(data as never, {
            transaction: options?.transaction,
        });
    }

    async delete(id: string, options?: BaseRepositoryOptions): Promise<boolean> {
        const instance = await this.findById(id, options);
        if (!instance) return false;

        await instance.destroy({ transaction: options?.transaction });
        return true;
    }

    async hardDelete(id: string, options?: BaseRepositoryOptions): Promise<boolean> {
        const instance = await this.findById(id, { ...options, includeDeleted: true });
        if (!instance) return false;

        await instance.destroy({ force: true, transaction: options?.transaction });
        return true;
    }

    async restore(id: string, options?: BaseRepositoryOptions): Promise<TModel | null> {
        const instance = await this.findById(id, { ...options, includeDeleted: true });
        if (!instance) return null;

        await (
            instance as unknown as {
                restore: (opts?: { transaction?: Transaction }) => Promise<void>;
            }
        ).restore({
            transaction: options?.transaction,
        });
        return instance;
    }

    async count(
        where?: WhereOptions<TAttributes>,
        options?: BaseRepositoryOptions
    ): Promise<number> {
        return this.model.count({
            where,
            transaction: options?.transaction,
            paranoid: !options?.includeDeleted,
        });
    }

    async exists(
        where: WhereOptions<TAttributes>,
        options?: BaseRepositoryOptions
    ): Promise<boolean> {
        const count = await this.count(where, options);
        return count > 0;
    }

    protected async paginate(
        findOptions: FindOptions,
        pagination: PaginationParams
    ): Promise<PaginatedResult<TModel>> {
        const { page, pageSize, sortBy, sortOrder = 'asc' } = pagination;
        const offset = (page - 1) * pageSize;

        const order: [string, string][] = sortBy ? [[sortBy, sortOrder.toUpperCase()]] : [];

        const { count, rows } = await this.model.findAndCountAll({
            ...findOptions,
            limit: pageSize,
            offset,
            order,
        });

        const totalPages = Math.ceil(count / pageSize);

        return {
            data: rows,
            pagination: {
                page,
                pageSize,
                totalItems: count,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
        };
    }
}
