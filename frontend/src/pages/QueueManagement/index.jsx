import { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import styled from "styled-components";
import {
  Plus,
  Search,
  Edit,
  Users,
  Tag,
  CheckCircle,
  XCircle,
  X,
  ChevronRight,
  Inbox,
} from "lucide-react";
import Button from "../../common/components/Button";
import Input from "../../common/components/Input";
import Modal from "../../common/components/Modal";
import Badge from "../../common/components/Badge";
import { SkeletonLoader } from "../../common/components/Skeleton";
import {
  PageHeader,
  PageHeaderContent,
  PageTitle,
  PageSubtitle,
  Form,
  FormField,
  Label,
  Textarea,
  CheckboxLabel,
} from "../../common/components/global-styled-components";
import {
  fetchQueues,
  createQueue,
  updateQueue,
  activateQueue,
  deactivateQueue,
} from "../../common/redux/actions/queueActions";
import { showSuccessToast, showErrorToast } from "../../common/redux/actions/uiActions";
import QueueService from "../../services/queue.service";
import { CategoryService } from "../../services/category.service";
import { UserService } from "../../services/user.service";

// ───────────── Layout ─────────────

const PageLayout = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
`;

const ContentArea = styled.div`
  display: flex;
  gap: var(--Space-4);
  flex: 1;
  min-height: 0;
  margin-top: var(--Space-4);
`;

const LeftPanel = styled.div`
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Border-Radius-MD);
  background: var(--Color-Background-Default);
  overflow: hidden;
`;

const LeftPanelHeader = styled.div`
  padding: var(--Space-3) var(--Space-4);
  border-bottom: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Subtle);
`;

const SearchWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

const QueueList = styled.div`
  flex: 1;
  overflow-y: auto;
`;

const QueueListItem = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-3) var(--Space-4);
  border: none;
  border-bottom: 1px solid var(--Color-Border-Default);
  background: ${({ $selected }) =>
    $selected ? "var(--Color-Action-Primary-Light)" : "transparent"};
  cursor: pointer;
  text-align: left;
  transition: background 0.15s;

  &:hover {
    background: ${({ $selected }) =>
      $selected
        ? "var(--Color-Action-Primary-Light)"
        : "var(--Color-Background-Hover)"};
  }

  &:last-child {
    border-bottom: none;
  }
`;

const QueueItemLeft = styled.div`
  flex: 1;
  min-width: 0;
`;

const QueueItemName = styled.div`
  font-weight: var(--Font-Weight-Medium);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Bold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const QueueItemMeta = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  margin-top: var(--Space-1);
`;

const MetaChip = styled.span`
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: var(--Font-Size-XS);
  color: var(--Color-Text-Subtle);
`;

// ───────────── Right Panel ─────────────

const RightPanel = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Border-Radius-MD);
  background: var(--Color-Background-Default);
  overflow: hidden;
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--Space-3);
  color: var(--Color-Text-Subtle);
  font-size: var(--Font-Size-SM);
`;

const DetailHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-4) var(--Space-5);
  border-bottom: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Subtle);
  flex-shrink: 0;
`;

const DetailHeaderLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-1);
`;

const DetailTitle = styled.h2`
  font-size: var(--Font-Size-LG);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0;
`;

const DetailSubtitle = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
`;

const DetailHeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const DetailBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: var(--Space-5);
  display: flex;
  flex-direction: column;
  gap: var(--Space-5);
`;

// ───────────── Section (Categories / Members) ─────────────

const Section = styled.div``;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--Space-3);
`;

const SectionTitle = styled.h3`
  font-size: var(--Font-Size-Base);
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Bold);
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const SectionCount = styled.span`
  font-size: var(--Font-Size-XS);
  font-weight: var(--Font-Weight-Regular);
  color: var(--Color-Text-Subtle);
  background: var(--Color-Background-Hover);
  border: 1px solid var(--Color-Border-Default);
  border-radius: 100px;
  padding: 1px 8px;
`;

const ItemGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--Space-2);
`;

const RemovableTag = styled.div`
  display: inline-flex;
  align-items: center;
  gap: var(--Space-1);
  padding: var(--Space-1) var(--Space-2) var(--Space-1) var(--Space-3);
  border-radius: 100px;
  font-size: var(--Font-Size-SM);
  background: var(--Color-Background-Hover);
  border: 1px solid var(--Color-Border-Default);
  color: var(--Color-Text-Default);
`;

const RemoveBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 50%;
  color: var(--Color-Text-Subtle);
  padding: 0;
  flex-shrink: 0;

  &:hover {
    background: var(--Color-Border-Default);
    color: var(--Color-Text-Bold);
  }
`;

const MemberItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-2) var(--Space-3);
  border-radius: var(--Border-Radius-SM);
  border: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Subtle);
`;

const MemberInfo = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-2);
`;

const MemberName = styled.span`
  font-size: var(--Font-Size-SM);
  font-weight: var(--Font-Weight-Medium);
  color: var(--Color-Text-Bold);
`;

// ───────────── Selection Dropdown (Add Category / Member) ─────────────

const DropdownOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 10;
`;

const DropdownContainer = styled.div`
  position: relative;
  display: inline-block;
`;

const DropdownMenu = styled.div`
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 11;
  min-width: 260px;
  max-width: 320px;
  background: var(--Color-Background-Default);
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Border-Radius-MD);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  overflow: hidden;
`;

const DropdownSearch = styled.div`
  padding: var(--Space-2) var(--Space-3);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const DropdownSearchInput = styled.input`
  width: 100%;
  border: none;
  outline: none;
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
  background: transparent;

  &::placeholder {
    color: var(--Color-Text-Subtle);
  }
`;

const DropdownList = styled.div`
  max-height: 200px;
  overflow-y: auto;
`;

const DropdownItem = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  padding: var(--Space-2) var(--Space-3);
  border: none;
  background: none;
  cursor: pointer;
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Default);
  text-align: left;
  gap: var(--Space-2);

  &:hover {
    background: var(--Color-Background-Hover);
  }
`;

const DropdownEmpty = styled.div`
  padding: var(--Space-3);
  font-size: var(--Font-Size-SM);
  color: var(--Color-Text-Subtle);
  text-align: center;
`;

// ───────────── Component ─────────────

const QueueManagement = () => {
  const dispatch = useDispatch();
  const { queues, isLoading } = useSelector((state) => state.queues);

  const [search, setSearch] = useState("");
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [queueDetails, setQueueDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ code: "", name: "", description: "", isGroQueue: false });
  const [editForm, setEditForm] = useState({ name: "", description: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Category add dropdown
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [catSearch, setCatSearch] = useState("");
  const [allCategories, setAllCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);

  // Member add dropdown
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [allUsers, setAllUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const filteredQueues = (queues || []).filter((q) =>
    !search || q.name.toLowerCase().includes(search.toLowerCase()) || q.code?.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    dispatch(fetchQueues({ pageSize: 100 }));
  }, [dispatch]);

  const loadQueueDetails = useCallback(async (id) => {
    setDetailLoading(true);
    try {
      const res = await QueueService.getById(id);
      setQueueDetails(res.data?.data || res.data);
    } catch {
      dispatch(showErrorToast("Error", "Failed to load queue details"));
    } finally {
      setDetailLoading(false);
    }
  }, [dispatch]);

  const handleSelectQueue = (queue) => {
    setSelectedQueueId(queue.id);
    loadQueueDetails(queue.id);
    setCatDropdownOpen(false);
    setMemberDropdownOpen(false);
  };

  const refreshDetails = () => {
    if (selectedQueueId) loadQueueDetails(selectedQueueId);
    dispatch(fetchQueues({ pageSize: 100 }));
  };

  // ── Create Queue ──

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.code || !createForm.name) return;
    setIsSubmitting(true);
    try {
      await dispatch(createQueue(createForm));
      dispatch(showSuccessToast("Queue created", "The queue has been created successfully."));
      setIsCreateModalOpen(false);
      setCreateForm({ code: "", name: "", description: "", isGroQueue: false });
      dispatch(fetchQueues({ pageSize: 100 }));
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to create queue"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Edit Queue ──

  const openEditModal = () => {
    if (!queueDetails) return;
    setEditForm({ name: queueDetails.name, description: queueDetails.description || "" });
    setIsEditModalOpen(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name) return;
    setIsSubmitting(true);
    try {
      await dispatch(updateQueue(selectedQueueId, editForm));
      dispatch(showSuccessToast("Queue updated"));
      setIsEditModalOpen(false);
      refreshDetails();
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to update queue"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Toggle Status ──

  const handleToggleStatus = async () => {
    if (!queueDetails) return;
    try {
      if (queueDetails.isActive) {
        await dispatch(deactivateQueue(queueDetails.id));
        dispatch(showSuccessToast("Queue deactivated"));
      } else {
        await dispatch(activateQueue(queueDetails.id));
        dispatch(showSuccessToast("Queue activated"));
      }
      refreshDetails();
    } catch (error) {
      dispatch(showErrorToast("Error", error.message));
    }
  };

  // ── Category Management ──

  const openCatDropdown = async () => {
    setCatSearch("");
    setCatDropdownOpen(true);
    if (allCategories.length === 0) {
      setCatLoading(true);
      try {
        const res = await CategoryService.getAll({ pageSize: 200, isActive: true });
        setAllCategories(res.data?.data || []);
      } catch {
        dispatch(showErrorToast("Error", "Failed to load categories"));
      } finally {
        setCatLoading(false);
      }
    }
  };

  const availableCategories = allCategories.filter(
    (c) => !queueDetails?.categories?.some((qc) => qc.id === c.id) &&
      (!catSearch || c.name.toLowerCase().includes(catSearch.toLowerCase()))
  );

  const handleAssignCategory = async (categoryId) => {
    setCatDropdownOpen(false);
    try {
      await QueueService.assignCategory(selectedQueueId, categoryId);
      dispatch(showSuccessToast("Category assigned"));
      refreshDetails();
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to assign category"));
    }
  };

  const handleRemoveCategory = async (categoryId) => {
    try {
      await QueueService.removeCategory(selectedQueueId, categoryId);
      dispatch(showSuccessToast("Category removed"));
      refreshDetails();
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to remove category"));
    }
  };

  // ── Member Management ──

  const openMemberDropdown = async () => {
    setMemberSearch("");
    setMemberDropdownOpen(true);
    if (allUsers.length === 0) {
      setUsersLoading(true);
      try {
        const res = await UserService.getAll({ pageSize: 200 });
        const users = res.data?.data || [];
        setAllUsers(users.filter((u) => u.role === "AGENT" || u.role === "SUPERVISOR"));
      } catch {
        dispatch(showErrorToast("Error", "Failed to load users"));
      } finally {
        setUsersLoading(false);
      }
    }
  };

  const availableMembers = allUsers.filter(
    (u) => !queueDetails?.members?.some((m) => m.id === u.id) &&
      (!memberSearch ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(memberSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(memberSearch.toLowerCase()))
  );

  const handleAddMember = async (userId) => {
    setMemberDropdownOpen(false);
    try {
      await QueueService.addMember(selectedQueueId, userId);
      dispatch(showSuccessToast("Member added"));
      refreshDetails();
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to add member"));
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      await QueueService.removeMember(selectedQueueId, userId);
      dispatch(showSuccessToast("Member removed"));
      refreshDetails();
    } catch (error) {
      dispatch(showErrorToast("Error", error.message || "Failed to remove member"));
    }
  };

  return (
    <PageLayout>
      <PageHeader>
        <PageHeaderContent>
          <PageTitle>Queue Management</PageTitle>
          <PageSubtitle>Configure case routing queues and assign agents</PageSubtitle>
        </PageHeaderContent>
        <Button leftIcon={<Plus size={18} />} onClick={() => setIsCreateModalOpen(true)}>
          New Queue
        </Button>
      </PageHeader>

      <ContentArea>
        {/* Left Panel */}
        <LeftPanel>
          <LeftPanelHeader>
            <SearchWrapper>
              <Input
                placeholder="Search queues..."
                leftIcon={<Search size={16} />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                size="sm"
              />
            </SearchWrapper>
          </LeftPanelHeader>

          <QueueList>
            {isLoading ? (
              <div style={{ padding: "var(--Space-3)" }}>
                <SkeletonLoader rows={5} />
              </div>
            ) : filteredQueues.length === 0 ? (
              <DropdownEmpty style={{ padding: "var(--Space-5)" }}>No queues found</DropdownEmpty>
            ) : (
              filteredQueues.map((queue) => (
                <QueueListItem
                  key={queue.id}
                  $selected={queue.id === selectedQueueId}
                  onClick={() => handleSelectQueue(queue)}
                >
                  <QueueItemLeft>
                    <QueueItemName>{queue.name}</QueueItemName>
                    <QueueItemMeta>
                      <MetaChip>
                        <Users size={11} />
                        {queue.memberCount ?? 0}
                      </MetaChip>
                      {queue.isGroQueue && (
                        <Badge variant="warning" size="sm">GRO</Badge>
                      )}
                      <Badge variant={queue.isActive ? "success" : "default"} size="sm" dot>
                        {queue.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </QueueItemMeta>
                  </QueueItemLeft>
                  <ChevronRight size={14} style={{ color: "var(--Color-Text-Subtle)", flexShrink: 0 }} />
                </QueueListItem>
              ))
            )}
          </QueueList>
        </LeftPanel>

        {/* Right Panel */}
        <RightPanel>
          {!selectedQueueId ? (
            <EmptyState>
              <Inbox size={40} style={{ opacity: 0.3 }} />
              <span>Select a queue to view details</span>
            </EmptyState>
          ) : detailLoading ? (
            <div style={{ padding: "var(--Space-5)" }}>
              <SkeletonLoader rows={6} />
            </div>
          ) : queueDetails ? (
            <>
              <DetailHeader>
                <DetailHeaderLeft>
                  <DetailTitle>{queueDetails.name}</DetailTitle>
                  <DetailSubtitle>
                    <span style={{ fontFamily: "monospace", fontSize: "var(--Font-Size-XS)", background: "var(--Color-Background-Hover)", padding: "1px 6px", borderRadius: "4px" }}>
                      {queueDetails.code}
                    </span>
                    {queueDetails.isGroQueue && <Badge variant="warning" size="sm">GRO Queue</Badge>}
                    <Badge variant={queueDetails.isActive ? "success" : "default"} size="sm" dot>
                      {queueDetails.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <span>
                      {queueDetails.stats?.openCases ?? 0} open cases
                    </span>
                  </DetailSubtitle>
                </DetailHeaderLeft>
                <DetailHeaderActions>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Edit size={14} />}
                    onClick={openEditModal}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={queueDetails.isActive ? <XCircle size={14} /> : <CheckCircle size={14} />}
                    onClick={handleToggleStatus}
                  >
                    {queueDetails.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </DetailHeaderActions>
              </DetailHeader>

              <DetailBody>
                {queueDetails.description && (
                  <p style={{ margin: 0, fontSize: "var(--Font-Size-SM)", color: "var(--Color-Text-Subtle)" }}>
                    {queueDetails.description}
                  </p>
                )}

                {/* Categories */}
                <Section>
                  <SectionHeader>
                    <SectionTitle>
                      <Tag size={15} />
                      Categories
                      <SectionCount>{queueDetails.categories?.length ?? 0}</SectionCount>
                    </SectionTitle>
                    <DropdownContainer>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Plus size={13} />}
                        onClick={openCatDropdown}
                      >
                        Add Category
                      </Button>
                      {catDropdownOpen && (
                        <>
                          <DropdownOverlay onClick={() => setCatDropdownOpen(false)} />
                          <DropdownMenu>
                            <DropdownSearch>
                              <DropdownSearchInput
                                placeholder="Search categories..."
                                value={catSearch}
                                onChange={(e) => setCatSearch(e.target.value)}
                                autoFocus
                              />
                            </DropdownSearch>
                            <DropdownList>
                              {catLoading ? (
                                <DropdownEmpty>Loading...</DropdownEmpty>
                              ) : availableCategories.length === 0 ? (
                                <DropdownEmpty>No categories available</DropdownEmpty>
                              ) : (
                                availableCategories.map((cat) => (
                                  <DropdownItem
                                    key={cat.id}
                                    onClick={() => handleAssignCategory(cat.id)}
                                  >
                                    {cat.name}
                                    {cat.code && (
                                      <span style={{ color: "var(--Color-Text-Subtle)", fontSize: "var(--Font-Size-XS)" }}>
                                        {cat.code}
                                      </span>
                                    )}
                                  </DropdownItem>
                                ))
                              )}
                            </DropdownList>
                          </DropdownMenu>
                        </>
                      )}
                    </DropdownContainer>
                  </SectionHeader>

                  {!queueDetails.categories?.length ? (
                    <p style={{ margin: 0, fontSize: "var(--Font-Size-SM)", color: "var(--Color-Text-Subtle)" }}>
                      No categories assigned. Add categories to route complaints to this queue.
                    </p>
                  ) : (
                    <ItemGrid>
                      {queueDetails.categories.map((cat) => (
                        <RemovableTag key={cat.id}>
                          {cat.name}
                          <RemoveBtn
                            title={`Remove ${cat.name}`}
                            onClick={() => handleRemoveCategory(cat.id)}
                          >
                            <X size={10} />
                          </RemoveBtn>
                        </RemovableTag>
                      ))}
                    </ItemGrid>
                  )}
                </Section>

                {/* Members */}
                <Section>
                  <SectionHeader>
                    <SectionTitle>
                      <Users size={15} />
                      Members
                      <SectionCount>{queueDetails.members?.length ?? 0}</SectionCount>
                    </SectionTitle>
                    <DropdownContainer>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Plus size={13} />}
                        onClick={openMemberDropdown}
                      >
                        Add Member
                      </Button>
                      {memberDropdownOpen && (
                        <>
                          <DropdownOverlay onClick={() => setMemberDropdownOpen(false)} />
                          <DropdownMenu>
                            <DropdownSearch>
                              <DropdownSearchInput
                                placeholder="Search agents..."
                                value={memberSearch}
                                onChange={(e) => setMemberSearch(e.target.value)}
                                autoFocus
                              />
                            </DropdownSearch>
                            <DropdownList>
                              {usersLoading ? (
                                <DropdownEmpty>Loading...</DropdownEmpty>
                              ) : availableMembers.length === 0 ? (
                                <DropdownEmpty>No agents available</DropdownEmpty>
                              ) : (
                                availableMembers.map((user) => (
                                  <DropdownItem
                                    key={user.id}
                                    onClick={() => handleAddMember(user.id)}
                                  >
                                    <div>
                                      <div style={{ fontWeight: "var(--Font-Weight-Medium)" }}>
                                        {user.firstName} {user.lastName}
                                      </div>
                                      <div style={{ fontSize: "var(--Font-Size-XS)", color: "var(--Color-Text-Subtle)" }}>
                                        {user.role} · {user.email}
                                      </div>
                                    </div>
                                  </DropdownItem>
                                ))
                              )}
                            </DropdownList>
                          </DropdownMenu>
                        </>
                      )}
                    </DropdownContainer>
                  </SectionHeader>

                  {!queueDetails.members?.length ? (
                    <p style={{ margin: 0, fontSize: "var(--Font-Size-SM)", color: "var(--Color-Text-Subtle)" }}>
                      No members assigned. Add agents or supervisors to handle cases in this queue.
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "var(--Space-2)" }}>
                      {queueDetails.members.map((member) => (
                        <MemberItem key={member.id}>
                          <MemberInfo>
                            <MemberName>{member.name}</MemberName>
                            <Badge variant="default" size="sm">{member.role}</Badge>
                            <span style={{ fontSize: "var(--Font-Size-XS)", color: "var(--Color-Text-Subtle)" }}>
                              {member.email}
                            </span>
                          </MemberInfo>
                          <RemoveBtn
                            title={`Remove ${member.name}`}
                            onClick={() => handleRemoveMember(member.id)}
                            style={{ width: "20px", height: "20px" }}
                          >
                            <X size={12} />
                          </RemoveBtn>
                        </MemberItem>
                      ))}
                    </div>
                  )}
                </Section>
              </DetailBody>
            </>
          ) : null}
        </RightPanel>
      </ContentArea>

      {/* Create Queue Modal */}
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
        <Form id="create-queue-form" onSubmit={handleCreate}>
          <Input
            label="Queue Code"
            placeholder="e.g. EMI_QUEUE"
            value={createForm.code}
            onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
            required
          />
          <Input
            label="Queue Name"
            placeholder="e.g. EMI & Payment Queue"
            value={createForm.name}
            onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            required
          />
          <FormField>
            <Label>Description</Label>
            <Textarea
              placeholder="Describe the purpose of this queue..."
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            />
          </FormField>
          <FormField>
            <CheckboxLabel>
              <input
                type="checkbox"
                checked={createForm.isGroQueue}
                onChange={(e) => setCreateForm({ ...createForm, isGroQueue: e.target.checked })}
              />
              Mark as GRO Queue (Grievance Redressal Officer escalations)
            </CheckboxLabel>
          </FormField>
        </Form>
      </Modal>

      {/* Edit Queue Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Queue"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-queue-form" isLoading={isSubmitting}>
              Save Changes
            </Button>
          </>
        }
      >
        <Form id="edit-queue-form" onSubmit={handleEdit}>
          <Input
            label="Queue Name"
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            required
          />
          <FormField>
            <Label>Description</Label>
            <Textarea
              placeholder="Describe the purpose of this queue..."
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
          </FormField>
        </Form>
      </Modal>
    </PageLayout>
  );
};

export default QueueManagement;
