import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";
import { Plus, Edit, Trash2, Clock, AlertTriangle } from "lucide-react";
import Button from "../../common/components/Button";
import Select from "../../common/components/Select";
import Input from "../../common/components/Input";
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
  FilterWrapper,
  TableContainer,
  ActionsCell,
  IconButton,
  Form,
  FormRow,
  CheckboxLabel,
} from "../../common/components/global-styled-components";
import { fetchSlaConfigs, createSlaConfig, deleteSlaConfig } from "../../common/redux/actions/slaActions";
import { fetchCategories } from "../../common/redux/actions/categoryActions";
import { showSuccessToast, showErrorToast } from "../../common/redux/actions/uiActions";
import { formatTime } from "../../common/utils/helpers";

const TimeCell = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-Base);
`;

const DisabledText = styled.div`
  color: var(--Color-Text-Subtle);
`;

const priorityOptions = [
  { value: "", label: "All Priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const priorityFormOptions = priorityOptions.slice(1);

const priorityVariant = {
  low: "default",
  medium: "info",
  high: "warning",
  urgent: "error",
};

const SlaConfiguration = () => {
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    categoryId: "",
    priority: "medium",
    responseTimeMinutes: 30,
    resolutionTimeMinutes: 240,
    escalationEnabled: false,
    escalationTimeMinutes: 60,
    escalationToRole: "supervisor",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const { configs, pagination, isLoading } = useSelector((state) => state.sla);
  const { categories } = useSelector((state) => state.categories);

  useEffect(() => {
    dispatch(fetchSlaConfigs({
      page,
      pageSize: 10,
      categoryId: categoryFilter || undefined,
      priority: priorityFilter || undefined,
    }));
    dispatch(fetchCategories({ pageSize: 100 }));
  }, [dispatch, page, categoryFilter, priorityFilter]);

  const handleDelete = async (id) => {
    if (!confirm("Delete this SLA rule?")) return;
    try {
      await dispatch(deleteSlaConfig(id));
      dispatch(showSuccessToast("SLA rule deleted"));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.categoryId) return;

    setIsSubmitting(true);
    try {
      await dispatch(createSlaConfig(formData));
      dispatch(showSuccessToast("SLA rule created"));
      setIsCreateModalOpen(false);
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

  const categoryFormOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  const columns = [
    {
      key: "category",
      header: "Category",
      render: (sla) => sla.category?.name || "-",
    },
    {
      key: "priority",
      header: "Priority",
      width: "100px",
      render: (sla) => (
        <Badge variant={priorityVariant[sla.priority]}>
          {sla.priority.charAt(0).toUpperCase() + sla.priority.slice(1)}
        </Badge>
      ),
    },
    {
      key: "responseTime",
      header: "Response Time",
      width: "140px",
      render: (sla) => (
        <TimeCell>
          <Clock size={14} />
          {formatTime(sla.responseTimeMinutes)}
        </TimeCell>
      ),
    },
    {
      key: "resolutionTime",
      header: "Resolution Time",
      width: "140px",
      render: (sla) => (
        <TimeCell>
          <Clock size={14} />
          {formatTime(sla.resolutionTimeMinutes)}
        </TimeCell>
      ),
    },
    {
      key: "escalation",
      header: "Escalation",
      width: "150px",
      render: (sla) =>
        sla.escalationEnabled ? (
          <TimeCell>
            <AlertTriangle size={14} />
            {formatTime(sla.escalationTimeMinutes)} → {sla.escalationToRole}
          </TimeCell>
        ) : (
          <DisabledText>Disabled</DisabledText>
        ),
    },
    {
      key: "status",
      header: "Status",
      width: "100px",
      render: (sla) => (
        <Badge variant={sla.isActive ? "success" : "error"} dot>
          {sla.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      width: "80px",
      render: (sla) => (
        <ActionsCell>
          <IconButton title="Edit">
            <Edit size={16} />
          </IconButton>
          <IconButton variant="danger" title="Delete" onClick={() => handleDelete(sla.id)}>
            <Trash2 size={16} />
          </IconButton>
        </ActionsCell>
      ),
    },
  ];

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>SLA Configuration</PageTitle>
          <PageSubtitle>Define response and resolution time targets</PageSubtitle>
        </PageHeaderContent>
        <Button leftIcon={<Plus size={18} />} onClick={() => setIsCreateModalOpen(true)}>
          Add SLA Rule
        </Button>
      </PageHeader>

      <Toolbar>
        <FilterWrapper>
          <Select options={categoryOptions} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} />
        </FilterWrapper>
        <FilterWrapper>
          <Select options={priorityOptions} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} />
        </FilterWrapper>
      </Toolbar>

      <TableContainer>
        {isLoading ? (
          <SkeletonLoader rows={5} />
        ) : (
          <Table columns={columns} data={configs} keyExtractor={(sla) => sla.id} />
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
        title="Create SLA Rule"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-sla-form" isLoading={isSubmitting}>Create Rule</Button>
          </>
        }
      >
        <Form id="create-sla-form" onSubmit={handleSubmit}>
          <Select
            label="Category"
            options={categoryFormOptions}
            value={formData.categoryId}
            onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
          />
          <Select
            label="Priority"
            options={priorityFormOptions}
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
          />
          <FormRow>
            <Input
              label="Response Time (minutes)"
              type="number"
              min={1}
              value={formData.responseTimeMinutes}
              onChange={(e) => setFormData({ ...formData, responseTimeMinutes: parseInt(e.target.value) })}
            />
            <Input
              label="Resolution Time (minutes)"
              type="number"
              min={1}
              value={formData.resolutionTimeMinutes}
              onChange={(e) => setFormData({ ...formData, resolutionTimeMinutes: parseInt(e.target.value) })}
            />
          </FormRow>
          <CheckboxLabel>
            <input
              type="checkbox"
              checked={formData.escalationEnabled}
              onChange={(e) => setFormData({ ...formData, escalationEnabled: e.target.checked })}
            />
            Enable escalation
          </CheckboxLabel>
          {formData.escalationEnabled && (
            <FormRow>
              <Input
                label="Escalation After (minutes)"
                type="number"
                min={1}
                value={formData.escalationTimeMinutes}
                onChange={(e) => setFormData({ ...formData, escalationTimeMinutes: parseInt(e.target.value) })}
              />
              <Select
                label="Escalate To"
                options={[
                  { value: "supervisor", label: "Supervisor" },
                  { value: "gro", label: "GRO" },
                  { value: "admin", label: "Admin" },
                ]}
                value={formData.escalationToRole}
                onChange={(e) => setFormData({ ...formData, escalationToRole: e.target.value })}
              />
            </FormRow>
          )}
        </Form>
      </Modal>
    </>
  );
};

export default SlaConfiguration;
