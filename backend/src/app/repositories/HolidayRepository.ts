import { Op } from 'sequelize';
import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import { Holiday, HolidayAttributes, HolidayCreationAttributes } from '../models';

export class HolidayRepository extends BaseRepository<
    Holiday,
    HolidayAttributes,
    HolidayCreationAttributes
> {
    constructor() {
        super(Holiday);
    }

    async findByDate(date: Date, options?: BaseRepositoryOptions): Promise<Holiday | null> {
        const dateOnly = new Date(date.toISOString().split('T')[0]);
        return this.findOne({ date: dateOnly } as never, options);
    }

    async isHoliday(date: Date): Promise<boolean> {
        const holiday = await this.findByDate(date);
        return holiday !== null;
    }

    async findByYear(year: number): Promise<Holiday[]> {
        const startDate = new Date(`${year}-01-01`);
        const endDate = new Date(`${year}-12-31`);

        return Holiday.findAll({
            where: {
                date: {
                    [Op.between]: [startDate, endDate],
                },
            },
            order: [['date', 'ASC']],
        });
    }

    async findUpcoming(limit: number = 10): Promise<Holiday[]> {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return Holiday.findAll({
            where: {
                date: { [Op.gte]: today },
            },
            order: [['date', 'ASC']],
            limit,
        });
    }

    async findInRange(startDate: Date, endDate: Date): Promise<Holiday[]> {
        return Holiday.findAll({
            where: {
                date: {
                    [Op.between]: [startDate, endDate],
                },
            },
            order: [['date', 'ASC']],
        });
    }

    async countHolidaysInRange(startDate: Date, endDate: Date): Promise<number> {
        return Holiday.count({
            where: {
                date: {
                    [Op.between]: [startDate, endDate],
                },
            },
        });
    }
}

export const holidayRepository = new HolidayRepository();
