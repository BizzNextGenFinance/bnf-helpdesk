import { Customer, CustomerAttributes, CustomerCreationAttributes } from '../models/Customer';
import { BaseRepository } from './BaseRepository';

class CustomerRepository extends BaseRepository<
    Customer,
    CustomerAttributes,
    CustomerCreationAttributes
> {
    constructor() {
        super(Customer);
    }

    async findByMobile(mobile: string): Promise<Customer | null> {
        return this.model.findOne({ where: { mobile } });
    }

    async findOrCreate(mobile: string, name: string): Promise<Customer> {
        const [customer] = await this.model.findOrCreate({
            where: { mobile },
            defaults: { mobile, name },
        });
        return customer;
    }

    async updateName(id: string, name: string): Promise<void> {
        await this.model.update({ name }, { where: { id } });
    }
}

export const customerRepository = new CustomerRepository();
