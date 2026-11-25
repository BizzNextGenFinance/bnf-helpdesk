import { Op } from 'sequelize';
import {
    BaseRepository,
    PaginationParams,
    PaginatedResult,
    BaseRepositoryOptions,
} from './BaseRepository';
import {
    User,
    UserAttributes,
    UserCreationAttributes,
    UserRole,
    UserStatus,
    Queue,
} from '../models';

export interface UserFilterDto {
    role?: UserRole;
    status?: UserStatus;
    queueId?: string;
    search?: string;
}

export class UserRepository extends BaseRepository<User, UserAttributes, UserCreationAttributes> {
    constructor() {
        super(User);
    }

    async findByEmail(email: string, options?: BaseRepositoryOptions): Promise<User | null> {
        return this.findOne({ email: email.toLowerCase() } as never, options);
    }

    async findByEmployeeId(
        employeeId: string,
        options?: BaseRepositoryOptions
    ): Promise<User | null> {
        return this.findOne({ employeeId } as never, options);
    }

    async findByInvitationToken(
        token: string,
        options?: BaseRepositoryOptions
    ): Promise<User | null> {
        return this.findOne({ invitationToken: token } as never, options);
    }

    async findByRole(role: UserRole, options?: BaseRepositoryOptions): Promise<User[]> {
        return this.findMany({ role } as never, options);
    }

    async findActiveByRole(role: UserRole, options?: BaseRepositoryOptions): Promise<User[]> {
        return this.findMany({ role, status: UserStatus.ACTIVE } as never, options);
    }

    async findWithFilters(
        filters: UserFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<User>> {
        const where: Record<string, unknown> = {};
        const include: Array<{
            model: typeof Queue;
            as: string;
            where?: Record<string, unknown>;
            through?: { attributes: never[] };
        }> = [];

        if (filters.role) {
            where.role = filters.role;
        }

        if (filters.status) {
            where.status = filters.status;
        }

        if (filters.search) {
            where[Op.or as unknown as string] = [
                { firstName: { [Op.iLike]: `%${filters.search}%` } },
                { lastName: { [Op.iLike]: `%${filters.search}%` } },
                { email: { [Op.iLike]: `%${filters.search}%` } },
                { employeeId: { [Op.iLike]: `%${filters.search}%` } },
            ];
        }

        if (filters.queueId) {
            include.push({
                model: Queue,
                as: 'queues',
                where: { id: filters.queueId },
                through: { attributes: [] },
            });
        }

        return this.paginate(
            { where, include: include.length > 0 ? include : undefined },
            pagination
        );
    }

    async findByQueue(queueId: string): Promise<User[]> {
        return User.findAll({
            include: [
                {
                    model: Queue,
                    as: 'queues',
                    where: { id: queueId },
                    through: { attributes: [] },
                },
            ],
        });
    }

    async findQueuesByUser(userId: string): Promise<Queue[]> {
        const user = await User.findByPk(userId, {
            include: [
                {
                    model: Queue,
                    as: 'queues',
                    through: { attributes: [] },
                },
            ],
        });

        return (user?.get('queues') as Queue[]) || [];
    }

    async updateLastLogin(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(userId, { lastLoginAt: new Date() } as never, options);
    }

    async updatePassword(
        userId: string,
        passwordHash: string,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        await this.update(userId, { passwordHash } as never, options);
    }

    async activate(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(userId, { status: UserStatus.ACTIVE } as never, options);
    }

    async deactivate(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(userId, { status: UserStatus.INACTIVE } as never, options);
    }

    async suspend(userId: string, options?: BaseRepositoryOptions): Promise<void> {
        await this.update(userId, { status: UserStatus.SUSPENDED } as never, options);
    }
}

export const userRepository = new UserRepository();
