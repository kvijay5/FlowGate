export function purchaseTemplate(
  acmeAdmin: { id: string },
  acmeApprover: { id: string },
  acmeLegal: { id: string },
) {
  const flagSchema = {
    fields: [
      { name: 'amount', label: 'Expenditure Amount (USD)', type: 'NUMBER', required: true },
      {
        name: 'department',
        label: 'Requesting Department',
        type: 'STRING',
        required: true,
        allowedValues: ['Engineering', 'Infrastructure', 'Security', 'Operations'],
      },
      {
        name: 'vendorRisk',
        label: 'Vendor Security Risk Tier',
        type: 'STRING',
        required: false,
        allowedValues: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      },
    ],
  };

  const flagNodes = [
    {
      id: 'node_trigger',
      type: 'TRIGGER',
      name: 'Capex Request Intake',
      position: { x: 100, y: 220 },
      config: { inputSchema: flagSchema },
    },
    {
      id: 'node_cond',
      type: 'CONDITION',
      name: 'High-Value Asset Gate ($10,000+)',
      position: { x: 340, y: 220 },
      config: {
        rules: [
          {
            id: 'rule_high_capex',
            branchKey: 'branch_high',
            targetNodeId: 'node_parallel',
            expression: { field: 'amount', operator: 'GT', value: 10000 },
            description: 'Purchases > $10K require parallel committee quorum & legal signoff',
          },
        ],
        defaultTargetNodeId: 'node_fast_track',
      },
    },
    {
      id: 'node_parallel',
      type: 'PARALLEL_APPROVAL',
      name: 'Executive Capex Committee (2 of 3 Quorum)',
      position: { x: 640, y: 120 },
      config: {
        policy: 'PARALLEL_OR',
        rejectionPolicy: 'SOFT_REJECTION',
        requiredApprovals: 2,
        assignees: [
          { assigneeType: 'USER', userId: acmeApprover.id },
          { assigneeType: 'USER', userId: acmeLegal.id },
          { assigneeType: 'USER', userId: acmeAdmin.id },
        ],
      },
    },
    {
      id: 'node_legal',
      type: 'APPROVAL_STEP',
      name: 'Legal & Export Compliance Review',
      position: { x: 640, y: 240 },
      config: {
        assigneeType: 'USER',
        userId: acmeLegal.id,
      },
    },
    {
      id: 'node_fast_track',
      type: 'APPROVAL_STEP',
      name: 'Departmental Fast-Track Signoff',
      position: { x: 640, y: 360 },
      config: {
        assigneeType: 'ROLE',
        role: 'APPROVER',
      },
    },
    {
      id: 'node_join',
      type: 'JOIN',
      name: 'Governance Convergence Gate',
      position: { x: 960, y: 220 },
      config: { joinPolicy: 'ALL_INCOMING' },
    },
    {
      id: 'node_end',
      type: 'END',
      name: 'Procurement Authorized',
      position: { x: 1180, y: 220 },
      config: { outcome: 'APPROVED' },
    },
  ];

  const flagEdges = [
    { id: 'e_trig_cond', sourceNodeId: 'node_trigger', targetNodeId: 'node_cond' },
    {
      id: 'e_cond_par',
      sourceNodeId: 'node_cond',
      targetNodeId: 'node_parallel',
      sourceHandle: 'branch_high',
    },
    {
      id: 'e_cond_leg',
      sourceNodeId: 'node_cond',
      targetNodeId: 'node_legal',
      sourceHandle: 'branch_high',
    },
    {
      id: 'e_cond_fast',
      sourceNodeId: 'node_cond',
      targetNodeId: 'node_fast_track',
      sourceHandle: 'default',
    },
    { id: 'e_par_join', sourceNodeId: 'node_parallel', targetNodeId: 'node_join' },
    { id: 'e_leg_join', sourceNodeId: 'node_legal', targetNodeId: 'node_join' },
    { id: 'e_fast_join', sourceNodeId: 'node_fast_track', targetNodeId: 'node_join' },
    { id: 'e_join_end', sourceNodeId: 'node_join', targetNodeId: 'node_end' },
  ];

  return { flagNodes, flagEdges, flagSchema };
}
