'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Play,
  ShieldCheck,
  GitBranch,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Plus,
  RefreshCw,
  LogOut,
  User as UserIcon,
  FileText,
  Check,
  X,
  ExternalLink,
  Activity,
  Zap,
  Copy,
  Bell,
  UserCheck,
  Plane,
  Search,
  Sparkles,
  ChevronRight,
  Filter,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { PurchaseGuide } from './PurchaseGuide';
import styles from './landing.module.css';
import {
  api,
  ApiError,
  getApiDocsUrl,
  getApiHealthUrl,
  getStoredAuth,
  setStoredAuth,
} from '../lib/api';
import { CommandPalette } from '@/components/command/CommandPalette';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { useToast } from '@/components/ui/Toast';

import {
  AuthResponse,
  WorkflowDefinitionSummary,
  ApprovalRequestSummary,
  ApprovalRequestDetail,
  UserRole,
  WebhookSubscriptionSummary,
  WebhookDeliverySummary,
  QueueHealthStatus,
  TenantQueueHealthStatus,
  NotificationLogSummary,
  UserDelegationSummary,
  InputSchema,
} from '@flowgate/shared-types';

// =============================================================================
// DEMO PERSONAS CONFIGURATION (Instant 1-Click Launchpad)
// =============================================================================
const WireframeHero = dynamic(
  () => import('@/components/3d/WireframeHero').then((m) => m.WireframeHero),
  { ssr: false },
);
const headline = 'Every approval, in plain sight.';

function HeroArt() {
  const [reduced, setReduced] = useState(true);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return (
    <div className={styles.art}>
      {reduced ? (
        <div className={styles.still} role="img" aria-label="Example purchase approval workflow" />
      ) : (
        <>
          <div aria-hidden="true" className={styles.wire}>
            <WireframeHero paused={paused} />
          </div>
          <button aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? 'Resume motion' : 'Pause motion'}
          </button>
        </>
      )}
    </div>
  );
}

interface DemoPersona {
  id: string;
  name: string;
  email: string;
  tenantSlug: string;
  tenantName: string;
  role: UserRole;
  title: string;
  badge: string;
  badgeColor: string;
  avatar: string;
  gradient: string;
  borderHover: string;
  description: string;
  powers: string[];
}

const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'acme-admin',
    name: 'Alice Vance',
    email: 'admin@acme.com',
    tenantSlug: 'acme-corp',
    tenantName: 'Acme Corporation',
    role: 'TENANT_ADMIN',
    title: 'Acme Administrator',
    badge: 'TENANT_ADMIN',
    badgeColor: 'bg-surface text-fg-primary border border-line',
    avatar: 'AV',
    gradient: 'border border-line bg-raised',
    borderHover: 'hover:border-accent hover:bg-raised',
    description:
      'Full workspace authority, visual workflow designer, webhook manager, queue monitor',
    powers: [
      'Design & Publish DAGs',
      'Executive Final Approval',
      'Verify SHA-256 Ledger',
      'SSRF Webhooks',
    ],
  },
  {
    id: 'acme-cfo',
    name: 'Bob Finance',
    email: 'finance@acme.com',
    tenantSlug: 'acme-corp',
    tenantName: 'Acme Corporation',
    role: 'APPROVER',
    title: 'Chief Financial Officer',
    badge: 'APPROVER (DELEGATOR)',
    badgeColor: 'bg-surface text-fg-primary border border-line',
    avatar: 'BF',
    gradient: 'border border-line bg-raised',
    borderHover: 'hover:border-accent hover:bg-raised',
    description:
      'Executive capex reviewer with active Out-of-Office delegation delegated to Linda Legal',
    powers: ['Parallel Quorum 2-of-3 Vote', 'Out-of-Office Delegation', 'Budget Sign-off'],
  },
  {
    id: 'acme-legal',
    name: 'Linda Legal',
    email: 'legal@acme.com',
    tenantSlug: 'acme-corp',
    tenantName: 'Acme Corporation',
    role: 'APPROVER',
    title: 'General Counsel & Delegatee',
    badge: 'DELEGATEE / APPROVER',
    badgeColor: 'bg-surface text-fg-primary border border-line',
    avatar: 'LL',
    gradient: 'border border-line bg-raised',
    borderHover: 'hover:border-accent hover:bg-raised',
    description:
      'Acme legal counsel & active stand-in delegatee casting decisive votes on Bob’s behalf',
    powers: [
      'Cast Delegated Quorum Vote',
      'Export Compliance Sign-off',
      'Deciding Tie-breaker Vote',
    ],
  },
  {
    id: 'acme-engineer',
    name: 'Charlie Dev',
    email: 'engineer@acme.com',
    tenantSlug: 'acme-corp',
    tenantName: 'Acme Corporation',
    role: 'REQUESTER',
    title: 'Principal AI Engineer',
    badge: 'REQUESTER',
    badgeColor: 'bg-surface text-fg-primary border border-line',
    avatar: 'CD',
    gradient: 'border border-line bg-raised',
    borderHover: 'hover:border-accent hover:bg-raised',
    description:
      'Submits capex purchase requests with structured runtime condition parameters ($145k AI Cluster)',
    powers: [
      'Submit Structured DAG Requests',
      'Selective Fast-Forward Resubmit',
      'Cancel Submissions',
    ],
  },
  {
    id: 'globex-admin',
    name: 'David Mercer',
    email: 'admin@globex.com',
    tenantSlug: 'globex-ind',
    tenantName: 'Globex Industries',
    role: 'TENANT_ADMIN',
    title: 'Globex Administrator',
    badge: 'ISOLATED REALM',
    badgeColor: 'bg-surface text-accent border border-accent/40',
    avatar: 'DM',
    gradient: 'border border-accent/30 bg-raised',
    borderHover: 'hover:border-accent hover:bg-raised',
    description:
      'Demonstrates physical multi-tenant isolation — zero visibility into Acme workflows or data',
    powers: ['Tenant Boundary Isolation', 'Separate Workflow Catalog', 'Isolated Audit Ledger'],
  },
];

const DEFAULT_DEV_PASSWORD = process.env.NEXT_PUBLIC_DEV_PASSWORD || 'FlowGatePass123!';

export default function FlowGateApp() {
  // Auth state
  const [auth, setAuth] = useState<AuthResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginSlug, setLoginSlug] = useState('acme-corp');
  const [loginEmail, setLoginEmail] = useState('admin@acme.com');
  const [loginPassword, setLoginPassword] = useState(DEFAULT_DEV_PASSWORD);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);
  const [launchingPersonaId, setLaunchingPersonaId] = useState<string | null>(null);
  const [apiHealth, setApiHealth] = useState<'checking' | 'online' | 'degraded' | 'offline'>(
    'checking',
  );

  // App navigation
  const [activeTab, setActiveTab] = useState<'requests' | 'workflows' | 'delegations' | 'webhooks'>(
    'requests',
  );
  const [requestFilter, setRequestFilter] = useState<'pending_approval' | 'mine' | 'all'>(
    'pending_approval',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const { showToast } = useToast();

  // Data state
  const [requests, setRequests] = useState<ApprovalRequestSummary[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowDefinitionSummary[]>([]);
  const [delegations, setDelegations] = useState<UserDelegationSummary[]>([]);
  const [colleagues, setColleagues] = useState<
    Array<{ id: string; name: string; email: string; role: UserRole }>
  >([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Selected request detail modal (Quick View)
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedRequestDetail, setSelectedRequestDetail] = useState<ApprovalRequestDetail | null>(
    null,
  );
  const [actionComments, setActionComments] = useState('');
  const [isExecutingAction, setIsExecutingAction] = useState(false);

  // Create Request Modal & Dynamic DAG Parameters
  const [showCreateRequestModal, setShowCreateRequestModal] = useState(false);
  const [newRequestWorkflowId, setNewRequestWorkflowId] = useState('');
  const [newRequestTitle, setNewRequestTitle] = useState('');
  const [newRequestDesc, setNewRequestDesc] = useState('');
  const [newRequestData, setNewRequestData] = useState<Record<string, any>>({});

  // Delegations Modal & State
  const [showCreateDelegationModal, setShowCreateDelegationModal] = useState(false);
  const [newDelegateeId, setNewDelegateeId] = useState('');
  const [newDelegationWorkflowId, setNewDelegationWorkflowId] = useState('');
  const [newDelegationStartDate, setNewDelegationStartDate] = useState('');
  const [newDelegationEndDate, setNewDelegationEndDate] = useState('');
  const [newDelegationReason, setNewDelegationReason] = useState('');
  const [isSubmittingDelegation, setIsSubmittingDelegation] = useState(false);
  const [revokingDelegationId, setRevokingDelegationId] = useState<string | null>(null);

  // Audit chain verification status
  const [verifyingChain, setVerifyingChain] = useState(false);

  // Create Workflow Modal
  const [showCreateWorkflowModal, setShowCreateWorkflowModal] = useState(false);
  const [newWorkflowName, setNewWorkflowName] = useState('');
  const [newWorkflowDesc, setNewWorkflowDesc] = useState('');
  const [newWorkflowSteps, setNewWorkflowSteps] = useState<
    Array<{ stepOrder: number; name: string; assigneeType: 'ROLE'; role: UserRole }>
  >([
    { stepOrder: 1, name: 'Department Review', assigneeType: 'ROLE', role: 'APPROVER' },
    { stepOrder: 2, name: 'Executive Signoff', assigneeType: 'ROLE', role: 'TENANT_ADMIN' },
  ]);

  // Queue Health state
  const [queueHealth, setQueueHealth] = useState<QueueHealthStatus | null>(null);
  const [tenantQueueHealth, setTenantQueueHealth] = useState<TenantQueueHealthStatus | null>(null);
  const [showQueueModal, setShowQueueModal] = useState(false);

  // Webhooks state
  const [webhooks, setWebhooks] = useState<WebhookSubscriptionSummary[]>([]);
  const [selectedSubForDeliveries, setSelectedSubForDeliveries] =
    useState<WebhookSubscriptionSummary | null>(null);
  const [deliveries, setDeliveries] = useState<WebhookDeliverySummary[]>([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);
  const [showCreateWebhookModal, setShowCreateWebhookModal] = useState(false);
  const [newWebhookName, setNewWebhookName] = useState('');
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [newWebhookEvents, setNewWebhookEvents] = useState<string[]>([
    'request.created',
    'step.approved',
    'request.approved',
  ]);
  const [createdWebhookSecret, setCreatedWebhookSecret] = useState<{
    name: string;
    secret: string;
  } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [isSubmittingWebhook, setIsSubmittingWebhook] = useState(false);
  const [testingWebhookId, setTestingWebhookId] = useState<string | null>(null);
  const [retryingDeliveryId, setRetryingDeliveryId] = useState<string | null>(null);
  const [selectedDeliveryPayload, setSelectedDeliveryPayload] =
    useState<WebhookDeliverySummary | null>(null);

  // Notifications state
  const [notifications, setNotifications] = useState<NotificationLogSummary[]>([]);
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notifStats, setNotifStats] = useState<{
    sent: number;
    pending: number;
    failed: number;
    total: number;
  } | null>(null);

  // Load auth, ?tab= query param, and live API health on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (
        tabParam === 'requests' ||
        tabParam === 'workflows' ||
        tabParam === 'delegations' ||
        tabParam === 'webhooks'
      ) {
        setActiveTab(tabParam);
      }
    }

    // Check live backend health status
    fetch(getApiHealthUrl())
      .catch(() => fetch('/health'))
      .then(async (res) => {
        if (!res.ok) {
          setApiHealth('offline');
          return;
        }
        const data = await res.json().catch(() => null);
        if (data?.status === 'ok') {
          setApiHealth('online');
        } else {
          setApiHealth('degraded');
        }
      })
      .catch(() => setApiHealth('offline'));

    const saved = getStoredAuth();
    if (saved) {
      setAuth(saved);
      if (
        saved.tenant.slug === 'acme-corp' &&
        DEMO_PERSONAS.some((p) => p.email === saved.user.email)
      ) {
        if (saved.user.role === 'REQUESTER') setRequestFilter('mine');
        setGuidedId(sessionStorage.getItem('flowgate-demo-request'));
      }
      api.getProfile().catch((err: any) => {
        if (err instanceof ApiError && err.statusCode === 401) {
          setStoredAuth(null);
          setAuth(null);
          setLoginError('Your session has expired. Please sign in again.');
        }
      });
    }
    setAuthLoading(false);
  }, []);

  const [guidedId, setGuidedId] = useState<string | null>(null);
  const [guided, setGuided] = useState<ApprovalRequestDetail | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const loadNumber = React.useRef(0);
  useEffect(() => {
    if (authLoading) return;
    if (auth && guidedId) sessionStorage.setItem('flowgate-demo-request', guidedId);
    else sessionStorage.removeItem('flowgate-demo-request');
  }, [authLoading, auth, guidedId]);
  // Fetch data when tab or filter changes
  const fetchData = useCallback(async () => {
    if (!auth) return;
    const load = ++loadNumber.current;
    setDataLoading(true);
    setActionError(null);
    try {
      const isAdmin = auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'SUPER_ADMIN';
      const promises: Promise<any>[] = [
        api.getRequests({ filter: requestFilter, search: searchQuery || undefined, limit: 50 }),
        api.getWorkflows(),
        api.getDelegations().catch(() => []),
      ];
      if (isAdmin) {
        if (auth.user.role === 'SUPER_ADMIN') {
          promises.push(api.getQueueHealth().catch(() => null));
        } else {
          promises.push(api.getTenantQueueHealth().catch(() => null));
        }
        promises.push(api.getWebhooks().catch(() => []));
        promises.push(api.getNotificationStats().catch(() => null));
      }
      const [reqRes, wfRes, delegRes, qHealth, whList, nStats] = await Promise.all(promises);
      if (load !== loadNumber.current) return;
      setRequests(reqRes.data);
      if (guidedId && auth.tenant.slug === 'acme-corp') {
        const detail = await api.getRequest(guidedId).catch(() => null);
        if (load !== loadNumber.current) return;
        setGuided(detail?.requesterEmail === 'engineer@acme.com' ? detail : null);
      }
      setWorkflows(wfRes);
      if (delegRes) setDelegations(delegRes);
      if (isAdmin) {
        if (qHealth) {
          if (auth.user.role === 'SUPER_ADMIN') {
            setQueueHealth(qHealth);
          } else {
            setTenantQueueHealth(qHealth);
          }
        }
        if (whList) setWebhooks(whList);
        if (nStats) setNotifStats(nStats);
      }
      if (wfRes.length > 0 && !newRequestWorkflowId) {
        setNewRequestWorkflowId(wfRes[0].id);
      }
    } catch (err: any) {
      if (load !== loadNumber.current) return;
      if (err instanceof ApiError && err.statusCode === 401) {
        setStoredAuth(null);
        setAuth(null);
        setLoginError('Your session has expired. Please sign in again.');
        return;
      }
      setActionError(err.message || 'Failed to load data from server');
    } finally {
      if (load === loadNumber.current) setDataLoading(false);
    }
  }, [auth, requestFilter, searchQuery, newRequestWorkflowId, guidedId]);

  useEffect(() => {
    if (auth) {
      fetchData();
    }
  }, [auth, fetchData]);

  // Load eligible colleagues
  const fetchColleagues = useCallback(async () => {
    try {
      const list = await api.getEligibleColleagues();
      setColleagues(list);
      if (list.length > 0 && !newDelegateeId) {
        setNewDelegateeId(list[0].id);
      }
    } catch {
      // ignore
    }
  }, [newDelegateeId]);

  useEffect(() => {
    if (auth && (activeTab === 'delegations' || showCreateDelegationModal)) {
      fetchColleagues();
    }
  }, [auth, activeTab, showCreateDelegationModal, fetchColleagues]);

  // Load request details when selected
  useEffect(() => {
    if (!selectedRequestId) {
      setSelectedRequestDetail(null);
      return;
    }
    let isMounted = true;
    api
      .getRequest(selectedRequestId)
      .then((detail) => {
        if (isMounted) setSelectedRequestDetail(detail);
      })
      .catch((err) => {
        if (isMounted) setActionError(err.message);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedRequestId]);

  // Selected workflow & dynamic input schema
  const selectedWorkflow = workflows.find((w) => w.id === newRequestWorkflowId);
  const inputSchema: InputSchema | undefined =
    selectedWorkflow?.configuration?.inputSchema ||
    (selectedWorkflow?.configuration?.nodes?.find((n) => n.type === 'TRIGGER')?.config as any)
      ?.inputSchema;

  // Initialize or reset dynamic input fields when workflow changes
  useEffect(() => {
    if (inputSchema?.fields && inputSchema.fields.length > 0) {
      const defaults: Record<string, any> = {};
      for (const field of inputSchema.fields) {
        if (field.defaultValue !== undefined) {
          defaults[field.name] = field.defaultValue;
        } else if (field.type === 'NUMBER') {
          defaults[field.name] = field.minimum ?? 0;
        } else if (field.type === 'BOOLEAN') {
          defaults[field.name] = false;
        } else if (field.type === 'STRING') {
          defaults[field.name] =
            field.allowedValues && field.allowedValues.length > 0 ? field.allowedValues[0] : '';
        }
      }
      setNewRequestData(defaults);
    } else {
      setNewRequestData({});
    }
  }, [newRequestWorkflowId, workflows, inputSchema]);

  // ---------------------------------------------------------------------------
  // AUTH HANDLERS
  // ---------------------------------------------------------------------------
  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSubmittingLogin(true);
    setLoginError(null);
    try {
      const res = await api.login(loginSlug.trim(), loginEmail.trim(), loginPassword);
      setAuth(res);
      setActionSuccess(`Authenticated as ${res.user.name} (${res.tenant.name})`);
    } catch (err: any) {
      setLoginError(err.message || 'Invalid credentials or tenant not found.');
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  const handleLaunchPersona = async (persona: DemoPersona) => {
    setLaunchingPersonaId(persona.id);
    setLoginError(null);
    try {
      const res = await api.login(persona.tenantSlug, persona.email, DEFAULT_DEV_PASSWORD);
      ++loadNumber.current;
      setSelectedRequestId(null);
      setActionComments('');
      setSearchQuery('');
      setActiveTab('requests');
      setRequestFilter(persona.role === 'REQUESTER' ? 'mine' : 'pending_approval');
      setRequests([]);
      setDelegations([]);
      setWorkflows([]);
      setNewRequestWorkflowId('');
      setGuided(null);
      if (persona.tenantSlug !== auth?.tenant.slug) setGuidedId(null);
      setAuth(res);
      setActionSuccess(null);
      window.scrollTo(0, 0);
    } catch (err: any) {
      const message = err.message || 'Could not switch roles. Please try again.';
      if (auth) setActionError(message);
      else setLoginError(message);
    } finally {
      setLaunchingPersonaId(null);
    }
  };

  const handleLogout = () => {
    api.logout();
    ++loadNumber.current;
    setGuided(null);
    setGuidedId(null);
    setAuth(null);
    setSelectedRequestId(null);
    setSelectedRequestDetail(null);
  };

  // ---------------------------------------------------------------------------
  // WORKFLOW & APPROVAL ACTIONS
  // ---------------------------------------------------------------------------
  const handleAction = async (
    action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES',
    requestId?: string,
    stepId?: string,
  ) => {
    const targetId = requestId || selectedRequestId;
    if (!targetId) return;
    setIsExecutingAction(true);
    setActionError(null);
    try {
      const updated = await api.submitAction(
        targetId,
        action,
        requestId ? undefined : actionComments,
        stepId,
      );
      if (selectedRequestId === targetId) {
        setSelectedRequestDetail(updated);
      }
      setActionComments('');
      if (updated.id === guidedId) setGuided(updated);
      setActionSuccess(
        updated.status === 'APPROVED'
          ? 'Request approved.'
          : action === 'APPROVE'
            ? 'Decision recorded. More reviews are needed.'
            : 'Decision recorded.',
      );

      if (action === 'APPROVE') {
        showToast({
          title: 'Approval Recorded',
          description: `Your decision is in the request history.`,
          type: 'success',
        });
      }

      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to execute approval action');
    } finally {
      setIsExecutingAction(false);
    }
  };

  const handleVerifyAuditChain = async () => {
    setVerifyingChain(true);
    try {
      const result = await api.verifyAuditChain();

      (result.valid ? setActionSuccess : setActionError)(
        result.valid
          ? `Cryptographic Audit Chain verified: ${result.totalEntries} entries valid from genesis block.`
          : `Tampering detected at log ${result.brokenAtId ? `ID #${result.brokenAtId}` : result.details || 'block'}`,
      );
    } catch (err: any) {
      setActionError(err.message || 'Audit chain verification failed');
    } finally {
      setVerifyingChain(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequestWorkflowId || !newRequestTitle.trim()) return;
    setActionError(null);
    if (submitting) return;
    try {
      setSubmitting(true);
      const created = await api.createRequest({
        workflowDefinitionId: newRequestWorkflowId,
        title: newRequestTitle.trim(),
        description: newRequestDesc.trim() || undefined,
        requestData: Object.keys(newRequestData).length > 0 ? newRequestData : undefined,
      });
      const follow =
        auth?.tenant.slug === 'acme-corp' &&
        auth.user.email === 'engineer@acme.com' &&
        created.steps.some((step) => step.nodeId === 'node_parallel') &&
        created.steps.some((step) => step.nodeId === 'node_legal');
      setGuidedId(follow ? created.id : null);
      setGuided(follow ? created : null);
      setRequestFilter('mine');
      setSearchQuery('');
      window.scrollTo(0, 0);
      setShowCreateRequestModal(false);
      setNewRequestTitle('');
      setNewRequestDesc('');
      setNewRequestData({});
      setActionSuccess('Approval request submitted successfully');
      if (!follow && !guidedId && requestFilter === 'mine' && !searchQuery) void fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to create request');
    } finally {
      setSubmitting(false);
    }
  };

  const openCreateDelegation = () => {
    const now = new Date();
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const formatDt = (d: Date) => d.toISOString().slice(0, 16);
    setNewDelegationStartDate(formatDt(now));
    setNewDelegationEndDate(formatDt(nextWeek));
    setNewDelegationReason('');
    setNewDelegationWorkflowId('');
    setShowCreateDelegationModal(true);
    fetchColleagues();
  };

  const handleCreateDelegation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDelegateeId || !newDelegationStartDate || !newDelegationEndDate) {
      setActionError('Please select a colleague and specify start/end dates.');
      return;
    }
    setIsSubmittingDelegation(true);
    setActionError(null);
    try {
      await api.createDelegation({
        delegateeId: newDelegateeId,
        workflowDefinitionId: newDelegationWorkflowId || undefined,
        delegateRoles: true,
        startDate: new Date(newDelegationStartDate).toISOString(),
        endDate: new Date(newDelegationEndDate).toISOString(),
        reason: newDelegationReason.trim() || undefined,
      });
      setShowCreateDelegationModal(false);
      setActionSuccess('Out-of-office delegation authorized successfully');
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to create delegation');
    } finally {
      setIsSubmittingDelegation(false);
    }
  };

  const handleRevokeDelegation = async (id: string) => {
    setRevokingDelegationId(id);
    setActionError(null);
    try {
      await api.revokeDelegation(id);
      setActionSuccess('Delegation revoked successfully');
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to revoke delegation');
    } finally {
      setRevokingDelegationId(null);
    }
  };

  const handleCreateWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkflowName.trim()) return;
    setActionError(null);
    try {
      await api.createWorkflow({
        name: newWorkflowName.trim(),
        description: newWorkflowDesc.trim() || undefined,
        steps: newWorkflowSteps,
      });
      setShowCreateWorkflowModal(false);
      setNewWorkflowName('');
      setNewWorkflowDesc('');
      setActionSuccess('Workflow definition created successfully');
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to create workflow');
    }
  };

  const handleToggleWorkflow = async (id: string, currentStatus: string) => {
    try {
      if (currentStatus === 'ACTIVE') {
        await api.deactivateWorkflow(id);
        setActionSuccess('Workflow archived');
      } else {
        await api.activateWorkflow(id);
        setActionSuccess('Workflow activated');
      }
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to toggle workflow status');
    }
  };

  const handleDeactivateWorkflow = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to deactivate workflow "${name}"?`)) return;
    try {
      await api.deactivateWorkflow(id);
      setActionSuccess(`Workflow "${name}" deactivated successfully`);
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to deactivate workflow');
    }
  };

  const handleCloneDraft = async (id: string) => {
    try {
      const cloned = await api.cloneDraftWorkflow(id);
      setActionSuccess(`Created draft workflow "${cloned.name}" (v${cloned.version})`);
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to clone draft workflow');
    }
  };

  // Webhooks
  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWebhookName.trim() || !newWebhookUrl.trim()) return;
    setIsSubmittingWebhook(true);
    setActionError(null);
    try {
      const res = await api.createWebhook({
        name: newWebhookName.trim(),
        url: newWebhookUrl.trim(),
        eventTypes: newWebhookEvents,
      });
      setShowCreateWebhookModal(false);
      setCreatedWebhookSecret({ name: res.name, secret: res.secret || '' });
      setNewWebhookName('');
      setNewWebhookUrl('');
      setActionSuccess(`Webhook subscription "${res.name}" registered`);
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to create webhook');
    } finally {
      setIsSubmittingWebhook(false);
    }
  };

  const handleDeleteWebhook = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete webhook "${name}"?`)) return;
    try {
      await api.deleteWebhook(id);
      setActionSuccess(`Webhook "${name}" deleted`);
      fetchData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete webhook');
    }
  };

  const handleTestPing = async (id: string, name: string) => {
    setTestingWebhookId(id);
    setActionError(null);
    try {
      const res = await api.testPingWebhook(id);
      setActionSuccess(`Ping sent to "${name}": ${res.message || res.event}`);
      if (activeTab === 'webhooks') fetchDeliveries(id);
    } catch (err: any) {
      setActionError(err.message || 'Ping failed');
    } finally {
      setTestingWebhookId(null);
    }
  };

  const fetchDeliveries = async (subscriptionId?: string) => {
    setDeliveriesLoading(true);
    try {
      const res = await api.getWebhookDeliveries(subscriptionId, 1, 20);
      setDeliveries(res.data);
    } catch (err: any) {
      setActionError(err.message || 'Failed to load deliveries');
    } finally {
      setDeliveriesLoading(false);
    }
  };

  const handleRetryDelivery = async (deliveryId: string) => {
    setRetryingDeliveryId(deliveryId);
    try {
      await api.retryWebhookDelivery(deliveryId);
      setActionSuccess('Delivery retry scheduled');
      fetchDeliveries(selectedSubForDeliveries?.id);
    } catch (err: any) {
      setActionError(err.message || 'Retry failed');
    } finally {
      setRetryingDeliveryId(null);
    }
  };

  const handleOpenNotifications = async () => {
    setShowNotificationsDrawer(true);
    setNotificationsLoading(true);
    try {
      const res = await api.getNotifications(1, 20);
      setNotifications(res.data);
    } catch (err: any) {
      setActionError(err.message || 'Failed to load notifications');
    } finally {
      setNotificationsLoading(false);
    }
  };

  // Filtered requests computation
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        req.title.toLowerCase().includes(q) ||
        req.workflowName.toLowerCase().includes(q) ||
        req.requesterName.toLowerCase().includes(q)
      );
    });
  }, [requests, searchQuery]);

  // Active delegations detection
  const nowMs = Date.now();
  const activeOutgoingDelegation = auth
    ? delegations.find(
        (d) =>
          d.delegatorId === auth.user.id &&
          d.status === 'ACTIVE' &&
          new Date(d.startDate).getTime() <= nowMs &&
          new Date(d.endDate).getTime() >= nowMs,
      )
    : null;

  const activeIncomingDelegation = auth
    ? delegations.find(
        (d) =>
          d.delegateeId === auth.user.id &&
          d.status === 'ACTIVE' &&
          new Date(d.startDate).getTime() <= nowMs &&
          new Date(d.endDate).getTime() >= nowMs,
      )
    : null;

  const tour = React.useRef<HTMLDialogElement>(null);
  const signIn = React.useRef<HTMLDialogElement>(null);
  const player = React.useRef<HTMLVideoElement>(null);
  // Loading spinner during initial auth read
  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 space-y-4 bg-canvas text-ink">
        <div className="relative">
          <div className="h-12 w-12 border-2 border-accent border-t-transparent animate-spin" />
        </div>
        <p className="text-xs  text-fg-muted font-mono">[ Loading FlowGate… ]</p>
      </div>
    );
  }

  // ===========================================================================
  if (!auth) {
    return (
      <main className={styles.home}>
        <header>
          <strong>
            <GitBranch size={29} />
            FlowGate
          </strong>
          <nav aria-label="Main">
            <ThemeToggle />
            <a className={styles.source} href="https://github.com/kvijay5/FlowGate">
              GitHub <ExternalLink size={15} />
            </a>
            <button onClick={() => signIn.current?.showModal()}>Sign in</button>
          </nav>
        </header>
        <section className={styles.hero}>
          <div>
            <h1 aria-label={headline}>
              {headline.split(' ').map((word, i) => (
                <React.Fragment key={word}>
                  {i > 0 ? ' ' : null}
                  <span aria-hidden="true">
                    {Array.from(word, (letter, j) => (
                      <span key={j} style={{ animationDelay: i * 85 + j * 19 + 'ms' }}>
                        {letter}
                      </span>
                    ))}
                  </span>
                </React.Fragment>
              ))}
            </h1>
            <p>
              FlowGate routes requests to the right people. See who’s approved, who’s next and
              what’s holding up a decision.
            </p>
            <div className={styles.actions}>
              <a href="#demo">
                Try the demo <ArrowRight size={18} />
              </a>
              <button
                className={styles.preview}
                onClick={() => {
                  tour.current?.showModal();
                  void player.current?.play().catch(() => {});
                }}
              >
                <span>
                  <Play size={19} fill="currentColor" /> Watch the demo <time>1:12</time>
                </span>
              </button>
            </div>
          </div>
          <HeroArt />
        </section>
        <dialog
          ref={tour}
          aria-label="How to submit a purchase request"
          onClose={() => player.current?.pause()}
        >
          <button aria-label="Close video" onClick={() => tour.current?.close()}>
            <X />
          </button>
          <video
            aria-label="How to submit, approve and track a purchase request in FlowGate"
            ref={player}
            playsInline
            muted
            controls
            preload="none"
            poster="/tutorial-cover.jpg"
            src="/flowgate.mp4?v=72"
          />
          <details>
            <summary>How to submit and approve a request</summary>
            <ol className="mt-4 list-decimal space-y-2 pl-5">
              <li>
                Click <b>Try the demo</b> and choose <b>Charlie Dev</b>.
              </li>
              <li>
                Click <b>New Request</b> and select the workflow that starts with “Enterprise
                Capital Expenditure”.
              </li>
              <li>Enter “New servers for Engineering” and explain why you need four servers.</li>
              <li>
                Enter 145000 for the amount. For this example, choose Engineering and leave vendor
                risk at LOW.
              </li>
              <li>
                Click <b>Submit for Approval</b>. Look for the confirmation at the top of the
                dashboard.
              </li>
              <li>
                Open <b>My requests</b>. “In progress” means the purchase is still under review.
                This example needs two committee votes and approval from Legal.
              </li>
              <li>
                Choose <b>Switch to Alice</b>, then <b>Approve for committee</b> to cast the first
                vote.
              </li>
              <li>
                Choose <b>Switch to Linda</b>. Click <b>Approve for Legal</b>, then{' '}
                <b>Approve for committee</b> for the second vote.
              </li>
              <li>
                Choose <b>Switch back to Charlie</b>. Look for <b>Approved</b> in My requests.
              </li>
            </ol>
          </details>
        </dialog>
        <section id="demo" className={styles.demo}>
          <div>
            <h2>Choose a demo role</h2>
            <p>
              Start as Charlie to request a purchase. Switch to Alice and Linda to review it, then
              return to Charlie to see the decision.
            </p>
            <a href={getApiHealthUrl()}>Demo status · {apiHealth}</a>
          </div>
          <div>
            {loginError && <p role="alert">{loginError}</p>}
            {[...DEMO_PERSONAS]
              .sort((a, b) => Number(b.role === 'REQUESTER') - Number(a.role === 'REQUESTER'))
              .map((persona) => (
                <button
                  key={persona.id}
                  onClick={() => handleLaunchPersona(persona)}
                  disabled={!!launchingPersonaId || isSubmittingLogin}
                >
                  <span>{persona.avatar}</span>
                  <div>
                    <b>{persona.name}</b>
                    <small>
                      {persona.tenantName} ·{' '}
                      {persona.role === 'REQUESTER'
                        ? 'Submit requests'
                        : persona.role === 'APPROVER'
                          ? 'Review requests'
                          : 'Manage workflows'}
                    </small>
                  </div>
                  {launchingPersonaId === persona.id ? 'Opening…' : <ArrowRight size={18} />}
                </button>
              ))}
          </div>
        </section>
        <footer>
          <a href="https://github.com/kvijay5/FlowGate">
            GitHub <ExternalLink size={15} />
          </a>
          <a href={getApiDocsUrl()}>
            API documentation <ExternalLink size={15} />
          </a>
        </footer>
        <dialog ref={signIn} aria-label="Sign in">
          <button aria-label="Close sign in" onClick={() => signIn.current?.close()}>
            <X />
          </button>
          <form onSubmit={handleLogin}>
            <h2>Sign in</h2>
            <label>
              Workspace slug
              <input required value={loginSlug} onChange={(e) => setLoginSlug(e.target.value)} />
            </label>
            <label>
              Email
              <input
                type="email"
                autoComplete="username"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </label>
            {loginError && <p role="alert">{loginError}</p>}
            <button disabled={isSubmittingLogin || !!launchingPersonaId}>
              {isSubmittingLogin ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </dialog>
      </main>
    );
  }

  // AUTHENTICATED: BENTO COMMAND CENTER DASHBOARD
  // ===========================================================================
  return (
    <div className="min-h-screen text-fg-primary bg-canvas flex flex-col selection:bg-accent selection:text-white">
      {/* Workspace header */}
      <header className="border-b border-line bg-surface sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2">
          {/* Logo & Tenant Context */}
          <div className="flex items-center space-x-3 flex-shrink-0">
            <div className="h-8 w-8 rounded-lg border border-accent bg-accent text-white flex items-center justify-center">
              <GitBranch className="h-4 w-4" />
            </div>
            <div>
              <span className="font-sans font-bold text-sm text-fg-primary flex items-center space-x-2">
                <span>FlowGate</span>
                <span className="hidden md:inline px-1.5 py-0.2 rounded-lg text-[9px] font-mono font-bold bg-raised border border-line text-accent uppercase">
                  {auth.tenant.slug}
                </span>
              </span>
              <span className="text-[10px] font-mono text-fg-secondary block truncate uppercase">
                {auth.tenant.name}
              </span>
            </div>
          </div>

          {/* Right Action Icons & Profile */}
          <div className="flex items-center space-x-2 flex-shrink-0 font-mono">
            {/* Quick Links */}
            <a
              href="/workflows/templates"
              className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded-lg border border-line hover:border-accent text-xs  text-fg-secondary hover:text-fg-primary transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>Templates</span>
            </a>
            <a
              href="/insights"
              className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded-lg border border-line hover:border-accent text-xs  text-fg-secondary hover:text-fg-primary transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Insights</span>
            </a>

            {/* Command Palette Trigger */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:flex items-center gap-2 px-2 py-1 rounded-lg border border-line bg-surface hover:border-accent text-xs text-fg-secondary hover:text-fg-primary font-mono transition-colors"
              title="Open Command Palette (Cmd+K)"
            >
              <Search className="h-3 w-3 text-accent" />
              <span className="text-[10px]">⌘K</span>
            </button>

            {/* Dual Theme Toggle */}
            <ThemeToggle />

            {/* Notification Bell */}
            <button
              onClick={handleOpenNotifications}
              title="Recent Outbound Notifications"
              className="relative p-1.5 rounded-lg border border-line bg-surface hover:border-accent text-fg-secondary hover:text-fg-primary transition-colors"
            >
              <Bell className="h-3.5 w-3.5" />
              {notifStats && notifStats.total > 0 && (
                <span className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-accent text-white rounded-lg text-[8px] flex items-center justify-center font-bold">
                  {notifStats.sent > 9 ? '9+' : notifStats.sent}
                </span>
              )}
            </button>

            {/* User Profile Pill */}
            <div className="flex items-center space-x-2 pl-1 text-xs">
              <div className="text-right hidden sm:block">
                <span className="font-sans font-bold text-fg-primary block leading-tight text-xs">
                  {auth.user.name}
                </span>
                <span className="text-[9px] text-fg-tertiary font-mono">{auth.user.email}</span>
              </div>
              <span className="hidden md:inline px-1.5 py-0.5 rounded-lg font-mono font-bold text-[9px] uppercase bg-raised text-accent border border-line">
                {auth.user.role}
              </span>
            </div>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg border border-line bg-surface hover:border-danger hover:text-danger text-fg-tertiary transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1 space-y-6">
        {/* Global Notifications */}
        {actionError && (
          <div className="p-3 rounded-lg bg-danger/10 border border-danger text-danger text-xs font-mono flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 text-danger flex-shrink-0" />
              <span>{actionError}</span>
            </div>
            <button onClick={() => setActionError(null)} className="text-danger hover:opacity-75">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {actionSuccess && (
          <div
            role="status"
            className="p-3 rounded-lg bg-surface border border-emerald-600/40 text-fg-primary text-sm flex gap-2 items-center justify-between"
          >
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button
              aria-label="Dismiss confirmation"
              onClick={() => setActionSuccess(null)}
              className="text-emerald-500 hover:opacity-75"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Active Out-of-Office Delegation Notice Banners */}
        {activeOutgoingDelegation && (
          <div className="p-3.5 rounded-lg bg-surface border border-line text-fg-primary text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono">
            <div className="flex items-center space-x-3">
              <div className="h-7 w-7 rounded-lg border border-line bg-raised flex items-center justify-center flex-shrink-0 text-accent">
                <Plane className="h-3.5 w-3.5" />
              </div>
              <div>
                <strong className="text-fg-primary block font-sans  text-xs">
                  Out-of-office delegation active
                </strong>
                <span className="text-fg-secondary text-[11px]">
                  Sign-off authority delegated to{' '}
                  <strong className="text-accent">
                    {activeOutgoingDelegation.delegatee?.name ||
                      activeOutgoingDelegation.delegateeId}
                  </strong>{' '}
                  until {new Date(activeOutgoingDelegation.endDate).toLocaleDateString()}.
                </span>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('delegations')}
              className="px-2.5 py-1 rounded-lg bg-surface hover:bg-raised text-fg-primary border border-line text-xs  self-start sm:self-center transition-colors"
            >
              MANAGE DELEGATIONS
            </button>
          </div>
        )}

        {activeIncomingDelegation && (
          <div className="p-3.5 rounded-lg bg-surface border border-line text-fg-primary text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono">
            <div className="flex items-center space-x-3">
              <div className="h-7 w-7 rounded-lg border border-line bg-raised flex items-center justify-center flex-shrink-0 text-emerald-500">
                <UserCheck className="h-3.5 w-3.5" />
              </div>
              <div>
                <strong className="text-fg-primary block font-sans  text-xs">
                  You can also review for a colleague
                </strong>
                <span className="text-fg-secondary text-[11px]">
                  Acting on behalf of{' '}
                  <strong className="text-emerald-500">
                    {activeIncomingDelegation.delegator?.name ||
                      activeIncomingDelegation.delegatorId}
                  </strong>{' '}
                  until {new Date(activeIncomingDelegation.endDate).toLocaleDateString()}.
                </span>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('delegations')}
              className="px-2.5 py-1 rounded-lg bg-surface hover:bg-raised text-fg-primary border border-line text-xs  self-start sm:self-center transition-colors"
            >
              View delegation
            </button>
          </div>
        )}

        {/* =================================================================== */}
        {/* Workspace overview */}
        {/* =================================================================== */}
        <section className="relative w-full rounded-lg border border-line bg-surface overflow-hidden p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap justify-between gap-4 items-center">
            <h1 className="text-3xl font-semibold tracking-tight">Approval overview</h1>
            {DEMO_PERSONAS.some(
              (p) => p.email === auth.user.email && p.tenantSlug === auth.tenant.slug,
            ) && (
              <label className="text-sm flex flex-wrap gap-2 items-center">
                Switch demo role
                <select
                  className="bg-surface p-2 border border-line rounded-lg max-w-full"
                  disabled={!!launchingPersonaId || isExecutingAction}
                  value={auth.user.email}
                  onChange={(e) => {
                    const role = DEMO_PERSONAS.find((p) => p.email === e.target.value);
                    if (role) void handleLaunchPersona(role);
                  }}
                >
                  {DEMO_PERSONAS.map((p) => (
                    <option value={p.email} key={p.id}>
                      {p.name} ·{' '}
                      {p.role === 'REQUESTER'
                        ? 'Requester'
                        : p.role === 'APPROVER'
                          ? 'Reviewer'
                          : 'Admin'}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {activeTab === 'requests' && guided && guided.tenantId === auth.tenant.id ? (
            <PurchaseGuide
              request={guided}
              email={auth.user.email}
              busy={!!launchingPersonaId || isExecutingAction || dataLoading}
              inspect={() => setSelectedRequestId(guided.id)}
              approve={(id) => handleAction('APPROVE', guided.id, id)}
              switchRole={(email) => {
                const persona = DEMO_PERSONAS.find((p) => p.email === email);
                if (persona) void handleLaunchPersona(persona);
              }}
            />
          ) : (
            activeTab === 'requests' && (
              <p className="text-sm text-fg-secondary">
                {auth.user.role === 'REQUESTER'
                  ? 'Choose New Request to start. To follow the tutorial, use Enterprise Capital Expenditure and enter 145000 for the amount.'
                  : 'Open Needs review to find requests waiting for a decision. Select a request to read the details.'}
              </p>
            )
          )}
          <details>
            <summary className="text-sm font-medium cursor-pointer mb-3">
              Workspace overview
            </summary>
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Pending Approvals */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('requests');
                  setRequestFilter('pending_approval');
                }}
                className="text-left p-5 rounded-lg border border-line bg-surface/90 backdrop-blur-md cursor-pointer space-y-2.5 hover:border-accent transition-colors  group"
              >
                <div className="flex items-center justify-between ">
                  <span className="text-sm font-bold  text-fg-secondary">Awaiting review</span>
                  <div className="h-6 w-6 rounded-lg border border-line bg-raised flex items-center justify-center text-accent group-hover:scale-105 transition-transform">
                    <Clock className="h-3 w-3" />
                  </div>
                </div>
                <div className="flex items-baseline space-x-2 ">
                  <span className="text-3xl font-bold text-fg-primary">
                    {
                      requests.filter((r) => r.status === 'IN_PROGRESS' || r.status === 'PENDING')
                        .length
                    }
                  </span>
                  <span className="text-sm text-accent font-bold ">open</span>
                </div>
                <p className="text-sm text-fg-secondary line-clamp-1  ">View your review queue</p>
              </button>

              {/* Card 2: Workflows */}
              <button
                type="button"
                onClick={() => setActiveTab('workflows')}
                className="text-left p-5 rounded-lg border border-line bg-surface/90 backdrop-blur-md cursor-pointer space-y-2.5 hover:border-accent transition-colors  group"
              >
                <div className="flex items-center justify-between ">
                  <span className="text-sm font-bold  text-fg-secondary">Workflows</span>
                  <div className="h-6 w-6 rounded-lg border border-line bg-raised flex items-center justify-center text-accent group-hover:scale-105 transition-transform">
                    <GitBranch className="h-3 w-3" />
                  </div>
                </div>
                <div className="flex items-baseline space-x-2 ">
                  <span className="text-3xl font-bold text-fg-primary">{workflows.length}</span>
                  <span className="text-sm text-fg-secondary font-bold ">total</span>
                </div>
                <p className="text-sm text-fg-secondary line-clamp-1  ">Browse workflows</p>
              </button>

              {/* Card 3: Out-of-Office Delegations */}
              <button
                type="button"
                onClick={() => setActiveTab('delegations')}
                className="text-left p-5 rounded-lg border border-line bg-surface/90 backdrop-blur-md cursor-pointer space-y-2.5 hover:border-accent transition-colors  group"
              >
                <div className="flex items-center justify-between ">
                  <span className="text-sm font-bold  text-fg-secondary">Delegations</span>
                  <div className="h-6 w-6 rounded-lg border border-line bg-raised flex items-center justify-center text-accent group-hover:scale-105 transition-transform">
                    <UserCheck className="h-3 w-3" />
                  </div>
                </div>
                <div className="flex items-baseline space-x-2 ">
                  <span className="text-3xl font-bold text-fg-primary">
                    {delegations.filter((d) => d.status === 'ACTIVE').length}
                  </span>
                  <span className="text-sm text-fg-secondary font-bold ">active</span>
                </div>
                <p className="text-sm text-fg-secondary line-clamp-1  ">
                  {activeOutgoingDelegation ? 'Someone is covering for you' : 'Manage coverage'}
                </p>
              </button>

              {/* Card 4: SHA-256 Audit Ledger */}
              <button
                type="button"
                disabled={verifyingChain}
                onClick={handleVerifyAuditChain}
                className="text-left p-5 rounded-lg border border-line bg-surface/90 backdrop-blur-md cursor-pointer space-y-2.5 hover:border-accent transition-colors  group"
              >
                <div className="flex items-center justify-between ">
                  <span className="text-sm font-bold  text-fg-secondary">Audit history</span>
                  <div className="h-6 w-6 rounded-lg border border-line bg-raised flex items-center justify-center text-emerald-500 group-hover:scale-105 transition-transform">
                    <ShieldCheck className="h-3 w-3" />
                  </div>
                </div>
                <div className="flex items-baseline space-x-2 ">
                  <span className="text-lg font-bold text-fg-primary flex items-center space-x-1">
                    {verifyingChain ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                    ) : (
                      <span>Verify history</span>
                    )}
                  </span>
                  <span className="text-sm text-fg-tertiary">SHA-256</span>
                </div>
                <p className="text-sm text-fg-secondary line-clamp-1  ">Check for changes</p>
              </button>
            </div>
          </details>
        </section>

        {/* Tab Controls & Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-line font-mono">
          <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-surface border border-line text-xs ">
            <button
              onClick={() => setActiveTab('requests')}
              className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                activeTab === 'requests'
                  ? 'bg-accent text-white'
                  : 'text-fg-secondary hover:text-fg-primary hover:bg-raised'
              }`}
            >
              Requests ({requests.length})
            </button>
            <button
              onClick={() => setActiveTab('workflows')}
              className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                activeTab === 'workflows'
                  ? 'bg-accent text-white'
                  : 'text-fg-secondary hover:text-fg-primary hover:bg-raised'
              }`}
            >
              Workflows ({workflows.length})
            </button>
            <button
              onClick={() => setActiveTab('delegations')}
              className={`px-3 py-1 rounded-lg font-bold transition-colors flex items-center space-x-1.5 ${
                activeTab === 'delegations'
                  ? 'bg-accent text-white'
                  : 'text-fg-secondary hover:text-fg-primary hover:bg-raised'
              }`}
            >
              <UserCheck className="h-3 w-3" />
              <span>Delegations ({delegations.length})</span>
            </button>
            {(auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'SUPER_ADMIN') && (
              <button
                onClick={() => {
                  setActiveTab('webhooks');
                  fetchDeliveries();
                }}
                className={`px-3 py-1 rounded-lg font-bold transition-colors flex items-center space-x-1.5 ${
                  activeTab === 'webhooks'
                    ? 'bg-accent text-white'
                    : 'text-fg-secondary hover:text-fg-primary hover:bg-raised'
                }`}
              >
                <Zap className="h-3 w-3" />
                <span>Webhooks ({webhooks.length})</span>
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 font-mono">
            <button
              onClick={() => {
                fetchData();
                if (activeTab === 'webhooks') fetchDeliveries(selectedSubForDeliveries?.id);
              }}
              disabled={dataLoading || deliveriesLoading}
              className="p-1.5 rounded-lg border border-line bg-surface hover:border-accent text-fg-secondary hover:text-fg-primary text-xs flex items-center space-x-1 transition-colors  disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw
                className={`h-3 w-3 ${dataLoading || deliveriesLoading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {activeTab === 'requests' && (
              <button
                onClick={() => setShowCreateRequestModal(true)}
                className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-pressed text-white text-xs font-bold  flex items-center space-x-1 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Request</span>
              </button>
            )}

            {activeTab === 'workflows' &&
              (auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'MANAGER') && (
                <div className="flex items-center space-x-2">
                  <a
                    href="/workflows/new/builder"
                    className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-pressed text-white text-xs font-bold  flex items-center space-x-1 transition-colors"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    <span>Visual Workflow Builder</span>
                  </a>
                  <button
                    onClick={() => setShowCreateWorkflowModal(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-line bg-surface hover:border-accent text-fg-primary text-xs font-bold  flex items-center space-x-1 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Quick Workflow</span>
                  </button>
                </div>
              )}

            {activeTab === 'delegations' && (
              <button
                onClick={openCreateDelegation}
                className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-pressed text-white text-xs font-bold  flex items-center space-x-1 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Delegation</span>
              </button>
            )}

            {activeTab === 'webhooks' &&
              (auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'SUPER_ADMIN') && (
                <button
                  onClick={() => setShowCreateWebhookModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-pressed text-white text-xs font-bold  flex items-center space-x-1 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Webhook</span>
                </button>
              )}
          </div>
        </div>

        {/* =================================================================== */}
        {/* TAB 1: APPROVAL REQUESTS (BENTO VIEW) */}
        {/* =================================================================== */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            {/* Filter Sub-Tabs & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface border border-border-subtle text-xs font-mono">
                <button
                  onClick={() => setRequestFilter('pending_approval')}
                  className={`px-3 py-1.5 rounded-lg  text-[11px] font-semibold transition-all ${
                    requestFilter === 'pending_approval'
                      ? 'bg-amber-950/80 text-amber-300 border border-amber-700/80'
                      : 'text-fg-muted hover:text-ink'
                  }`}
                >
                  Needs review
                </button>
                <button
                  onClick={() => setRequestFilter('mine')}
                  className={`px-3 py-1.5 rounded-lg  text-[11px] font-semibold transition-all ${
                    requestFilter === 'mine'
                      ? 'bg-accent/20 text-accent-foreground border border-accent/40'
                      : 'text-fg-muted hover:text-ink'
                  }`}
                >
                  My requests
                </button>
                <button
                  onClick={() => setRequestFilter('all')}
                  className={`px-3 py-1.5 rounded-lg  text-[11px] font-semibold transition-all ${
                    requestFilter === 'all'
                      ? 'bg-canvas text-ink border border-border-subtle'
                      : 'text-fg-muted hover:text-ink'
                  }`}
                >
                  All requests
                </button>
              </div>

              {/* Search Box */}
              <div className="relative w-full sm:w-72">
                <Search className="h-4 w-4 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, user or ID"
                  className="w-full bg-surface border border-border-subtle rounded-lg pl-9 pr-3 py-1.5 text-xs text-ink focus:outline-none focus:border-accent font-mono placeholder:text-fg-subtle"
                />
              </div>
            </div>

            {/* Requests List */}
            {dataLoading ? (
              <div className="py-20 text-center text-fg-muted space-y-3 font-mono">
                <RefreshCw className="h-8 w-8 animate-spin mx-auto text-accent" />
                <p className="text-xs ">[ Loading requests… ]</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="p-16 text-center bg-surface rounded-lg border border-border-subtle space-y-4">
                <FileText className="h-12 w-12 mx-auto text-fg-muted" />
                <h3 className="font-sans font-bold text-lg text-ink">No approval requests found</h3>
                <p className="text-xs text-fg-muted max-w-sm mx-auto font-mono">
                  {requestFilter === 'pending_approval'
                    ? 'You’re up to date.'
                    : 'No requests match the selected view. Submit your first approval request.'}
                </p>
                <button
                  onClick={() => setShowCreateRequestModal(true)}
                  className="px-4 py-2 bg-accent hover:bg-accent/90 text-white text-xs font-mono font-semibold  rounded-lg transition-colors"
                >
                  + Create Request
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5">
                {filteredRequests.map((req) => {
                  const statusColors: Record<string, string> = {
                    APPROVED: 'bg-emerald-950/80 text-emerald-300 border-emerald-800',
                    REJECTED: 'bg-rose-950/80 text-rose-300 border-rose-800',
                    IN_PROGRESS: 'bg-amber-950/80 text-amber-300 border-amber-800',
                    CHANGES_REQUESTED: 'bg-blue-950/80 text-blue-300 border-blue-800',
                    CANCELLED: 'bg-slate-800 text-slate-400 border-slate-700',
                    PENDING: 'bg-slate-800 text-slate-300 border-slate-700',
                  };

                  const isPendingReview =
                    req.requestedById !== auth.user.id &&
                    requestFilter === 'pending_approval' &&
                    req.id !== guidedId &&
                    (req.status === 'IN_PROGRESS' || req.status === 'PENDING');

                  return (
                    <div
                      key={req.id}
                      onClick={() => setSelectedRequestId(req.id)}
                      className="p-5 rounded-lg bg-surface hover:bg-canvas border border-border-subtle hover:border-accent/50 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer group transition-colors"
                    >
                      {/* Left: Metadata, Title, Requester */}
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold  border ${
                              statusColors[req.status] || 'bg-surface text-ink border-border-subtle'
                            }`}
                          >
                            {req.status.replace('_', ' ')}
                          </span>
                          <span className="text-xs text-accent font-mono font-semibold flex items-center space-x-1">
                            <GitBranch className="h-3 w-3" />
                            <span>{req.workflowName}</span>
                          </span>
                          <span className="text-fg-subtle">•</span>
                          <span className="text-[11px] text-fg-muted font-mono">
                            {req.currentStep
                              ? `Stage ${req.currentStep} of ${req.totalSteps}`
                              : `Completed (${req.totalSteps} steps)`}
                          </span>
                        </div>

                        <h4 className="font-sans font-bold text-ink text-base group-hover:text-accent transition-colors">
                          {req.title}
                        </h4>

                        {req.description && (
                          <p className="text-xs text-fg-muted line-clamp-1">{req.description}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-fg-muted pt-0.5 font-mono">
                          <span>
                            Requester: <strong className="text-ink">{req.requesterName}</strong>
                          </span>
                          <span>•</span>
                          <span>Submitted: {new Date(req.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span className="text-fg-subtle">ID: {req.id.slice(0, 8)}...</span>
                        </div>
                      </div>

                      {/* Right: Actions Dock */}
                      <div className="flex items-center space-x-2 self-end md:self-center flex-shrink-0">
                        {/* 1-Click Approve / Reject (If In Review) */}
                        {isPendingReview && (
                          <div
                            className="flex items-center space-x-1.5 mr-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => handleAction('APPROVE', req.id)}
                              disabled={isExecutingAction}
                              title="1-Click Approve"
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/90 text-emerald-300 border border-emerald-800 text-xs font-mono font-semibold uppercase flex items-center space-x-1 transition-all"
                            >
                              <ThumbsUp className="h-3 w-3" />
                              <span className="hidden sm:inline">Approve</span>
                            </button>
                            <button
                              onClick={() => handleAction('REJECT', req.id)}
                              disabled={isExecutingAction}
                              title="1-Click Reject"
                              className="px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/90 text-rose-300 border border-rose-800 text-xs font-mono font-semibold uppercase flex items-center space-x-1 transition-all"
                            >
                              <ThumbsDown className="h-3 w-3" />
                              <span className="hidden sm:inline">Reject</span>
                            </button>
                          </div>
                        )}

                        <a
                          href={`/requests/${req.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="px-3.5 py-1.5 rounded-lg bg-surface hover:bg-canvas text-accent border border-accent/40 hover:border-accent text-xs font-mono font-semibold  flex items-center space-x-1.5 transition-colors"
                        >
                          <Activity className="h-3.5 w-3.5 text-accent" />
                          <span>Workflow</span>
                        </a>

                        <button
                          onClick={() => setSelectedRequestId(req.id)}
                          className="px-3 py-1.5 rounded-lg bg-surface hover:bg-canvas text-ink border border-border-subtle text-xs font-mono font-medium  flex items-center space-x-1 transition-colors"
                        >
                          <span>{isPendingReview ? 'Review' : 'Details'}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-fg-muted" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 2: WORKFLOWS */}
        {/* =================================================================== */}
        {activeTab === 'workflows' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workflows.map((wf) => {
              const isActive = wf.status === 'ACTIVE';

              return (
                <div
                  key={wf.id}
                  className="p-5 rounded-lg bg-surface border border-border-subtle space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold  border ${
                            isActive
                              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          {wf.status}
                        </span>
                        <span className="text-xs text-aurora-cyan font-mono">v{wf.version}</span>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleCloneDraft(wf.id)}
                          title="Clone as new draft version"
                          className="p-1.5 rounded-lg glass-card hover:bg-white/[0.08] text-slate-400 hover:text-white transition-colors"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeactivateWorkflow(wf.id, wf.name)}
                          title="Deactivate workflow"
                          className="p-1.5 rounded-lg glass-card hover:bg-rose-950/60 hover:text-rose-400 text-slate-400 transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <h4 className="font-bold text-white text-base">{wf.name}</h4>
                    {wf.description && (
                      <p className="text-xs text-slate-300 line-clamp-2">{wf.description}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400 font-mono">
                      Requests: {wf._count?.approvalRequests || 0}
                    </span>

                    <div className="flex items-center space-x-2">
                      <a
                        href={`/workflows/${wf.id}/builder`}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-700/60 font-semibold flex items-center space-x-1 transition-colors"
                      >
                        <GitBranch className="h-3 w-3" />
                        <span>Visual Builder</span>
                      </a>

                      <button
                        onClick={() => handleToggleWorkflow(wf.id, wf.status)}
                        className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                          isActive
                            ? 'bg-rose-950/60 text-rose-300 border-rose-800 hover:bg-rose-900/60'
                            : 'bg-emerald-950/60 text-emerald-300 border-emerald-800 hover:bg-emerald-900/60'
                        }`}
                      >
                        {isActive ? 'Archive' : 'Publish'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 3: OUT-OF-OFFICE DELEGATIONS */}
        {/* =================================================================== */}
        {activeTab === 'delegations' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-lg bg-surface border border-border-subtle">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <UserCheck className="h-5 w-5 text-accent" />
                  <h3 className="font-sans font-bold text-ink text-base">
                    Out-of-Office Approver Delegations
                  </h3>
                </div>
                <p className="text-xs text-fg-muted max-w-2xl font-mono">
                  Temporarily assign your review and sign-off authority to an eligible colleague
                  when traveling or on leave. All delegated votes are cryptographically attested and
                  chained in the immutable audit log.
                </p>
              </div>
              <button
                onClick={openCreateDelegation}
                className="px-4 py-2 rounded-lg bg-accent hover:bg-accent/90 text-white text-xs font-mono font-semibold  flex items-center space-x-1.5 transition-colors self-start sm:self-center"
              >
                <Plus className="h-4 w-4" />
                <span>+ New Delegation</span>
              </button>
            </div>

            {delegations.length === 0 ? (
              <div className="p-16 text-center bg-surface rounded-lg border border-border-subtle space-y-3 font-mono">
                <UserCheck className="h-10 w-10 mx-auto text-fg-muted" />
                <h3 className="font-sans font-bold text-ink">No delegations configured</h3>
                <p className="text-xs text-fg-muted max-w-sm mx-auto">
                  There are no active or historical out-of-office delegations configured in your
                  tenant.
                </p>
                <button
                  onClick={openCreateDelegation}
                  className="px-4 py-2 bg-accent hover:bg-accent/90 text-white text-xs font-mono font-semibold  rounded-lg transition-colors"
                >
                  Create Out-of-Office Delegation
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {delegations.map((del) => {
                  const now = new Date();
                  const start = new Date(del.startDate);
                  const end = new Date(del.endDate);
                  const isCurrentActive = del.status === 'ACTIVE' && now >= start && now <= end;
                  const isPendingStart = del.status === 'ACTIVE' && now < start;
                  const isRevoked = del.status === 'REVOKED';

                  const statusBadgeClass = isCurrentActive
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                    : isPendingStart
                      ? 'bg-canvas text-ink border-border-subtle'
                      : isRevoked
                        ? 'bg-rose-950/80 text-rose-300 border-rose-800'
                        : 'bg-surface text-fg-muted border-border-subtle';

                  const statusLabel = isCurrentActive
                    ? 'ACTIVE NOW'
                    : isPendingStart
                      ? 'SCHEDULED'
                      : isRevoked
                        ? 'REVOKED'
                        : 'EXPIRED';

                  const isRevoking = revokingDelegationId === del.id;

                  return (
                    <div
                      key={del.id}
                      className="p-5 rounded-lg bg-surface border border-border-subtle space-y-4"
                    >
                      <div className="flex items-start justify-between font-mono">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold  border ${statusBadgeClass}`}
                        >
                          {statusLabel}
                        </span>

                        {del.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleRevokeDelegation(del.id)}
                            disabled={isRevoking}
                            className="px-2.5 py-1 rounded-lg bg-canvas hover:bg-surface text-rose-400 border border-border-subtle text-xs font-mono font-medium  transition-colors flex items-center space-x-1"
                          >
                            <X className={`h-3 w-3 ${isRevoking ? 'animate-spin' : ''}`} />
                            <span>{isRevoking ? 'Revoking...' : 'Revoke Early'}</span>
                          </button>
                        )}
                      </div>

                      {/* Delegator -> Delegatee */}
                      <div className="p-3.5 bg-obsidian-950 rounded-xl border border-white/[0.06] flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Principal (Delegator)
                          </span>
                          <span className="font-bold text-white text-xs">
                            {del.delegator?.name || del.delegatorId}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            {del.delegator?.email}
                          </span>
                        </div>
                        <ArrowRight className="h-4 w-4 text-aurora-cyan mx-2 flex-shrink-0" />
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Stand-in (Delegatee)
                          </span>
                          <span className="font-bold text-white text-xs">
                            {del.delegatee?.name || del.delegateeId}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            {del.delegatee?.email}
                          </span>
                        </div>
                      </div>

                      {/* Details: Scope, Window, Reason */}
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-slate-400">
                          <span className="text-[11px]">Workflow Scope:</span>
                          <span className="text-slate-200 font-medium">
                            {del.workflowDefinitionName ||
                              (del.workflowDefinitionId
                                ? 'Specific Workflow'
                                : 'All Organization Workflows')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400">
                          <span className="text-[11px]">Effective Window:</span>
                          <span className="text-slate-200 font-mono text-[11px]">
                            {start.toLocaleDateString()} – {end.toLocaleDateString()}
                          </span>
                        </div>
                        {del.reason && (
                          <div className="pt-1 text-[11px] text-slate-400 italic">
                            &ldquo;{del.reason}&rdquo;
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 4: WEBHOOKS & INTEGRATIONS */}
        {/* =================================================================== */}
        {activeTab === 'webhooks' && (
          <div className="space-y-6">
            <div className="p-5 rounded-lg bg-surface border border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4 font-mono">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Zap className="h-5 w-5 text-accent" />
                  <h3 className="font-sans font-bold text-ink text-base">
                    SSRF-Guarded Outbound Webhooks
                  </h3>
                </div>
                <p className="text-xs text-fg-muted max-w-2xl font-mono">
                  Dispatches HMAC-SHA256 signed event payloads on workflow lifecycle state
                  transitions. Outbound HTTP requests undergo pre-flight DNS socket verification to
                  block private networks (RFC 1918) and cloud metadata targets.
                </p>
              </div>
              <button
                onClick={() => setShowCreateWebhookModal(true)}
                className="px-4 py-2 rounded-lg bg-accent hover:bg-accent/90 text-white text-xs font-mono font-semibold  flex items-center space-x-1.5 transition-colors self-start md:self-center"
              >
                <Plus className="h-4 w-4" />
                <span>+ Register Webhook</span>
              </button>
            </div>

            {webhooks.length === 0 ? (
              <div className="p-16 text-center bg-surface rounded-lg border border-border-subtle space-y-3">
                <Zap className="h-10 w-10 mx-auto text-fg-muted" />
                <h3 className="font-sans font-bold text-ink">No Webhook Subscriptions</h3>
                <p className="text-xs text-fg-muted max-w-sm mx-auto font-mono">
                  Subscribe third-party services, Slack bots, or internal APIs to approval events.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {webhooks.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-5 rounded-lg bg-surface border border-border-subtle space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-ink text-sm">{sub.name}</span>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleTestPing(sub.id, sub.name)}
                          disabled={testingWebhookId === sub.id}
                          className="px-2.5 py-1 rounded-lg bg-canvas hover:bg-surface border border-border-subtle text-xs text-accent font-mono transition-colors"
                        >
                          Ping
                        </button>
                        <button
                          onClick={() => handleDeleteWebhook(sub.id, sub.name)}
                          className="p-1.5 rounded-lg hover:bg-rose-950/60 hover:text-rose-400 text-fg-muted transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-canvas border border-border-subtle font-mono text-xs text-ink truncate">
                      {sub.url}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {sub.eventTypes.map((ev) => (
                        <span
                          key={ev}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-mono bg-canvas text-ink border border-border-subtle uppercase"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* =================================================================== */}
      {/* MODAL: REQUEST DETAIL & APPROVAL ACTION */}
      {/* =================================================================== */}
      {selectedRequestId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6">
            {!selectedRequestDetail ? (
              <div className="py-12 text-center text-fg-muted space-y-2 font-mono">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-accent" />
                <p className="text-xs">[ Loading request… ]</p>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between border-b border-border-subtle pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold  bg-canvas text-accent border border-accent/40">
                        {selectedRequestDetail.workflowName}
                      </span>
                      <span className="text-xs text-fg-muted font-mono">
                        {new Date(selectedRequestDetail.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="text-lg font-sans font-bold text-ink">
                      {selectedRequestDetail.title}
                    </h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <a
                      href={`/requests/${selectedRequestDetail.id}`}
                      className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/90 text-white text-xs font-mono font-semibold  flex items-center space-x-1.5 transition-colors"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      <span>View workflow</span>
                    </a>
                    <button
                      onClick={() => setSelectedRequestId(null)}
                      className="p-1.5 rounded-lg text-fg-muted hover:text-ink hover:bg-canvas"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {selectedRequestDetail.description && (
                  <div className="p-3.5 bg-obsidian-950 rounded-xl text-xs text-slate-300 border border-white/[0.08]">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                      Description / Business Justification
                    </span>
                    {selectedRequestDetail.description}
                  </div>
                )}

                {/* Structured DAG Routing Parameters */}
                {selectedRequestDetail.requestData &&
                  Object.keys(selectedRequestDetail.requestData).length > 0 && (
                    <div className="p-3.5 bg-obsidian-950 rounded-xl text-xs text-slate-300 border border-white/[0.08] space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-aurora-cyan tracking-wider block">
                        Request details
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(selectedRequestDetail.requestData).map(([k, v]) => (
                          <div
                            key={k}
                            className="px-2.5 py-1 rounded-lg bg-obsidian-900 border border-white/[0.08] font-mono text-[11px] text-slate-300"
                          >
                            <span className="text-slate-400">{k}:</span>{' '}
                            <span className="text-emerald-400 font-semibold">
                              {typeof v === 'boolean'
                                ? v
                                  ? 'true'
                                  : 'false'
                                : typeof v === 'number'
                                  ? k.toLowerCase().includes('amount') ||
                                    k.toLowerCase().includes('cost') ||
                                    k.toLowerCase().includes('budget')
                                    ? `$${v.toLocaleString()}`
                                    : v.toString()
                                  : String(v)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Stepper Timeline */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold  text-slate-400">Approval Steps</h4>
                  <div className="space-y-2">
                    {selectedRequestDetail.steps.map((step) => (
                      <div
                        key={step.id}
                        className="p-3 rounded-lg bg-canvas border border-border-subtle flex items-center justify-between text-xs font-mono"
                      >
                        <div className="flex items-center space-x-3">
                          <span className="h-6 w-6 rounded-lg bg-surface text-ink border border-border-subtle flex items-center justify-center font-bold text-[11px]">
                            {step.stepOrder}
                          </span>
                          <div>
                            <span className="font-semibold text-ink block">{step.stepName}</span>
                            <span className="text-[11px] text-fg-muted">
                              Assigned:{' '}
                              {step.assignedRole || step.assignedTo?.name || 'Authorized Approver'}
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-surface border border-border-subtle text-ink uppercase">
                          {step.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Approver Action Panel */}
                {selectedRequestDetail.requestedById !== auth.user.id &&
                  (selectedRequestDetail.status === 'IN_PROGRESS' ||
                    selectedRequestDetail.status === 'PENDING') && (
                    <div className="p-4 rounded-lg bg-canvas border border-border-subtle space-y-3 font-mono">
                      <label className="block text-xs font-semibold text-ink ">
                        Sign-off decision & review comments
                      </label>
                      <textarea
                        value={actionComments}
                        onChange={(e) => setActionComments(e.target.value)}
                        placeholder="Add review feedback, compliance attestations, or rationale..."
                        className="w-full bg-surface border border-border-subtle rounded-lg p-2.5 text-xs text-ink focus:outline-none focus:border-accent h-20 placeholder:text-fg-subtle"
                      />
                      <div className="flex items-center justify-end space-x-2 pt-1">
                        <button
                          onClick={() => handleAction('REQUEST_CHANGES')}
                          disabled={isExecutingAction}
                          className="px-3.5 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-700/60 rounded-lg text-xs font-semibold  transition-colors"
                        >
                          Request Changes
                        </button>
                        <button
                          onClick={() => handleAction('REJECT')}
                          disabled={isExecutingAction}
                          className="px-3.5 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-700/60 rounded-lg text-xs font-semibold  transition-colors"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => handleAction('APPROVE')}
                          disabled={isExecutingAction}
                          className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-xs font-semibold  transition-all flex items-center space-x-1"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Authorize Approval</span>
                        </button>
                      </div>
                    </div>
                  )}
              </>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: CREATE APPROVAL REQUEST */}
      {/* =================================================================== */}
      {showCreateRequestModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-sans font-bold text-base text-ink">Create Approval Request</h3>
              <button
                onClick={() => setShowCreateRequestModal(false)}
                className="p-1 rounded-lg text-fg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Workflow
                </label>
                <select
                  value={newRequestWorkflowId}
                  onChange={(e) => setNewRequestWorkflowId(e.target.value)}
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                >
                  {workflows
                    .filter((w) => w.status === 'ACTIVE')
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} (v{w.version})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Request Title
                </label>
                <input
                  type="text"
                  value={newRequestTitle}
                  onChange={(e) => setNewRequestTitle(e.target.value)}
                  required
                  placeholder="e.g. New servers for Engineering"
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Why is this needed?
                </label>
                <textarea
                  value={newRequestDesc}
                  onChange={(e) => setNewRequestDesc(e.target.value)}
                  placeholder="Explain how the team will use this purchase"
                  className="w-full bg-canvas border border-border-subtle rounded-lg p-2.5 text-xs text-ink focus:outline-none focus:border-accent h-20"
                />
              </div>

              {actionError && (
                <p role="alert" className="text-sm text-danger">
                  {actionError}
                </p>
              )}
              {/* Dynamic DAG Input Schema Parameters */}
              {inputSchema?.fields && inputSchema.fields.length > 0 && (
                <div className="p-4 rounded-lg bg-canvas border border-border-subtle space-y-3 font-mono">
                  <div className="flex items-center space-x-2">
                    <GitBranch className="h-4 w-4 text-accent" />
                    <span className="text-xs font-bold text-ink ">Request details</span>
                  </div>
                  <p className="text-[11px] text-fg-muted">
                    These details determine who reviews your request.
                  </p>
                  <div className="space-y-3 pt-1">
                    {inputSchema.fields.map((field) => (
                      <div key={field.name}>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-medium text-ink">
                            {field.label}{' '}
                            {field.required && <span className="text-rose-400">*</span>}
                          </label>
                          <span className="text-[10px] text-fg-muted font-mono">
                            {field.name} ({field.type})
                          </span>
                        </div>

                        {field.type === 'NUMBER' ? (
                          <input
                            type="number"
                            min={field.minimum}
                            max={field.maximum}
                            value={newRequestData[field.name] ?? ''}
                            onChange={(e) =>
                              setNewRequestData((prev) => ({
                                ...prev,
                                [field.name]: e.target.value === '' ? '' : Number(e.target.value),
                              }))
                            }
                            required={field.required}
                            className="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                          />
                        ) : field.type === 'STRING' &&
                          ((field.allowedValues && field.allowedValues.length > 0) ||
                            (Array.isArray((field as any).options) &&
                              (field as any).options.length > 0)) ? (
                          <select
                            value={
                              newRequestData[field.name] ??
                              (field.allowedValues || (field as any).options)[0]
                            }
                            onChange={(e) =>
                              setNewRequestData((prev) => ({
                                ...prev,
                                [field.name]: e.target.value,
                              }))
                            }
                            className="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                          >
                            {(field.allowedValues || (field as any).options).map((opt: string) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'BOOLEAN' ? (
                          <label className="flex items-center space-x-2 cursor-pointer mt-1 bg-surface border border-border-subtle p-2.5 rounded-lg font-mono">
                            <input
                              type="checkbox"
                              checked={!!newRequestData[field.name]}
                              onChange={(e) =>
                                setNewRequestData((prev) => ({
                                  ...prev,
                                  [field.name]: e.target.checked,
                                }))
                              }
                              className="rounded-lg bg-canvas border-border-subtle text-accent focus:ring-0"
                            />
                            <span className="text-xs text-ink">
                              {newRequestData[field.name] ? 'Enabled / Yes' : 'Disabled / No'}
                            </span>
                          </label>
                        ) : (
                          <input
                            type="text"
                            value={newRequestData[field.name] ?? ''}
                            onChange={(e) =>
                              setNewRequestData((prev) => ({
                                ...prev,
                                [field.name]: e.target.value,
                              }))
                            }
                            required={field.required}
                            className="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2 font-mono">
                <button
                  type="button"
                  onClick={() => setShowCreateRequestModal(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold  text-fg-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-xs font-semibold  transition-colors"
                >
                  {submitting ? 'Submitting…' : 'Submit for Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: CREATE OUT-OF-OFFICE DELEGATION */}
      {/* =================================================================== */}
      {showCreateDelegationModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-lg w-full max-w-md shadow-2xl p-6 space-y-5 font-mono">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div className="flex items-center space-x-2">
                <UserCheck className="h-5 w-5 text-accent" />
                <h3 className="font-sans font-bold text-base text-ink">
                  New Out-of-Office Delegation
                </h3>
              </div>
              <button
                onClick={() => setShowCreateDelegationModal(false)}
                className="p-1 rounded-lg text-fg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDelegation} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Designated Colleague (Delegatee) *
                </label>
                <select
                  value={newDelegateeId}
                  onChange={(e) => setNewDelegateeId(e.target.value)}
                  required
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                >
                  {colleagues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.email}) — {c.role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Workflow Scope
                </label>
                <select
                  value={newDelegationWorkflowId}
                  onChange={(e) => setNewDelegationWorkflowId(e.target.value)}
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                >
                  <option value="">All Organization Workflows (Universal)</option>
                  {workflows
                    .filter((w) => w.status === 'ACTIVE')
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} (v{w.version})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={newDelegationStartDate}
                    onChange={(e) => setNewDelegationStartDate(e.target.value)}
                    required
                    className="w-full bg-canvas border border-border-subtle rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                    End Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={newDelegationEndDate}
                    onChange={(e) => setNewDelegationEndDate(e.target.value)}
                    required
                    className="w-full bg-canvas border border-border-subtle rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Reason / Context
                </label>
                <textarea
                  value={newDelegationReason}
                  onChange={(e) => setNewDelegationReason(e.target.value)}
                  placeholder="e.g. Attending conference, PTO..."
                  className="w-full bg-canvas border border-border-subtle rounded-lg p-2.5 text-xs text-ink focus:outline-none focus:border-accent h-20"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 font-mono">
                <button
                  type="button"
                  onClick={() => setShowCreateDelegationModal(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold  text-fg-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDelegation}
                  className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-xs font-semibold  transition-colors disabled:opacity-50"
                >
                  {isSubmittingDelegation ? 'Saving...' : 'Authorize Delegation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: CREATE WORKFLOW DEFINITION */}
      {/* =================================================================== */}
      {showCreateWorkflowModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-lg w-full max-w-lg shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-sans font-bold text-base text-ink">Create Quick Workflow</h3>
              <button
                onClick={() => setShowCreateWorkflowModal(false)}
                className="p-1 rounded-lg text-fg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkflow} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Workflow Name
                </label>
                <input
                  type="text"
                  value={newWorkflowName}
                  onChange={(e) => setNewWorkflowName(e.target.value)}
                  required
                  placeholder="e.g. Cloud Infrastructure Provisioning"
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Description
                </label>
                <textarea
                  value={newWorkflowDesc}
                  onChange={(e) => setNewWorkflowDesc(e.target.value)}
                  placeholder="Purpose and SLA expectations..."
                  className="w-full bg-canvas border border-border-subtle rounded-lg p-2.5 text-xs text-ink focus:outline-none focus:border-accent h-20"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 font-mono">
                <button
                  type="button"
                  onClick={() => setShowCreateWorkflowModal(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold  text-fg-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-xs font-semibold  transition-colors"
                >
                  Create Workflow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: CREATE WEBHOOK */}
      {/* =================================================================== */}
      {showCreateWebhookModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-lg w-full max-w-md shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-sans font-bold text-base text-ink">Register Webhook</h3>
              <button
                onClick={() => setShowCreateWebhookModal(false)}
                className="p-1 rounded-lg text-fg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWebhook} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">Name</label>
                <input
                  type="text"
                  value={newWebhookName}
                  onChange={(e) => setNewWebhookName(e.target.value)}
                  required
                  placeholder="e.g. Slack Approval Bot"
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-ink  mb-1">
                  Target Endpoint URL
                </label>
                <input
                  type="url"
                  value={newWebhookUrl}
                  onChange={(e) => setNewWebhookUrl(e.target.value)}
                  required
                  placeholder="https://api.example.com/webhooks"
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-mono"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 font-mono">
                <button
                  type="button"
                  onClick={() => setShowCreateWebhookModal(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold  text-fg-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWebhook}
                  className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-xs font-semibold  transition-colors disabled:opacity-50"
                >
                  {isSubmittingWebhook ? 'Saving...' : 'Register Webhook'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Secret Display Modal */}
      {createdWebhookSecret && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-surface border border-border-subtle rounded-lg w-full max-w-md shadow-2xl p-6 space-y-4 font-mono">
            <h3 className="font-sans font-bold text-base text-ink">Webhook HMAC Secret</h3>
            <p className="text-xs text-fg-muted">
              Save this secret key. It will not be shown again.
            </p>
            <div className="p-3 bg-canvas border border-border-subtle rounded-lg font-mono text-xs text-accent break-all">
              {createdWebhookSecret.secret}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setCreatedWebhookSecret(null)}
                className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-xs font-semibold "
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Drawer */}
      {showNotificationsDrawer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md h-full bg-surface border-l border-border-subtle p-6 space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-sans font-bold text-base text-ink">Outbound Notifications</h3>
              <button
                onClick={() => setShowNotificationsDrawer(false)}
                className="p-1 rounded-lg text-fg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {notificationsLoading ? (
              <div className="py-12 text-center text-fg-muted font-mono">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-accent" />
              </div>
            ) : notifications.length === 0 ? (
              <p className="text-xs text-fg-muted text-center py-10 font-mono">
                No recent notifications.
              </p>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-lg bg-canvas border border-border-subtle text-xs space-y-1 font-mono"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-accent uppercase font-bold">
                        {n.eventType}
                      </span>
                      <span className="text-[10px] text-fg-subtle">
                        {new Date(n.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-ink font-medium">{n.recipientEmail}</p>
                    <p className="text-fg-muted text-[11px] truncate">{n.subject}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Global Command Palette */}
      <CommandPalette open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen} />
    </div>
  );
}
