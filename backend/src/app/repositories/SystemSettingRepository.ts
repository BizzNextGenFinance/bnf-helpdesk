import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    SystemSetting,
    SystemSettingAttributes,
    SystemSettingCreationAttributes,
    SettingDataType,
} from '../models';

export class SystemSettingRepository extends BaseRepository<
    SystemSetting,
    SystemSettingAttributes,
    SystemSettingCreationAttributes
> {
    constructor() {
        super(SystemSetting);
    }

    async findByKey(key: string, options?: BaseRepositoryOptions): Promise<SystemSetting | null> {
        return this.findOne({ key } as never, options);
    }

    async getValue(key: string): Promise<string | number | boolean | object | null> {
        const setting = await this.findByKey(key);
        if (!setting) return null;

        return setting.getTypedValue();
    }

    async setValue(
        key: string,
        value: string | number | boolean | object,
        options?: BaseRepositoryOptions
    ): Promise<void> {
        const setting = await this.findByKey(key, options);
        if (!setting || !setting.isEditable) return;

        let stringValue: string;
        if (typeof value === 'object') {
            stringValue = JSON.stringify(value);
        } else {
            stringValue = String(value);
        }

        await setting.update({ value: stringValue }, { transaction: options?.transaction });
    }

    async findEditable(options?: BaseRepositoryOptions): Promise<SystemSetting[]> {
        return this.findMany({ isEditable: true } as never, options);
    }

    async getMultiple(keys: string[]): Promise<Record<string, unknown>> {
        const settings = await SystemSetting.findAll({
            where: { key: keys },
        });

        const result: Record<string, unknown> = {};
        for (const setting of settings) {
            result[setting.key] = setting.getTypedValue();
        }

        return result;
    }

    async setIfNotExists(
        key: string,
        value: string,
        dataType: SettingDataType,
        description?: string,
        options?: BaseRepositoryOptions
    ): Promise<SystemSetting> {
        const existing = await this.findByKey(key, options);
        if (existing) return existing;

        return this.create(
            {
                key,
                value,
                dataType,
                description,
                isEditable: true,
            } as SystemSettingCreationAttributes,
            options
        );
    }
}

export const systemSettingRepository = new SystemSettingRepository();
