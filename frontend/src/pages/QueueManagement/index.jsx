import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";
import { Plus, Search, Edit, Trash2, Users, Settings } from "lucide-react";
import Button from "../../common/components/Button";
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
  SearchInputWrapper,
  TableContainer,
  ActionsCell,
  IconButton,
  Form,
  FormRow,
  FormField,
  Label,
  Textarea,
  CheckboxLabel,
} from "../../common/components/global-styled-components";
import {
  fetchQueues,
  createQueue,
  activateQueue,
  deactivateQueue,
  deleteQueue,
} from "../../common/redux/actions/queueActions";
import { showSuccessToast, showErrorToast } from "../../common/redux/actions/uiActions";

const QueueNameCell = styled.div``;

const QueueName = styled.div`
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

const QueueDescription = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StatCell = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Subtle);
`;

const QueueManagement = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    priority: 5,
    autoAssign: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const { queues, pagination, isLoading } = useSelector((state) => state.queues);

  useEffect(() => {
    dispatch(fetchQueues({ page, pageSize: 10, search: search || undefined }));
  }, [dispatch, page, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) return;

    setIsSubmitting(true);
    try {
      await dispatch(createQueue(formData));
      dispatch(showSuccessToast("Queue created", "The queue has been created successfully."));
      setIsCreateModalOpen(false);
      setFormData({ name: "", description: "", priority: 5, autoAssign: true });
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to create queue"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this queue?")) return;
    try {
      await dispatch(deleteQueue(id));
      dispatch(showSuccessToast("Queue deleted"));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const handleToggleStatus = async (queue) => {
    try {
      if (queue.isActive) {
        await dispatch(deactivateQueue(queue.id));
        dispatch(showSuccessToast("Queue deactivated"));
      } else {
        await dispatch(activateQueue(queue.id));
        dispatch(showSuccessToast("Queue activated"));
      }
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const columns = [ // here can we declare the columns outside the component to avoid re-creation on every render, and pass the handlers as props if needed
    {
      key: "name",
      header: "Queue",
      render: (queue) => (
        <QueueNameCell>
          <QueueName>{queue.name}</QueueName>
          {queue.description && <QueueDescription>{queue.description}</QueueDescription>}
        </QueueNameCell>
      ),
    },
    {
      key: "members",
      header: "Members",
      width: "100px",
      render: (queue) => (
        <StatCell>
          <Users size={14} />
          {queue.memberCount || 0}
        </StatCell>
      ),
    },
    {
      key: "activeCases",
      header: "Active Cases",
      width: "120px",
      render: (queue) => queue.activeCaseCount || 0,
    },
    {
      key: "priority",
      header: "Priority",
      width: "100px",
      render: (queue) => queue.priority,
    },
    {
      key: "autoAssign",
      header: "Auto Assign",
      width: "120px",
      render: (queue) => (
        <Badge variant={queue.autoAssign ? "success" : "default"}>
          {queue.autoAssign ? "Enabled" : "Disabled"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "100px",
      render: (queue) => (
        <Badge variant={queue.isActive ? "success" : "error"} dot>
          {queue.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      width: "100px",
      render: (queue) => (
        <ActionsCell>
          <IconButton title="Edit">
            <Edit size={16} />
          </IconButton>
          <IconButton title="Toggle Status" onClick={() => handleToggleStatus(queue)}>
            <Settings size={16} />
          </IconButton>
          <IconButton variant="danger" title="Delete" onClick={() => handleDelete(queue.id)}>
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
          <PageTitle>Queue Management</PageTitle>
          <PageSubtitle>Configure case routing queues</PageSubtitle>
        </PageHeaderContent>
        <Button leftIcon={<Plus size={18} />} onClick={() => setIsCreateModalOpen(true)}>
          Create Queue
        </Button>
      </PageHeader>

      <Toolbar>
        <SearchInputWrapper>
          <Input
            placeholder="Search queues..."
            leftIcon={<Search size={18} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </SearchInputWrapper>
      </Toolbar>

      <TableContainer>
        {isLoading ? (
          <SkeletonLoader rows={5} />
        ) : (
          <Table columns={columns} data={queues} keyExtractor={(queue) => queue.id} />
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
        title="Create New Queue"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-queue-form" isLoading={isSubmitting}>
              Create Queue
            </Button>
          </>
        }
      >
        <Form id="create-queue-form" onSubmit={handleSubmit}>
          <Input
            label="Queue Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <FormField>
            <Label>Description</Label>
            <Textarea
              placeholder="Describe the purpose of this queue..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </FormField>
          <FormRow>
            <Input
              label="Priority (1-10)"
              type="number"
              min={1}
              max={10}
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
            />
            <FormField>
              <Label>Auto Assign</Label>
              <CheckboxLabel>
                <input
                  type="checkbox"
                  checked={formData.autoAssign}
                  onChange={(e) => setFormData({ ...formData, autoAssign: e.target.checked })}
                />
                Enable automatic assignment
              </CheckboxLabel>
            </FormField>
          </FormRow>
        </Form>
      </Modal>
    </>
  );
};

export default QueueManagement;
