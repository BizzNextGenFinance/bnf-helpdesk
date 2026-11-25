import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";
import { Plus, Search, Edit, Trash2, UserCheck, UserX, Mail } from "lucide-react";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import Select from "../../common/components/Select";
import Modal from "../../common/components/Modal";
import { Table, Pagination } from "../../common/components/Table";
import Badge from "../../common/components/Badge";
import Avatar from "../../common/components/Avatar";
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
  FlexRow,
} from "../../common/components/global-styled-components";
import {
  fetchUsers,
  createUser,
  activateUser,
  deactivateUser,
  deleteUser,
  resendInvitation,
} from "../../common/redux/actions/userActions";
import { showSuccessToast, showErrorToast } from "../../common/redux/actions/uiActions";
import { ROLE_COLORS, STATUS_COLORS } from "../../common/constants";
import { capitalizeFirst, formatStatus } from "../../common/utils/helpers";

const UserCell = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const UserInfo = styled.div``;

const UserName = styled.div`
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

const UserEmail = styled.div`
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const roleOptions = [
  { value: "", label: "All Roles" },
  { value: "ADMIN", label: "Admin" },
  { value: "SUPERVISOR", label: "Supervisor" },
  { value: "GRO", label: "GRO" },
  { value: "AGENT", label: "Agent" },
];

const statusOptions = [
  { value: "", label: "All Status" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "PENDING_INVITATION", label: "Pending Invitation" },
];

const roleFormOptions = [
  { value: "AGENT", label: "Agent" },
  { value: "SUPERVISOR", label: "Supervisor" },
  { value: "GRO", label: "GRO" },
  { value: "ADMIN", label: "Admin" },
];

const UserManagement = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "AGENT",
    mobile: "",
    employeeId: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const { users, pagination, isLoading } = useSelector((state) => state.users);

  useEffect(() => {
    dispatch(
      fetchUsers({
        page,
        pageSize: 10,
        search: search || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      })
    );
  }, [dispatch, page, search, roleFilter, statusFilter]);

  const validate = () => {
    const errors = {};
    if (!formData.firstName) errors.firstName = "First name is required";
    if (!formData.lastName) errors.lastName = "Last name is required";
    if (!formData.email) errors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email = "Invalid email";
    if (!formData.employeeId) errors.employeeId = "Employee ID is required";
    if (!formData.role) errors.role = "Role is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await dispatch(createUser(formData));
      dispatch(showSuccessToast("User created", "An invitation email has been sent to set their password."));
      setIsCreateModalOpen(false);
      resetForm();
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to create user"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      role: "AGENT",
      mobile: "",
      employeeId: "",
    });
    setFormErrors({});
  };

  const handleActivate = async (id) => {
    try {
      await dispatch(activateUser(id));
      dispatch(showSuccessToast("User activated"));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await dispatch(deactivateUser(id));
      dispatch(showSuccessToast("User deactivated"));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      await dispatch(deleteUser(id));
      dispatch(showSuccessToast("User deleted"));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  const handleResendInvitation = async (id) => {
    try {
      await dispatch(resendInvitation(id));
      dispatch(showSuccessToast("Invitation sent", "A new invitation email has been sent."));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to resend invitation"));
    }
  };

  const columns = [
    {
      key: "user",
      header: "User",
      render: (user) => (
        <UserCell>
          <Avatar name={user.name} size="sm" />
          <UserInfo>
            <UserName>{user.name}</UserName>
            <UserEmail>{user.email}</UserEmail>
          </UserInfo>
        </UserCell>
      ),
    },
    {
      key: "role",
      header: "Role",
      width: "120px",
      render: (user) => (
        <Badge variant={ROLE_COLORS[user.role] || "default"}>
          {capitalizeFirst(user.role)}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "140px",
      render: (user) => (
        <Badge variant={STATUS_COLORS[user.status] || "default"} dot>
          {formatStatus(user.status)}
        </Badge>
      ),
    },
    {
      key: "department",
      header: "Department",
      width: "150px",
      render: (user) => user.department || "-",
    },
    {
      key: "actions",
      header: "",
      width: "150px",
      render: (user) => {
        const status = user.status?.toUpperCase();
        const isPendingInvitation = status === "PENDING_INVITATION";
        const isActive = status === "ACTIVE";

        return (
          <ActionsCell>
            {!isPendingInvitation && (
              <IconButton title="Edit">
                <Edit size={16} />
              </IconButton>
            )}
            {isPendingInvitation ? (
              <IconButton title="Resend Invitation" onClick={() => handleResendInvitation(user.id)}>
                <Mail size={16} />
              </IconButton>
            ) : isActive ? (
              <IconButton title="Deactivate" onClick={() => handleDeactivate(user.id)}>
                <UserX size={16} />
              </IconButton>
            ) : (
              <IconButton title="Activate" onClick={() => handleActivate(user.id)}>
                <UserCheck size={16} />
              </IconButton>
            )}
            <IconButton variant="danger" title="Delete" onClick={() => handleDelete(user.id)}>
              <Trash2 size={16} />
            </IconButton>
          </ActionsCell>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>User Management</PageTitle>
          <PageSubtitle>Manage staff accounts and access permissions</PageSubtitle>
        </PageHeaderContent>
        <Button leftIcon={<Plus size={18} />} onClick={() => setIsCreateModalOpen(true)}>
          Add User
        </Button>
      </PageHeader>

      <Toolbar>
        <SearchInputWrapper>
          <Input
            placeholder="Search users..."
            leftIcon={<Search size={18} />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </SearchInputWrapper>
        <FilterWrapper>
          <Select
            options={roleOptions}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          />
        </FilterWrapper>
        <FilterWrapper>
          <Select
            options={statusOptions}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </FilterWrapper>
      </Toolbar>

      <TableContainer>
        {isLoading ? (
          <SkeletonLoader rows={5} showAvatar />
        ) : (
          <Table columns={columns} data={users} keyExtractor={(user) => user.id} />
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
        onClose={() => {
          setIsCreateModalOpen(false);
          resetForm();
        }}
        title="Create New User"
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setIsCreateModalOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" form="create-user-form" isLoading={isSubmitting}>
              Create User
            </Button>
          </>
        }
      >
        <Form id="create-user-form" onSubmit={handleSubmit}>
          <FormRow>
            <Input
              label="First Name"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              error={formErrors.firstName}
            />
            <Input
              label="Last Name"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              error={formErrors.lastName}
            />
          </FormRow>
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            error={formErrors.email}
            helperText="An invitation email will be sent to this address"
          />
          <FormRow>
            <Input
              label="Employee ID"
              value={formData.employeeId}
              onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
              error={formErrors.employeeId}
            />
            <Select
              label="Role"
              options={roleFormOptions}
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              error={formErrors.role}
            />
          </FormRow>
          <Input
            label="Mobile (optional)"
            value={formData.mobile}
            onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
          />
        </Form>
      </Modal>
    </>
  );
};

export default UserManagement;
