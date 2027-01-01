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
  UserCheck,
  Plane,
  Search,
  ChevronRight,
  Filter,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { PurchaseGuide, Tracker } from './PurchaseGuide';
import desk from './dashboard.module.css';
import styles from './landing.module.css';
import {
  api,
  ApiError,
  getApiDocsUrl,
  getApiHealthUrl,
  getStoredAuth,
  setStoredAuth,
  submitGuidedDecision,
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

const charlie = DEMO_PERSONAS.find((p) => p.id === 'acme-engineer')!;
const inAcme = (slug?: string) => slug?.startsWith('visit-acme-corp-');
export default function FlowGateApp() {
  // Auth state
  const [auth, setAuth] = useState<AuthResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginSlug, setLoginSlug] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [outcome, setOutcome] = useState('');
  const [opening, setOpening] = useState(false);
  const [scenario, setScenario] = useState(false);
  const [guidedForm, setGuidedForm] = useState(false);
  const [rejectPath, setRejectPath] = useState(false);
  const [notice, setNotice] = useState(false);
  const prefill = React.useRef(false);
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
  const requestDialog = React.useRef<HTMLDialogElement>(null);
  const detailDialog = React.useRef<HTMLDialogElement>(null);
  const [showCreateRequestModal, setShowCreateRequestModal] = useState(false);
  useEffect(() => {
    if (showCreateRequestModal) requestDialog.current?.showModal();
  }, [showCreateRequestModal]);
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

    let saved = getStoredAuth();
    if (
      saved &&
      DEMO_PERSONAS.some(
        (p) => p.tenantSlug === saved?.tenant.slug && p.email === saved?.user.email,
      ) &&
      !sessionStorage.getItem('manual-login')
    ) {
      // Retire sessions created by the old, shared demo.
      setStoredAuth(null);
      saved = null;
    }
    if (saved) {
      setAuth(saved);
      if (inAcme(saved.tenant.slug) && DEMO_PERSONAS.some((p) => p.email === saved?.user.email)) {
        if (saved.user.role === 'REQUESTER') setRequestFilter('mine');
        setRejectPath(sessionStorage.getItem('flowgate-reject') === 'yes');
        setGuidedId(sessionStorage.getItem('flowgate-demo-request'));
      }
      api.getProfile().catch((err: any) => {
        if (
          err instanceof ApiError &&
          err.statusCode === 401 &&
          (!getStoredAuth() || getStoredAuth()?.accessToken === saved?.accessToken)
        ) {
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
  const [inboxRefresh, setInboxRefresh] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [guideRefresh, setGuideRefresh] = useState(0);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [loadingWorkflows, setLoadingWorkflows] = useState(false);
  const [query, setQuery] = useState('');
  const fetchData = useCallback(() => setRefresh((value) => value + 1), []);
  const guideVersion = React.useRef(0);
  const listVersion = React.useRef(0);
  const seededGuide = React.useRef<string | null>(null);
  useEffect(() => {
    if (!searchQuery) {
      setQuery('');
      return;
    }
    const timer = setTimeout(() => setQuery(searchQuery.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  useEffect(() => {
    if (authLoading) return;
    if (auth && guidedId) sessionStorage.setItem('flowgate-demo-request', guidedId);
    else sessionStorage.removeItem('flowgate-demo-request');
  }, [authLoading, auth, guidedId]);
  // Keep the inbox independent from the workflow picker and admin panels.
  const reportLoadError = useCallback((error: unknown) => {
    if (error instanceof ApiError && error.statusCode === 401) {
      setStoredAuth(null);
      setAuth(null);
      setLoginError('Your session has expired. Please sign in again.');
    } else {
      setActionError(error instanceof Error ? error.message : 'Unable to load workspace data.');
    }
  }, []);

  useEffect(() => {
    if (!auth || (activeTab !== 'requests' && !overviewOpen)) {
      setDataLoading(false);
      return;
    }
    const counter = listVersion;
    const version = ++counter.current;
    setDataLoading(true);
    api
      .getRequests({
        filter: requestFilter,
        status: outcome || undefined,
        search: query || undefined,
        limit: 50,
      })
      .then((result) => {
        if (version === listVersion.current) setRequests(result.data);
      })
      .catch((error) => {
        if (version === listVersion.current) reportLoadError(error);
      })
      .finally(() => {
        if (version === listVersion.current) setDataLoading(false);
      });
    return () => {
      ++counter.current;
    };
  }, [
    auth,
    requestFilter,
    outcome,
    query,
    refresh,
    inboxRefresh,
    activeTab,
    overviewOpen,
    reportLoadError,
  ]);

  useEffect(() => {
    if (!auth) return;
    let active = true;
    setLoadingWorkflows(true);
    api
      .getWorkflows()
      .then((list) => {
        if (!active) return;
        setWorkflows(list);
        const available = list.filter((w) => w.status === 'ACTIVE');
        const example =
          auth.user.email === 'engineer@acme.com'
            ? available.find((w) => w.name.startsWith('Enterprise Capital'))
            : undefined;
        setNewRequestWorkflowId((id) =>
          available.some((w) => w.id === id) ? id : (example?.id ?? available[0]?.id ?? ''),
        );
      })
      .catch((error) => {
        if (active) reportLoadError(error);
      })
      .finally(() => {
        if (active) setLoadingWorkflows(false);
      });
    return () => {
      active = false;
    };
  }, [auth, refresh, reportLoadError]);

  useEffect(() => {
    if (!auth) return;
    let active = true;
    const admin = auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'SUPER_ADMIN';
    if (activeTab === 'delegations' || overviewOpen) {
      api
        .getDelegations()
        .then((list) => {
          if (active) setDelegations(list);
        })
        .catch((error) => {
          if (active) reportLoadError(error);
        });
    }
    if (admin && activeTab === 'webhooks') {
      api
        .getWebhooks()
        .then((list) => {
          if (active) setWebhooks(list);
        })
        .catch((error) => {
          if (active) reportLoadError(error);
        });
    }
    return () => {
      active = false;
    };
  }, [auth, activeTab, overviewOpen, refresh, reportLoadError]);

  // Restore a guide after reload. A confirmed write already includes the current steps.
  useEffect(() => {
    if (!auth || !guidedId || !inAcme(auth.tenant.slug)) return;
    if (seededGuide.current === guidedId) {
      seededGuide.current = null;
      return;
    }
    const counter = guideVersion;
    const version = ++counter.current;
    const id = guidedId;
    api
      .getRequest(id)
      .then((detail) => {
        if (
          version === guideVersion.current &&
          detail.tenantId === auth.tenant.id &&
          detail.requesterEmail === 'engineer@acme.com'
        )
          setGuided(detail);
      })
      .catch((error) => {
        if (version !== guideVersion.current) return;
        if (error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 403)) {
          setGuided(null);
          setGuidedId(null);
        } else reportLoadError(error);
      });
    return () => {
      ++counter.current;
    };
  }, [auth, guidedId, guideRefresh, reportLoadError]);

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

  useEffect(() => {
    if (selectedRequestId) detailDialog.current?.showModal();
  }, [selectedRequestId]);
  // Selected workflow & dynamic input schema
  const selectedWorkflow = workflows.find((w) => w.id === newRequestWorkflowId);
  const inputSchema: InputSchema | undefined =
    selectedWorkflow?.configuration?.inputSchema ||
    (selectedWorkflow?.configuration?.nodes?.find((n) => n.type === 'TRIGGER')?.config as any)
      ?.inputSchema;

  useEffect(() => {
    if (!opening || !auth || loadingWorkflows || !newRequestWorkflowId) return;
    setOpening(false);
    prefill.current = true;
    setGuidedForm(true);
    setShowCreateRequestModal(true);
  }, [opening, auth, loadingWorkflows, newRequestWorkflowId]);
  useEffect(() => {
    if (!auth) return;
    let alive = true;
    const timer = setTimeout(() => {
      api
        .getNotifications(1, 1)
        .then((res) => {
          if (alive)
            setNotice(
              !!res.data[0] && sessionStorage.getItem('seen-' + auth.user.id) !== res.data[0].id,
            );
        })
        .catch(() => {});
    }, 700);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [auth, inboxRefresh, refresh]);
  // Initialize or reset dynamic input fields when workflow changes
  useEffect(() => {
    if (!showCreateRequestModal) return;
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
      if (prefill.current) {
        prefill.current = false;
        setNewRequestTitle('New servers for Engineering');
        setNewRequestDesc('We need four servers to run our new software.');
        Object.assign(defaults, { amount: 145000, department: 'Engineering', vendorRisk: 'LOW' });
      }
      setNewRequestData(defaults);
    } else {
      setNewRequestData({});
    }
  }, [newRequestWorkflowId, showCreateRequestModal, inputSchema]);

  // ---------------------------------------------------------------------------
  // AUTH HANDLERS
  // ---------------------------------------------------------------------------
  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSubmittingLogin(true);
    setLoginError(null);
    try {
      const res = await api.login(loginSlug.trim(), loginEmail.trim(), loginPassword);
      sessionStorage.setItem('manual-login', '1');
      setAuth(res);
      setActionSuccess(`Authenticated as ${res.user.name} (${res.tenant.name})`);
    } catch (err: any) {
      setLoginError(err.message || 'Invalid credentials or tenant not found.');
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  const handleLaunchPersona = async (persona: DemoPersona, start = false) => {
    if (launchingPersonaId || isExecutingAction || submitting) return;
    setLaunchingPersonaId(persona.id);
    setLoginError(null);
    try {
      const res = await api.demoLogin(persona.tenantSlug, persona.email);
      setOpening(start);
      setOutcome('');
      setScenario(false);
      setNotice(false);
      ++listVersion.current;
      ++guideVersion.current;
      setSelectedRequestId(null);
      setActionComments('');
      setSearchQuery('');
      setQuery('');
      setOverviewOpen(false);
      setActionError(null);
      setActiveTab('requests');
      setRequestFilter(persona.role === 'REQUESTER' ? 'mine' : 'pending_approval');
      setRequests([]);
      setDelegations([]);
      setWorkflows([]);
      setNewRequestWorkflowId('');
      setWebhooks([]);
      setDeliveries([]);
      setSelectedSubForDeliveries(null);
      setNotifications([]);
      setNotifStats(null);
      setColleagues([]);
      setNewRequestTitle('');
      setNewRequestDesc('');
      setNewRequestData({});
      // Only carry the tutorial between the demo accounts in the same tenant.
      if (
        !auth ||
        auth.tenant.id !== res.tenant.id ||
        persona.tenantSlug !== 'acme-corp' ||
        !DEMO_PERSONAS.some(
          (p) =>
            p.email === auth.user.email &&
            auth.tenant.slug.startsWith('visit-' + p.tenantSlug + '-'),
        )
      ) {
        setGuided(null);
        setGuidedId(null);
      }
      setDataLoading(true);
      setLoadingWorkflows(true);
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
    sessionStorage.removeItem('flowgate-visit');
    sessionStorage.removeItem('flowgate-reject');
    sessionStorage.removeItem('flowgate-demo-request');
    setOpening(false);
    setGuidedForm(false);
    setRejectPath(false);
    setScenario(false);
    sessionStorage.removeItem('manual-login');
    api.logout();
    ++listVersion.current;
    ++guideVersion.current;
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
    reason?: string,
  ) => {
    const targetId = requestId || selectedRequestId;
    if (!targetId || launchingPersonaId || isExecutingAction) return;
    if (targetId === guidedId) ++guideVersion.current;
    setIsExecutingAction(true);
    setActionError(null);
    try {
      const updated =
        requestId && requestId === guidedId && stepId && action !== 'REQUEST_CHANGES'
          ? await submitGuidedDecision(requestId, stepId, action, reason)
          : await api.submitAction(targetId, action, requestId ? reason : actionComments, stepId);
      if (selectedRequestId === targetId) {
        setSelectedRequestDetail(updated);
      }
      setActionComments('');
      ++guideVersion.current;
      if (updated.id === guidedId) setGuided(updated);
      setRequests((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
      setActionSuccess(
        updated.id === guidedId
          ? null
          : updated.status === 'APPROVED'
            ? 'Request approved.'
            : action === 'APPROVE'
              ? 'Decision recorded. More reviews are needed.'
              : 'Decision recorded.',
      );

      if (action === 'APPROVE' && targetId !== guidedId) {
        showToast({
          title: 'Approval Recorded',
          description: `Your decision is in the request history.`,
          type: 'success',
        });
      }

      setInboxRefresh((value) => value + 1);
    } catch (err: any) {
      if (targetId === guidedId) setGuideRefresh((value) => value + 1);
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
        inAcme(auth?.tenant.slug) &&
        auth &&
        auth.user.email === 'engineer@acme.com' &&
        created.steps.some((step) => step.nodeId === 'node_parallel') &&
        created.steps.some((step) => step.nodeId === 'node_legal');
      setOutcome('');
      setRejectPath(!!follow && scenario);
      sessionStorage.setItem('flowgate-reject', follow && scenario ? 'yes' : 'no');
      seededGuide.current = follow ? created.id : null;
      ++guideVersion.current;
      setGuidedId(follow ? created.id : null);
      setRequests((rows) =>
        [
          created,
          ...(requestFilter === 'mine' ? rows.filter((row) => row.id !== created.id) : []),
        ].slice(0, 50),
      );
      setGuided(follow ? created : null);
      setRequestFilter('mine');
      setSearchQuery('');
      window.scrollTo(0, 0);
      setShowCreateRequestModal(false);
      setNewRequestTitle('');
      setNewRequestDesc('');
      setNewRequestData({});
      setActionSuccess(follow ? null : 'Request submitted.');
      setInboxRefresh((value) => value + 1);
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
      if (auth && res.data[0]) sessionStorage.setItem('seen-' + auth.user.id, res.data[0].id);
      setNotice(false);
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
              <button
                className={styles.start}
                disabled={!!launchingPersonaId}
                onClick={() => void handleLaunchPersona(charlie, true)}
              >
                {launchingPersonaId ? 'Opening…' : 'Start guided demo'} <ArrowRight size={17} />
              </button>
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
            <a className={styles.explore} href="#demo">
              Explore freely <ArrowRight size={15} />
            </a>
            {loginError && <div role="alert">{loginError}</div>}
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
            src="/flowgate.mp4?v=dashboard-2"
          />
          <div className="px-4 py-3 text-sm">
            Choose <b>Explore freely</b> to follow the video, or <b>Start guided demo</b> to open
            the filled request.
          </div>
          <details>
            <summary>How to submit and approve a request</summary>
            <ol className="mt-4 list-decimal space-y-2 pl-5">
              <li>
                Click <b>Explore freely</b> and choose <b>Charlie Dev</b>.
              </li>
              <li>
                Click <b>New Request</b> and select the workflow that starts with “Enterprise
                Capital Expenditure”.
              </li>
              <li>
                Click <b>Use the $145,000 server example</b> to fill in the form.
              </li>
              <li>
                Check the amount, department and reason. For this example, leave vendor risk at LOW.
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
              Choose a role to explore your private demo. Switch roles to see the same request from
              each person’s perspective. Use sample data only.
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
        <section className={styles.engineering} aria-label="Under the hood">
          <div>
            <h2>Under the hood</h2>
            <p>
              One purchase can need several reviewers. FlowGate checks who can vote and records each
              decision, even when two people respond at once.
            </p>
            <a href="https://github.com/kvijay5/FlowGate">
              Explore the code <ExternalLink size={15} />
            </a>
          </div>
          <div className={styles.diagram} aria-label="System architecture">
            <div>
              <b>Next.js</b>
              <small>Vercel · Request dashboard</small>
            </div>
            <div>
              <b>NestJS</b>
              <small>Role checks, workspace isolation and routing</small>
            </div>
            <div>
              <div>
                <b>Neon Postgres</b>
                <small>Transactions and audit history</small>
              </div>
              <div>
                <b>Upstash</b>
                <small>Notifications and retries</small>
              </div>
            </div>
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
      <header className={desk.header}>
        <div className={desk.bar}>
          <button type="button" className={desk.brand} onClick={() => setActiveTab('requests')}>
            <GitBranch size={24} />
            FlowGate
          </button>
          <details
            className={desk.menu}
            onKeyDown={(e) => {
              if (e.key === 'Escape') e.currentTarget.open = false;
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
            }}
          >
            <summary
              className={notice ? desk.notice : undefined}
              onClick={(e) => {
                if (
                  !e.currentTarget.closest('details')?.open &&
                  (auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'SUPER_ADMIN')
                ) {
                  const token = auth.accessToken;
                  api
                    .getNotificationStats()
                    .then((stats) => {
                      if (getStoredAuth()?.accessToken === token) setNotifStats(stats);
                    })
                    .catch(() => {});
                }
              }}
            >
              Workspace
            </summary>
            <nav
              aria-label="Workspace"
              onClick={(e) => {
                if (e.target instanceof Element && e.target.closest('button,a'))
                  e.currentTarget.closest('details')?.removeAttribute('open');
              }}
            >
              <b>{auth.tenant.name}</b>
              <button onClick={() => setActiveTab('requests')}>Requests</button>
              <button
                onClick={handleOpenNotifications}
                className={notice ? desk.notice : undefined}
              >
                Notifications {notifStats?.total ? '(' + notifStats.total + ')' : ''}
              </button>
              {auth.tenant.slug.startsWith('visit-') && (
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        'Start a new private demo? You’ll lose access to this session’s requests.',
                      )
                    ) {
                      handleLogout();
                      window.location.replace('/');
                    }
                  }}
                >
                  Reset demo
                </button>
              )}
              <details>
                <summary>Advanced tools</summary>
                <button onClick={() => setActiveTab('workflows')}>Workflows</button>
                <button onClick={() => setActiveTab('delegations')}>Delegations</button>
                {(auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'SUPER_ADMIN') && (
                  <button
                    onClick={() => {
                      setActiveTab('webhooks');
                      fetchDeliveries();
                    }}
                  >
                    Webhooks
                  </button>
                )}
                <a href="/workflows/templates">Templates</a>
                <a href="/insights">Insights</a>
                <button onClick={() => setCommandPaletteOpen(true)}>Find a command</button>
              </details>
            </nav>
          </details>
          <div className={desk.account}>
            {DEMO_PERSONAS.some(
              (p) =>
                p.email === auth.user.email &&
                auth.tenant.slug.startsWith('visit-' + p.tenantSlug + '-'),
            ) && (
              <label className={desk.role}>
                <span>Switch demo role</span>
                <select
                  className="bg-surface p-2 border border-line rounded-lg max-w-full"
                  aria-label="Switch demo role"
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

            {!DEMO_PERSONAS.some(
              (p) =>
                p.email === auth.user.email &&
                auth.tenant.slug.startsWith('visit-' + p.tenantSlug + '-'),
            ) && <span>{auth.user.name}</span>}
            <ThemeToggle />
            <button
              className={desk.logout}
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <main className={desk.main}>
        {opening && loadingWorkflows && (
          <p role="status" className={desk.hint}>
            Preparing Charlie’s purchase request…
          </p>
        )}
        {launchingPersonaId && !guided && (
          <div role="status" className="text-sm">
            Switching to {DEMO_PERSONAS.find((p) => p.id === launchingPersonaId)?.name}…
          </div>
        )}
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
        {activeTab === 'delegations' && activeOutgoingDelegation && (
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

        {activeTab === 'delegations' && activeIncomingDelegation && (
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
        <div className={desk.heading}>
          <h1>
            {
              {
                requests: 'Requests',
                workflows: 'Workflows',
                delegations: 'Delegations',
                webhooks: 'Webhooks',
              }[activeTab]
            }
          </h1>{' '}
          {/* Action Buttons */}
          <div className="flex items-center space-x-2 ">
            <button
              onClick={() => {
                setActionError(null);
                setGuideRefresh((value) => value + 1);
                fetchData();
                if (activeTab === 'webhooks') fetchDeliveries(selectedSubForDeliveries?.id);
              }}
              disabled={dataLoading || deliveriesLoading || !!launchingPersonaId}
              className="p-1.5 rounded-lg border border-line bg-surface hover:border-accent text-fg-secondary hover:text-fg-primary text-xs flex items-center space-x-1 transition-colors  disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw
                className={`h-3 w-3 ${dataLoading || deliveriesLoading ? 'animate-spin' : ''}`}
              />
            </button>

            {activeTab === 'requests' && (
              <button
                disabled={!newRequestWorkflowId || !!launchingPersonaId}
                onClick={() => {
                  setScenario(false);
                  setGuidedForm(false);
                  setActionError(null);
                  setShowCreateRequestModal(true);
                }}
                className="px-4 py-3 rounded-lg bg-accent hover:bg-accent-pressed text-white text-sm font-semibold  flex items-center space-x-1 transition-colors"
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
                    className="px-4 py-3 rounded-lg bg-accent hover:bg-accent-pressed text-white text-sm font-semibold  flex items-center space-x-1 transition-colors"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    <span>Visual Workflow Builder</span>
                  </a>
                  <button
                    onClick={() => setShowCreateWorkflowModal(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-line bg-surface hover:border-accent text-fg-primary text-sm font-semibold  flex items-center space-x-1 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Quick Workflow</span>
                  </button>
                </div>
              )}

            {activeTab === 'delegations' && (
              <button
                onClick={openCreateDelegation}
                className="px-4 py-3 rounded-lg bg-accent hover:bg-accent-pressed text-white text-sm font-semibold  flex items-center space-x-1 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Delegation</span>
              </button>
            )}

            {activeTab === 'webhooks' &&
              (auth.user.role === 'TENANT_ADMIN' || auth.user.role === 'SUPER_ADMIN') && (
                <button
                  onClick={() => setShowCreateWebhookModal(true)}
                  className="px-4 py-3 rounded-lg bg-accent hover:bg-accent-pressed text-white text-sm font-semibold  flex items-center space-x-1 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Webhook</span>
                </button>
              )}
          </div>
        </div>
        {activeTab === 'requests' &&
          !guided &&
          !loadingWorkflows &&
          !opening &&
          (requests.length > 0 || !newRequestWorkflowId) && (
            <p className={desk.hint}>
              {!newRequestWorkflowId
                ? 'An administrator needs to activate a workflow before you can submit a request.'
                : auth.user.email === 'engineer@acme.com'
                  ? 'Choose New Request to try the server example or enter your own details.'
                  : auth.user.role === 'REQUESTER'
                    ? 'Start with New Request. You can track decisions in My requests.'
                    : 'Open a request in Needs review to read the details and make a decision.'}
            </p>
          )}
        {activeTab === 'requests' && guided && guided.tenantId === auth.tenant.id ? (
          <PurchaseGuide
            key={guided.id}
            request={guided}
            rejection={rejectPath}
            reject={(id, reason) => handleAction('REJECT', guided.id, id, reason)}
            restart={() => {
              setScenario(!rejectPath);
              setOpening(true);
            }}
            email={auth.user.email}
            busy={!!launchingPersonaId || isExecutingAction}
            busyLabel={launchingPersonaId ? 'Switching roles…' : 'Saving decision…'}
            inspect={() => setSelectedRequestId(guided.id)}
            approve={(id) => handleAction('APPROVE', guided.id, id)}
            switchRole={(email) => {
              const persona = DEMO_PERSONAS.find((p) => p.email === email);
              if (persona) void handleLaunchPersona(persona);
            }}
          />
        ) : null}
        {/* Request inbox */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <div className={desk.filters}>
              <div aria-label="Filter requests" role="group">
                {(['mine', 'pending_approval', 'all'] as const).map((filter) => (
                  <button
                    key={filter}
                    aria-pressed={filter === requestFilter}
                    onClick={() => {
                      if (filter !== requestFilter) {
                        setRequests([]);
                        setDataLoading(true);
                      }
                      setOutcome('');
                      setRequestFilter(filter);
                      setSearchQuery('');
                    }}
                  >
                    {
                      {
                        mine: 'My requests',
                        pending_approval: 'Needs review',
                        all: 'All requests',
                      }[filter]
                    }
                  </button>
                ))}
              </div>
              <div className={desk.tools}>
                <select
                  className={desk.statusPicker}
                  aria-label="Request status"
                  value={outcome}
                  onChange={(e) => {
                    setOutcome(e.target.value);
                    if (requestFilter === 'pending_approval' && e.target.value)
                      setRequestFilter('all');
                    setRequests([]);
                    setDataLoading(true);
                  }}
                >
                  <option value="">All statuses</option>
                  <option value="IN_PROGRESS">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <label>
                  <Search size={16} />
                  <input
                    type="search"
                    aria-label="Search requests"
                    placeholder="Search requests"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </label>
              </div>
            </div>
            {dataLoading && requests.length === 0 ? (
              <div role="status">
                <span className="sr-only">Loading requests…</span>
                {[0, 1, 2].map((i) => (
                  <div className={desk.ghost} key={i} />
                ))}
              </div>
            ) : filteredRequests.length === 0 && (outcome || searchQuery) ? (
              <div className={desk.empty}>
                <h2>No matching requests</h2>
                <button
                  className="text-accent underline"
                  onClick={() => {
                    setOutcome('');
                    setSearchQuery('');
                  }}
                >
                  Clear filters
                </button>
              </div>
            ) : filteredRequests.length === 0 && guided ? null : filteredRequests.length === 0 ? (
              <div className={desk.empty}>
                <FileText size={25} />
                <h2>
                  {searchQuery
                    ? 'No matching requests'
                    : requestFilter === 'pending_approval'
                      ? 'Nothing needs your review'
                      : 'No requests yet'}
                </h2>
                <p>
                  {searchQuery
                    ? 'Try a shorter search.'
                    : requestFilter === 'pending_approval'
                      ? 'New reviews will appear here.'
                      : 'Choose New Request to submit your first request.'}
                </p>
              </div>
            ) : (
              <ul className={desk.list}>
                {filteredRequests.map((req) => {
                  const canReview =
                    requestFilter === 'pending_approval' &&
                    req.requestedById !== auth.user.id &&
                    req.status === 'IN_PROGRESS';
                  return (
                    <li key={req.id}>
                      <button className={desk.row} onClick={() => setSelectedRequestId(req.id)}>
                        <span className={desk.title}>
                          <b>{req.title}</b>
                          <small>
                            {req.requestedById === auth.user.id ? 'You' : req.requesterName} ·{' '}
                            {new Date(req.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </small>
                        </span>
                        <span className={desk.status} data-state={req.status}>
                          {req.status.charAt(0) +
                            req.status.slice(1).toLowerCase().replaceAll('_', ' ')}
                        </span>
                        <span className={desk.open}>
                          {canReview ? 'Review' : 'Details'} <ChevronRight size={16} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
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
        <details onToggle={(e) => setOverviewOpen(e.currentTarget.open)}>
          <summary className="text-sm font-medium cursor-pointer mb-3">Workspace overview</summary>
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Pending Approvals */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('requests');
                setOutcome('');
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
      </main>

      {/* =================================================================== */}
      {/* MODAL: REQUEST DETAIL & APPROVAL ACTION */}
      {/* =================================================================== */}
      {selectedRequestId && (
        <dialog
          className={desk.details}
          aria-label="Request details"
          ref={detailDialog}
          onClose={() => setSelectedRequestId(null)}
        >
          <div className="space-y-5">
            {actionError && (
              <p className="text-danger" role="alert">
                {actionError}
              </p>
            )}
            {!selectedRequestDetail ? (
              <div className="py-12 text-center text-fg-muted space-y-2 ">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-accent" />
                <p className="text-sm">[ Loading request… ]</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-3 items-start justify-between border-b border-border-subtle pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded-lg text-[10px]  font-bold  bg-canvas text-accent border border-accent/40">
                        {selectedRequestDetail.workflowName}
                      </span>
                      <span className="text-sm text-fg-muted ">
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
                      className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/90 text-white text-sm  font-semibold  flex items-center space-x-1.5 transition-colors"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      <span>View workflow</span>
                    </a>
                    <button
                      aria-label="Close details"
                      onClick={() => setSelectedRequestId(null)}
                      className="p-1.5 rounded-lg text-fg-muted hover:text-ink hover:bg-canvas"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {selectedRequestDetail.description && (
                  <div className="p-3.5 bg-raised rounded-xl text-sm text-fg-primary border border-white/[0.08]">
                    <span className="text-[10px] font-bold uppercase text-fg-secondary block mb-1">
                      Reason
                    </span>
                    {selectedRequestDetail.description}
                  </div>
                )}

                {/* Structured DAG Routing Parameters */}
                {selectedRequestDetail.requestData &&
                  Object.keys(selectedRequestDetail.requestData).length > 0 && (
                    <div className="p-3.5 bg-raised rounded-xl text-sm text-fg-primary border border-white/[0.08] space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-fg-primary tracking-wider block">
                        Request details
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(selectedRequestDetail.requestData).map(([k, v]) => (
                          <div
                            key={k}
                            className="px-2.5 py-1 rounded-lg bg-surface border border-white/[0.08]  text-[11px] text-fg-primary"
                          >
                            <span className="text-fg-secondary">{k}:</span>{' '}
                            <span className="text-fg-primary font-semibold">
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

                <Tracker request={selectedRequestDetail} />
                {selectedRequestDetail.steps
                  .filter((s) => s.comments)
                  .map((s) => (
                    <p className="text-sm break-words" key={s.id}>
                      {s.stepName} · {s.comments}
                    </p>
                  ))}
                {/* Approver Action Panel */}
                {selectedRequestDetail.requestedById !== auth.user.id &&
                  (selectedRequestDetail.status === 'IN_PROGRESS' ||
                    selectedRequestDetail.status === 'PENDING') && (
                    <div className="p-4 rounded-lg bg-canvas border border-border-subtle space-y-3 ">
                      <label className="block text-sm font-semibold text-ink ">
                        Review comments
                      </label>
                      <textarea
                        value={actionComments}
                        onChange={(e) => setActionComments(e.target.value)}
                        placeholder="Explain your decision (optional)"
                        className="w-full bg-surface border border-border-subtle rounded-lg p-2.5 text-sm text-ink focus:outline-none focus:border-accent h-20 placeholder:text-fg-subtle"
                      />
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          onClick={() => handleAction('REQUEST_CHANGES')}
                          disabled={isExecutingAction}
                          className="px-3.5 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-fg-primary border border-amber-700/60 rounded-lg text-sm font-semibold  transition-colors"
                        >
                          Request Changes
                        </button>
                        <button
                          onClick={() => handleAction('REJECT')}
                          disabled={isExecutingAction}
                          className="px-3.5 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-fg-primary border border-rose-700/60 rounded-lg text-sm font-semibold  transition-colors"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => handleAction('APPROVE')}
                          disabled={isExecutingAction}
                          className="px-4 py-2 bg-accent hover:bg-accent/90 text-white rounded-lg text-sm font-semibold  transition-all flex items-center space-x-1"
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
        </dialog>
      )}

      {/* =================================================================== */}
      {/* MODAL: CREATE APPROVAL REQUEST */}
      {/* =================================================================== */}
      {showCreateRequestModal && (
        <dialog
          ref={requestDialog}
          className={desk.form}
          aria-label="New request"
          onCancel={(e) => {
            if (submitting) e.preventDefault();
          }}
          onClose={() => setShowCreateRequestModal(false)}
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-sans font-bold text-base text-ink">New request</h3>
              <button
                disabled={submitting}
                onClick={() => setShowCreateRequestModal(false)}
                aria-label="Close request form"
                className="p-1 rounded-lg text-fg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {guidedForm && selectedWorkflow?.name.startsWith('Enterprise Capital') ? (
              <div>
                <div className={desk.scenario} role="group" aria-label="Choose a scenario">
                  <span>Scenario</span>
                  <button type="button" aria-pressed={!scenario} onClick={() => setScenario(false)}>
                    Approve
                  </button>
                  <button type="button" aria-pressed={scenario} onClick={() => setScenario(true)}>
                    Reject
                  </button>
                </div>
                <p className="mt-2 text-sm text-fg-secondary">
                  {scenario
                    ? 'Linda will reject this purchase and tell Charlie why.'
                    : 'Submit as Charlie, then review as Alice and Linda.'}
                </p>
              </div>
            ) : (
              auth.user.email === 'engineer@acme.com' &&
              selectedWorkflow?.name.startsWith('Enterprise Capital') && (
                <button
                  type="button"
                  className={desk.example}
                  onClick={() => {
                    setNewRequestTitle('New servers for Engineering');
                    setNewRequestDesc('We need four servers to run our new software.');
                    setNewRequestData((prev) => ({
                      ...prev,
                      amount: 145000,
                      department: 'Engineering',
                      vendorRisk: 'LOW',
                    }));
                  }}
                >
                  Use the $145,000 server example
                </button>
              )
            )}
            {actionError && (
              <p role="alert" className="text-danger">
                {actionError}
              </p>
            )}
            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label
                  htmlFor="newRequestWorkflowId"
                  className="block text-xs  font-semibold text-ink  mb-1"
                >
                  Workflow
                </label>
                <select
                  id="newRequestWorkflowId"
                  value={newRequestWorkflowId}
                  onChange={(e) => setNewRequestWorkflowId(e.target.value)}
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent "
                >
                  {workflows
                    .filter((w) => w.status === 'ACTIVE')
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name.replace(/ & Security Review DAG$/, '')}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="newRequestTitle"
                  className="block text-xs  font-semibold text-ink  mb-1"
                >
                  Request title
                </label>
                <input
                  type="text"
                  id="newRequestTitle"
                  value={newRequestTitle}
                  onChange={(e) => setNewRequestTitle(e.target.value)}
                  required
                  placeholder="e.g. New servers for Engineering"
                  className="w-full bg-canvas border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent font-sans"
                />
              </div>

              <div>
                <label
                  htmlFor="newRequestDesc"
                  className="block text-xs  font-semibold text-ink  mb-1"
                >
                  Why is this needed? (optional)
                </label>
                <textarea
                  id="newRequestDesc"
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
                <div>
                  <div className={desk.fields}>
                    {inputSchema.fields.map((field) => (
                      <div key={field.name}>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor={'field-' + field.name}
                            className="text-xs font-medium text-ink"
                          >
                            {(
                              {
                                amount: 'Amount (USD)',
                                department: 'Department',
                                vendorRisk: 'Vendor risk',
                              } as Record<string, string>
                            )[field.name] || field.label}{' '}
                            {field.required && <span className="text-rose-400">*</span>}
                          </label>
                        </div>

                        {field.type === 'NUMBER' ? (
                          <input
                            id={'field-' + field.name}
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
                            className="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent "
                          />
                        ) : field.type === 'STRING' &&
                          ((field.allowedValues && field.allowedValues.length > 0) ||
                            (Array.isArray((field as any).options) &&
                              (field as any).options.length > 0)) ? (
                          <select
                            id={'field-' + field.name}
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
                            className="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent "
                          >
                            {(field.allowedValues || (field as any).options).map((opt: string) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'BOOLEAN' ? (
                          <label className="flex items-center space-x-2 cursor-pointer mt-1 bg-surface border border-border-subtle p-2.5 rounded-lg ">
                            <input
                              id={'field-' + field.name}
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
                            id={'field-' + field.name}
                            type="text"
                            value={newRequestData[field.name] ?? ''}
                            onChange={(e) =>
                              setNewRequestData((prev) => ({
                                ...prev,
                                [field.name]: e.target.value,
                              }))
                            }
                            required={field.required}
                            className="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent "
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2 ">
                <button
                  type="button"
                  disabled={submitting}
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
        </dialog>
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
              <h3 className="font-sans font-bold text-base text-ink">Notifications</h3>
              <button
                aria-label="Close notifications"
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
