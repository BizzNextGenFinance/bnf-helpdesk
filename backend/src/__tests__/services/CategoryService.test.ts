/* eslint-disable @typescript-eslint/no-explicit-any */

jest.mock('../../app/models', () => ({
    Category: {
        findAll: jest.fn(),
    },
    Queue: jest.fn(),
    Case: {
        count: jest.fn(),
    },
    CaseStatus: {
        CLOSED: 'CLOSED',
        WITHDRAWN: 'WITHDRAWN',
    },
}));

jest.mock('../../app/connections/database', () => ({
    sequelize: {
        transaction: jest.fn().mockResolvedValue({
            commit: jest.fn(),
            rollback: jest.fn(),
        }),
    },
}));

const mockCategoryRepository = {
    findById: jest.fn(),
    findByCode: jest.fn(),
    findByParentId: jest.fn(),
    findActive: jest.fn(),
    findWithFilters: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
};

const mockQueueRepository = {
    findById: jest.fn(),
};

const mockCaseRepository = {
    countByCategory: jest.fn(),
};

jest.mock('../../app/repositories', () => ({
    categoryRepository: mockCategoryRepository,
    queueRepository: mockQueueRepository,
    caseRepository: mockCaseRepository,
}));

import { categoryService } from '../../app/services/CategoryService';
import { NotFound, Conflict, BusinessError } from '../../app/common/error';

const createMockCategory = (overrides: Partial<any> = {}) => ({
    id: 'cat-123',
    code: 'LOAN',
    name: 'Loan Category',
    description: 'Loan related issues',
    parentId: null,
    defaultQueueId: null,
    isSensitive: false,
    isActive: true,
    sortOrder: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

const mockCategory = createMockCategory();
const mockSubCategory = createMockCategory({
    id: 'cat-456',
    code: 'LOAN-DISB',
    name: 'Disbursement',
    parentId: 'cat-123',
});
const mockL3Category = createMockCategory({
    id: 'cat-789',
    code: 'LOAN-DISB-DELAY',
    name: 'Disbursement Delay',
    parentId: 'cat-456',
});

const mockQueue = {
    id: 'queue-123',
    code: 'LOAN',
    name: 'Loan Queue',
    isActive: true,
};

const setupCategoryLookup = (categories: Record<string, any>) => {
    mockCategoryRepository.findById.mockImplementation((id: string) => {
        return Promise.resolve(categories[id] || null);
    });
};

describe('CategoryService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createCategory', () => {
        it('should create L1 category successfully', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(null);
            mockCategoryRepository.create.mockResolvedValue(mockCategory);
            setupCategoryLookup({ 'cat-123': mockCategory });

            const result = await categoryService.createCategory(
                { code: 'LOAN', name: 'Loan Category' },
                'admin-123'
            );

            expect(result.id).toBe('cat-123');
            expect(result.level).toBe(1);
            expect(mockCategoryRepository.create).toHaveBeenCalledWith({
                code: 'LOAN',
                name: 'Loan Category',
                description: null,
                parentId: null,
                defaultQueueId: null,
                isSensitive: false,
                sortOrder: 0,
            });
        });

        it('should create L2 category with parent successfully', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(null);
            mockCategoryRepository.create.mockResolvedValue(mockSubCategory);
            setupCategoryLookup({
                'cat-123': mockCategory,
                'cat-456': mockSubCategory,
            });

            const result = await categoryService.createCategory(
                { code: 'LOAN-DISB', name: 'Disbursement', parentId: 'cat-123' },
                'admin-123'
            );

            expect(result.parentId).toBe('cat-123');
            expect(result.level).toBe(2);
        });

        it('should create L3 category with L2 parent successfully', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(null);
            mockCategoryRepository.create.mockResolvedValue(mockL3Category);
            setupCategoryLookup({
                'cat-123': mockCategory,
                'cat-456': mockSubCategory,
                'cat-789': mockL3Category,
            });

            const result = await categoryService.createCategory(
                { code: 'LOAN-DISB-DELAY', name: 'Disbursement Delay', parentId: 'cat-456' },
                'admin-123'
            );

            expect(result.level).toBe(3);
        });

        it('should throw error for duplicate code', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(mockCategory);

            await expect(
                categoryService.createCategory({ code: 'LOAN', name: 'Loan Category' }, 'admin-123')
            ).rejects.toThrow(Conflict);
        });

        it('should throw error for invalid parent', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(null);
            setupCategoryLookup({});

            await expect(
                categoryService.createCategory(
                    { code: 'TEST', name: 'Test', parentId: 'nonexistent' },
                    'admin-123'
                )
            ).rejects.toThrow(NotFound);
        });

        it('should throw error for inactive parent', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(null);
            setupCategoryLookup({
                'cat-123': { ...mockCategory, isActive: false },
            });

            await expect(
                categoryService.createCategory(
                    { code: 'TEST', name: 'Test', parentId: 'cat-123' },
                    'admin-123'
                )
            ).rejects.toThrow(BusinessError);
        });

        it('should throw error when max depth exceeded', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(null);
            setupCategoryLookup({
                'cat-123': mockCategory,
                'cat-456': mockSubCategory,
                'cat-789': mockL3Category,
            });

            await expect(
                categoryService.createCategory(
                    { code: 'L4', name: 'Level 4', parentId: 'cat-789' },
                    'admin-123'
                )
            ).rejects.toThrow(BusinessError);
        });

        it('should throw error if queue not found when linking', async () => {
            mockCategoryRepository.findByCode.mockResolvedValue(null);
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(
                categoryService.createCategory(
                    { code: 'TEST', name: 'Test', defaultQueueId: 'nonexistent-queue' },
                    'admin-123'
                )
            ).rejects.toThrow(NotFound);
        });
    });

    describe('updateCategory', () => {
        it('should update category successfully', async () => {
            const updatedCategory = { ...mockCategory, name: 'Updated Name' };
            setupCategoryLookup({ 'cat-123': updatedCategory });
            mockCategoryRepository.update.mockResolvedValue(undefined);

            const result = await categoryService.updateCategory(
                'cat-123',
                { name: 'Updated Name' },
                'admin-123'
            );

            expect(result.name).toBe('Updated Name');
            expect(mockCategoryRepository.update).toHaveBeenCalled();
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(
                categoryService.updateCategory('nonexistent', { name: 'Test' }, 'admin-123')
            ).rejects.toThrow(NotFound);
        });

        it('should throw error if queue not found when updating defaultQueueId', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(
                categoryService.updateCategory(
                    'cat-123',
                    { defaultQueueId: 'nonexistent-queue' },
                    'admin-123'
                )
            ).rejects.toThrow(NotFound);
        });
    });

    describe('getCategoryById', () => {
        it('should return category by ID', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });

            const result = await categoryService.getCategoryById('cat-123');

            expect(result.id).toBe('cat-123');
            expect(result.level).toBe(1);
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(categoryService.getCategoryById('nonexistent')).rejects.toThrow(NotFound);
        });
    });

    describe('listCategories', () => {
        it('should return list of categories', async () => {
            mockCategoryRepository.findWithFilters.mockResolvedValue([
                mockCategory,
                mockSubCategory,
            ]);
            setupCategoryLookup({
                'cat-123': mockCategory,
                'cat-456': mockSubCategory,
            });

            const result = await categoryService.listCategories({});

            expect(result).toHaveLength(2);
        });

        it('should filter by parentId', async () => {
            mockCategoryRepository.findWithFilters.mockResolvedValue([mockSubCategory]);
            setupCategoryLookup({
                'cat-123': mockCategory,
                'cat-456': mockSubCategory,
            });

            const result = await categoryService.listCategories({ parentId: 'cat-123' });

            expect(result).toHaveLength(1);
        });
    });

    describe('getCategoryTree', () => {
        it('should return hierarchical tree', async () => {
            mockCategoryRepository.findActive.mockResolvedValue([
                mockCategory,
                mockSubCategory,
                mockL3Category,
            ]);
            setupCategoryLookup({
                'cat-123': mockCategory,
                'cat-456': mockSubCategory,
                'cat-789': mockL3Category,
            });

            const result = await categoryService.getCategoryTree();

            expect(result).toHaveLength(1);
            expect(result[0].children).toBeDefined();
            expect(result[0].level).toBe(1);
        });
    });

    describe('getCategoryPath', () => {
        it('should return path for L1 category', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });

            const result = await categoryService.getCategoryPath('cat-123');

            expect(result).toHaveLength(1);
            expect(result[0].code).toBe('LOAN');
        });

        it('should return full path for L3 category', async () => {
            setupCategoryLookup({
                'cat-123': mockCategory,
                'cat-456': mockSubCategory,
                'cat-789': mockL3Category,
            });

            const result = await categoryService.getCategoryPath('cat-789');

            expect(result).toHaveLength(3);
            expect(result[0].code).toBe('LOAN');
            expect(result[2].code).toBe('LOAN-DISB-DELAY');
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(categoryService.getCategoryPath('nonexistent')).rejects.toThrow(NotFound);
        });
    });

    describe('activateCategory', () => {
        it('should activate category successfully', async () => {
            setupCategoryLookup({
                'cat-123': { ...mockCategory, isActive: false },
            });
            mockCategoryRepository.update.mockResolvedValue(undefined);

            await expect(
                categoryService.activateCategory('cat-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockCategoryRepository.update).toHaveBeenCalledWith('cat-123', {
                isActive: true,
            });
        });

        it('should throw error if parent is inactive', async () => {
            setupCategoryLookup({
                'cat-123': { ...mockCategory, isActive: false },
                'cat-456': { ...mockSubCategory, isActive: false },
            });

            await expect(categoryService.activateCategory('cat-456', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(
                categoryService.activateCategory('nonexistent', 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('deactivateCategory', () => {
        it('should deactivate category and children', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });
            mockCategoryRepository.findByParentId
                .mockResolvedValueOnce([mockSubCategory])
                .mockResolvedValueOnce([]);
            mockCategoryRepository.update.mockResolvedValue(undefined);

            await expect(
                categoryService.deactivateCategory('cat-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockCategoryRepository.update).toHaveBeenCalledTimes(2);
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(
                categoryService.deactivateCategory('nonexistent', 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('deleteCategory', () => {
        it('should delete category successfully', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });
            mockCaseRepository.countByCategory.mockResolvedValue(0);
            mockCategoryRepository.findByParentId.mockResolvedValue([]);
            mockCategoryRepository.delete.mockResolvedValue(true);

            await expect(
                categoryService.deleteCategory('cat-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockCategoryRepository.delete).toHaveBeenCalledWith('cat-123');
        });

        it('should throw error if category has cases', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });
            mockCaseRepository.countByCategory.mockResolvedValue(5);

            await expect(categoryService.deleteCategory('cat-123', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });

        it('should throw error if category has children', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });
            mockCaseRepository.countByCategory.mockResolvedValue(0);
            mockCategoryRepository.findByParentId.mockResolvedValue([mockSubCategory]);

            await expect(categoryService.deleteCategory('cat-123', 'admin-123')).rejects.toThrow(
                BusinessError
            );
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(
                categoryService.deleteCategory('nonexistent', 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('linkCategoryToQueue', () => {
        it('should link category to queue successfully', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });
            mockQueueRepository.findById.mockResolvedValue(mockQueue);
            mockCategoryRepository.update.mockResolvedValue(undefined);

            await expect(
                categoryService.linkCategoryToQueue('cat-123', 'queue-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockCategoryRepository.update).toHaveBeenCalledWith('cat-123', {
                defaultQueueId: 'queue-123',
            });
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(
                categoryService.linkCategoryToQueue('nonexistent', 'queue-123', 'admin-123')
            ).rejects.toThrow(NotFound);
        });

        it('should throw error if queue not found', async () => {
            setupCategoryLookup({ 'cat-123': mockCategory });
            mockQueueRepository.findById.mockResolvedValue(null);

            await expect(
                categoryService.linkCategoryToQueue('cat-123', 'nonexistent', 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });

    describe('unlinkCategoryFromQueue', () => {
        it('should unlink category from queue successfully', async () => {
            setupCategoryLookup({
                'cat-123': { ...mockCategory, defaultQueueId: 'queue-123' },
            });
            mockCategoryRepository.update.mockResolvedValue(undefined);

            await expect(
                categoryService.unlinkCategoryFromQueue('cat-123', 'admin-123')
            ).resolves.toBeUndefined();

            expect(mockCategoryRepository.update).toHaveBeenCalledWith('cat-123', {
                defaultQueueId: null,
            });
        });

        it('should throw error if category not found', async () => {
            setupCategoryLookup({});

            await expect(
                categoryService.unlinkCategoryFromQueue('nonexistent', 'admin-123')
            ).rejects.toThrow(NotFound);
        });
    });
});
