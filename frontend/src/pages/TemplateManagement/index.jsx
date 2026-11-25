import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";
import { Plus, Search, Edit, Trash2, Copy, Eye } from "lucide-react";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import Select from "../../common/components/Select";
import Modal from "../../common/components/Modal";
import { Table, Pagination } from "../../common/components/Table";
import Badge from "../../common/components/Badge";
import { SkeletonLoader } from "../../common/components/Skeleton";
import {
  PageHeader,
  PageHeaderContent,
  PageTitle,
  PageSubtitle,
  Toolbar,
  SearchInputWrapper,
  FilterWrapper,
  TableContainer,
  ActionsCell,
  IconButton,
  Form,
  FormRow,
  FormField,
  Label,
  Textarea,
  HelperText,
} from "../../common/components/global-styled-components";
import { fetchTemplates, createTemplate, deleteTemplate } from "../../common/redux/actions/templateActions";
import { fetchCategories } from "../../common/redux/actions/categoryActions";
import { showSuccessToast, showErrorToast } from "../../common/redux/actions/uiActions";

const TemplateCell = styled.div``;

const TemplateName = styled.div`
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

const TemplatePreview = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const PreviewContainer = styled.div`
  padding: var(--Space-4);
  background: var(--Color-Background-Root);
  border-radius: var(--Radius-LG);
  font-size: var(--Font-Size-Base);
  line-height: 1.6;
  white-space: pre-wrap;
`;

const TemplateManagement = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    content: "",
    categoryId: "",
    language: "en",
    tags: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const { templates, pagination, isLoading } = useSelector((state) => state.templates);
  const { categories } = useSelector((state) => state.categories);

  useEffect(() => {
    dispatch(fetchTemplates({
      page,
      pageSize: 10,
      search: search || undefined,
      categoryId: categoryFilter || undefined,
    }));
    dispatch(fetchCategories({ pageSize: 100 }));
  }, [dispatch, page, search, categoryFilter]);

  const handleCopyContent = (content) => {
    navigator.clipboard.writeText(content);
    dispatch(showSuccessToast("Copied", "Template content copied to clipboard"));
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this template?")) return;
    try {
      await dispatch(deleteTemplate(id));
      dispatch(showSuccessToast("Template deleted"));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.content) return;

    setIsSubmitting(true);
    try {
      await dispatch(createTemplate({
        ...formData,
        categoryId: formData.categoryId || null,
        tags: formData.tags ? formData.tags.split(",").map((t) => t.trim()) : [],
      }));
      dispatch(showSuccessToast("Template created"));
      setIsCreateModalOpen(false);
      setFormData({ name: "", content: "", categoryId: "", language: "en", tags: "" });
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const categoryOptions = [
    { value: "", label: "All Categories" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const categoryFormOptions = [
    { value: "", label: "No category" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const columns = [
    {
      key: "template",
      header: "Template",
      render: (template) => (
        <TemplateCell>
          <TemplateName>{template.name}</TemplateName>
          <TemplatePreview>{template.content}</TemplatePreview>
        </TemplateCell>
      ),
    },
    {
      key: "category",
      header: "Category",
      width: "150px",
      render: (template) => template.category?.name || "-",
    },
    {
      key: "language",
      header: "Language",
      width: "100px",
      render: (template) => (
        <Badge variant="default">{template.language?.toUpperCase() || "EN"}</Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "100px",
      render: (template) => (
        <Badge variant={template.isActive ? "success" : "error"} dot>
          {template.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      width: "120px",
      render: (template) => (
        <ActionsCell>
          <IconButton title="Preview" onClick={() => setPreviewTemplate(template)}>
            <Eye size={14} />
          </IconButton>
          <IconButton title="Copy" onClick={() => handleCopyContent(template.content)}>
            <Copy size={14} />
          </IconButton>
          <IconButton title="Edit">
            <Edit size={14} />
          </IconButton>
          <IconButton variant="danger" title="Delete" onClick={() => handleDelete(template.id)}>
            <Trash2 size={14} />
          </IconButton>
        </ActionsCell>
      ),
    },
  ];

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>Response Templates</PageTitle>
          <PageSubtitle>Manage canned responses for common queries</PageSubtitle>
        </PageHeaderContent>
        <Button leftIcon={<Plus size={18} />} onClick={() => setIsCreateModalOpen(true)}>
          Add Template
        </Button>
      </PageHeader>

      <Toolbar>
        <SearchInputWrapper>
          <Input
            placeholder="Search templates..."
            leftIcon={<Search size={18} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </SearchInputWrapper>
        <FilterWrapper>
          <Select options={categoryOptions} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} />
        </FilterWrapper>
      </Toolbar>

      <TableContainer>
        {isLoading ? (
          <SkeletonLoader rows={5} />
        ) : (
          <Table columns={columns} data={templates} keyExtractor={(t) => t.id} />
        )}
      </TableContainer>

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          page={page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Response Template"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-template-form" isLoading={isSubmitting}>Create Template</Button>
          </>
        }
      >
        <Form id="create-template-form" onSubmit={handleSubmit}>
          <Input
            label="Template Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <FormRow>
            <Select
              label="Category"
              options={categoryFormOptions}
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
            />
            <Select
              label="Language"
              options={[
                { value: "en", label: "English" },
                { value: "hi", label: "Hindi" },
              ]}
              value={formData.language}
              onChange={(e) => setFormData({ ...formData, language: e.target.value })}
            />
          </FormRow>
          <FormField>
            <Label>Content</Label>
            <Textarea
              placeholder="Enter template content..."
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            />
            <HelperText>Use variables like {"{{customer_name}}"}, {"{{case_number}}"} for dynamic content</HelperText>
          </FormField>
          <Input
            label="Tags"
            placeholder="Enter tags separated by commas"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          />
        </Form>
      </Modal>

      <Modal
        isOpen={!!previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate?.name || "Template Preview"}
        size="md"
      >
        <PreviewContainer>{previewTemplate?.content}</PreviewContainer>
      </Modal>
    </>
  );
};

export default TemplateManagement;
