import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";
import { Plus, ChevronRight, ChevronDown, Edit, Trash2, Folder, FolderOpen } from "lucide-react";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import Select from "../../common/components/Select";
import Modal from "../../common/components/Modal";
import Badge from "../../common/components/Badge";
import { SkeletonLoader } from "../../common/components/Skeleton";
import {
  PageHeader,
  PageHeaderContent,
  PageTitle,
  PageSubtitle,
  ActionsCell,
  IconButton,
  Form,
  FormField,
  Label,
  Textarea,
} from "../../common/components/global-styled-components";
import {
  fetchCategoryTree,
  fetchCategories,
  createCategory,
  deleteCategory,
} from "../../common/redux/actions/categoryActions";
import { fetchQueues } from "../../common/redux/actions/queueActions";
import { showSuccessToast, showErrorToast } from "../../common/redux/actions/uiActions";

const TreeContainer = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  overflow: hidden;
`;

const TreeItem = styled.div`
  display: flex;
  align-items: center;
  padding: var(--Space-3) var(--Space-4);
  padding-left: ${({ level }) => 16 + level * 24}px;
  border-bottom: 1px solid var(--Color-Border-Default);
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: var(--Color-Row-Hover);
  }

  &:last-child {
    border-bottom: none;
  }
`;

const ExpandIcon = styled.div`
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: var(--Space-2);
  color: var(--Color-Text-Subtle);
`;

const FolderIcon = styled.div`
  margin-right: var(--Space-3);
  color: var(--Color-Action-Primary);
`;

const CategoryInfo = styled.div`
  flex: 1;
`;

const CategoryName = styled.div`
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

const CategoryDescription = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const CategoryMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const QueueBadge = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  background: var(--Color-Background-Hover);
  padding: var(--Space-1) var(--Space-2);
  border-radius: var(--Radius-SM);
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 48px;
  color: var(--Color-Text-Subtle);
`;

const CategoryTreeItem = ({ category, level, expandedIds, onToggle, onDelete }) => {
  const hasChildren = category.children && category.children.length > 0;
  const isExpanded = expandedIds.has(category.id);

  return (
    <>
      <TreeItem level={level}>
        <ExpandIcon onClick={() => hasChildren && onToggle(category.id)}>
          {hasChildren ? (isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />) : null}
        </ExpandIcon>
        <FolderIcon>{isExpanded ? <FolderOpen size={18} /> : <Folder size={18} />}</FolderIcon>
        <CategoryInfo>
          <CategoryName>{category.name}</CategoryName>
          {category.description && <CategoryDescription>{category.description}</CategoryDescription>}
        </CategoryInfo>
        <CategoryMeta>
          {category.defaultQueue && <QueueBadge>Queue: {category.defaultQueue.name}</QueueBadge>}
          <Badge variant={category.isActive ? "success" : "error"} size="sm">
            {category.isActive ? "Active" : "Inactive"}
          </Badge>
          <ActionsCell>
            <IconButton title="Edit">
              <Edit size={14} />
            </IconButton>
            <IconButton variant="danger" title="Delete" onClick={(e) => { e.stopPropagation(); onDelete(category.id); }}>
              <Trash2 size={14} />
            </IconButton>
          </ActionsCell>
        </CategoryMeta>
      </TreeItem>
      {hasChildren && isExpanded && category.children.map((child) => (
        <CategoryTreeItem
          key={child.id}
          category={child}
          level={level + 1}
          expandedIds={expandedIds}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      ))}
    </>
  );
};

const CategoryManagement = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    parentId: "",
    defaultQueueId: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const { tree, categories, isLoading } = useSelector((state) => state.categories);
  const { queues } = useSelector((state) => state.queues);

  useEffect(() => {
    dispatch(fetchCategoryTree());
    dispatch(fetchCategories({ pageSize: 100 }));
    dispatch(fetchQueues({ pageSize: 100 }));
  }, [dispatch]);

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
    try {
      await dispatch(deleteCategory(id));
      dispatch(fetchCategoryTree());
      dispatch(showSuccessToast("Category deleted"));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) return;

    setIsSubmitting(true);
    try {
      await dispatch(createCategory({
        ...formData,
        parentId: formData.parentId || null,
        defaultQueueId: formData.defaultQueueId || null,
      }));
      dispatch(fetchCategoryTree());
      dispatch(showSuccessToast("Category created"));
      setIsCreateModalOpen(false);
      setFormData({ name: "", description: "", parentId: "", defaultQueueId: "" });
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const queueOptions = [
    { value: "", label: "No default queue" },
    ...queues.map((q) => ({ value: q.id, label: q.name })),
  ];

  const parentOptions = [
    { value: "", label: "Root category" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>Category Management</PageTitle>
          <PageSubtitle>Organize case types and routing</PageSubtitle>
        </PageHeaderContent>
        <Button leftIcon={<Plus size={18} />} onClick={() => setIsCreateModalOpen(true)}>
          Add Category
        </Button>
      </PageHeader>

      {isLoading ? (
        <SkeletonLoader rows={5} />
      ) : tree.length === 0 ? (
        <EmptyState>
          No categories found. Create your first category to get started.
        </EmptyState>
      ) : (
        <TreeContainer>
          {tree.map((category) => (
            <CategoryTreeItem
              key={category.id}
              category={category}
              level={0}
              expandedIds={expandedIds}
              onToggle={toggleExpanded}
              onDelete={handleDelete}
            />
          ))}
        </TreeContainer>
      )}

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Category"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-category-form" isLoading={isSubmitting}>
              Create Category
            </Button>
          </>
        }
      >
        <Form id="create-category-form" onSubmit={handleSubmit}>
          <Input
            label="Category Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <FormField>
            <Label>Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </FormField>
          <Select
            label="Parent Category"
            options={parentOptions}
            value={formData.parentId}
            onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
          />
          <Select
            label="Default Queue"
            options={queueOptions}
            value={formData.defaultQueueId}
            onChange={(e) => setFormData({ ...formData, defaultQueueId: e.target.value })}
          />
        </Form>
      </Modal>
    </>
  );
};

export default CategoryManagement;
