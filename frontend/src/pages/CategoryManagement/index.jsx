import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";
import { Plus, ChevronRight, ChevronDown, Edit, Trash2, Folder, FolderOpen, Users, X } from "lucide-react";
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
import CategoryService from "../../services/category.service";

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
  background: ${({ $isSelected }) => ($isSelected ? "var(--Color-Row-Selected)" : "transparent")};

  &:hover {
    background: ${({ $isSelected }) => ($isSelected ? "var(--Color-Row-Selected)" : "var(--Color-Row-Hover)")};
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

const AgentsBadge = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Primary);
  background: var(--Color-Background-Hover);
  padding: var(--Space-1) var(--Space-2);
  border-radius: var(--Radius-SM);
  cursor: pointer;

  &:hover {
    background: var(--Color-Action-Primary);
    color: white;
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 48px;
  color: var(--Color-Text-Subtle);
`;

const ContentLayout = styled.div`
  display: grid;
  grid-template-columns: ${({ $hasPanel }) => ($hasPanel ? "1fr 400px" : "1fr")};
  gap: var(--Space-4);
`;

const DetailPanel = styled.div`
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-XL);
  padding: var(--Space-4);
`;

const PanelHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--Space-4);
  padding-bottom: var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const PanelTitle = styled.h3`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

const MemberList = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
`;

const MemberItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--Space-2) var(--Space-3);
  background: var(--Color-Background-Hover);
  border-radius: var(--Radius-MD);
`;

const MemberInfo = styled.div`
  display: flex;
  flex-direction: column;
`;

const MemberName = styled.span`
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

const MemberEmail = styled.span`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const AddMemberSection = styled.div`
  margin-top: var(--Space-4);
  padding-top: var(--Space-3);
  border-top: 1px solid var(--Color-Border-Default);
`;

const AddMemberRow = styled.div`
  display: flex;
  gap: var(--Space-2);
  align-items: flex-end;
`;

const EmptyMembers = styled.div`
  text-align: center;
  padding: var(--Space-4);
  color: var(--Color-Text-Subtle);
`;

const CategoryTreeItem = ({ category, level, expandedIds, onToggle, onDelete, onSelectCategory, selectedId, memberCounts }) => {
  const hasChildren = category.children && category.children.length > 0;
  const isExpanded = expandedIds.has(category.id);
  const isParent = level === 0; // Parent categories are at level 0 in the tree
  const memberCount = memberCounts[category.id] || 0;

  return (
    <>
      <TreeItem
        level={level}
        $isSelected={selectedId === category.id}
        onClick={() => isParent && onSelectCategory(category)}
      >
        <ExpandIcon onClick={(e) => { e.stopPropagation(); hasChildren && onToggle(category.id); }}>
          {hasChildren ? (isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />) : null}
        </ExpandIcon>
        <FolderIcon>{isExpanded ? <FolderOpen size={18} /> : <Folder size={18} />}</FolderIcon>
        <CategoryInfo>
          <CategoryName>{category.name}</CategoryName>
          {category.description && <CategoryDescription>{category.description}</CategoryDescription>}
        </CategoryInfo>
        <CategoryMeta>
          {isParent && (
            <AgentsBadge onClick={(e) => { e.stopPropagation(); onSelectCategory(category); }}>
              <Users size={14} />
              {memberCount} agent{memberCount !== 1 ? "s" : ""}
            </AgentsBadge>
          )}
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
          onSelectCategory={onSelectCategory}
          selectedId={selectedId}
          memberCounts={memberCounts}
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
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [members, setMembers] = useState([]);
  const [availableAgents, setAvailableAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [memberCounts, setMemberCounts] = useState({});

  const dispatch = useDispatch();
  const { tree, categories, isLoading } = useSelector((state) => state.categories);
  const { queues } = useSelector((state) => state.queues);

  useEffect(() => {
    dispatch(fetchCategoryTree());
    dispatch(fetchCategories({ pageSize: 100 }));
    dispatch(fetchQueues({ pageSize: 100 }));
  }, [dispatch]);

  // Load member counts for all parent categories (top-level tree items)
  useEffect(() => {
    const loadMemberCounts = async () => {
      const counts = {};
      // Top-level items in tree are parent categories
      for (const cat of tree) {
        try {
          const response = await CategoryService.getMembers(cat.id);
          // Axios response: response.data = { success, data: [...members...] }
          counts[cat.id] = response.data?.data?.length || 0;
        } catch {
          counts[cat.id] = 0;
        }
      }
      setMemberCounts(counts);
    };
    if (tree.length > 0) {
      loadMemberCounts();
    }
  }, [tree]);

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
      if (selectedCategory?.id === id) {
        setSelectedCategory(null);
      }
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

  const handleSelectCategory = async (category) => {
    if (selectedCategory?.id === category.id) {
      setSelectedCategory(null);
      return;
    }
    setSelectedCategory(category);
    setIsLoadingMembers(true);
    try {
      const [membersRes, agentsRes] = await Promise.all([
        CategoryService.getMembers(category.id),
        CategoryService.getAvailableAgents(category.id),
      ]);
      // Axios response: res.data = { success, data: [...] }
      setMembers(membersRes.data?.data || []);
      setAvailableAgents(agentsRes.data?.data || []);
    } catch (error) {
      dispatch(showErrorToast("Error", "Failed to load category members"));
    } finally {
      setIsLoadingMembers(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedAgentId || !selectedCategory) return;
    try {
      await CategoryService.addMember(selectedCategory.id, selectedAgentId);
      dispatch(showSuccessToast("Agent added to category"));
      // Refresh members
      const [membersRes, agentsRes] = await Promise.all([
        CategoryService.getMembers(selectedCategory.id),
        CategoryService.getAvailableAgents(selectedCategory.id),
      ]);
      setMembers(membersRes.data?.data || []);
      setAvailableAgents(agentsRes.data?.data || []);
      setSelectedAgentId("");
      // Update member count
      setMemberCounts((prev) => ({ ...prev, [selectedCategory.id]: membersRes.data?.data?.length || 0 }));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to add agent"));
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!selectedCategory) return;
    if (!confirm("Remove this agent from the category?")) return;
    try {
      await CategoryService.removeMember(selectedCategory.id, userId);
      dispatch(showSuccessToast("Agent removed from category"));
      // Refresh members
      const [membersRes, agentsRes] = await Promise.all([
        CategoryService.getMembers(selectedCategory.id),
        CategoryService.getAvailableAgents(selectedCategory.id),
      ]);
      setMembers(membersRes.data?.data || []);
      setAvailableAgents(agentsRes.data?.data || []);
      // Update member count
      setMemberCounts((prev) => ({ ...prev, [selectedCategory.id]: membersRes.data?.data?.length || 0 }));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to remove agent"));
    }
  };

  const queueOptions = [
    { value: "", label: "No default queue" },
    ...queues.map((q) => ({ value: q.id, label: q.name })),
  ];

  const parentOptions = [
    { value: "", label: "Root category" },
    ...categories.filter((c) => c.parentId === null).map((c) => ({ value: c.id, label: c.name })),
  ];

  const agentOptions = [
    { value: "", label: "Select an agent" },
    ...availableAgents.map((a) => ({ value: a.id, label: `${a.firstName} ${a.lastName} (${a.email})` })),
  ];

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>Category Management</PageTitle>
          <PageSubtitle>Organize case types and assign agents</PageSubtitle>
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
        <ContentLayout $hasPanel={selectedCategory !== null}>
          <TreeContainer>
            {tree.map((category) => (
              <CategoryTreeItem
                key={category.id}
                category={category}
                level={0}
                expandedIds={expandedIds}
                onToggle={toggleExpanded}
                onDelete={handleDelete}
                onSelectCategory={handleSelectCategory}
                selectedId={selectedCategory?.id}
                memberCounts={memberCounts}
              />
            ))}
          </TreeContainer>

          {selectedCategory && (
            <DetailPanel>
              <PanelHeader>
                <PanelTitle>{selectedCategory.name}</PanelTitle>
                <IconButton onClick={() => setSelectedCategory(null)}>
                  <X size={18} />
                </IconButton>
              </PanelHeader>

              <Label>Assigned Agents</Label>
              {isLoadingMembers ? (
                <SkeletonLoader rows={3} />
              ) : members.length === 0 ? (
                <EmptyMembers>No agents assigned to this category yet.</EmptyMembers>
              ) : (
                <MemberList>
                  {members.map((member) => (
                    <MemberItem key={member.id}>
                      <MemberInfo>
                        <MemberName>{member.user?.firstName || ""} {member.user?.lastName || ""}</MemberName>
                        <MemberEmail>{member.user?.email || ""}</MemberEmail>
                      </MemberInfo>
                      <IconButton
                        variant="danger"
                        title="Remove"
                        onClick={() => handleRemoveMember(member.userId)}
                      >
                        <X size={14} />
                      </IconButton>
                    </MemberItem>
                  ))}
                </MemberList>
              )}

              <AddMemberSection>
                <Label>Add Agent</Label>
                <AddMemberRow>
                  <div style={{ flex: 1 }}>
                    <Select
                      options={agentOptions}
                      value={selectedAgentId}
                      onChange={(e) => setSelectedAgentId(e.target.value)}
                    />
                  </div>
                  <Button
                    onClick={handleAddMember}
                    disabled={!selectedAgentId}
                    size="sm"
                  >
                    Add
                  </Button>
                </AddMemberRow>
              </AddMemberSection>
            </DetailPanel>
          )}
        </ContentLayout>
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
            label="Default Queue (Legacy)"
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
