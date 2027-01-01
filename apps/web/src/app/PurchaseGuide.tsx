import type { ApprovalRequestDetail } from '@flowgate/shared-types';

type Props = {
  request: ApprovalRequestDetail;
  email: string;
  busy: boolean;
  busyLabel: string;
  switchRole: (email: string) => void;
  approve: (stepId: string) => void;
  inspect: () => void;
};

export function PurchaseGuide({
  request,
  email,
  busy,
  busyLabel,
  switchRole,
  approve,
  inspect,
}: Props) {
  const committee = request.steps.find((s) => s.nodeId === 'node_parallel');
  const legal = request.steps.find((s) => s.nodeId === 'node_legal');
  if (!committee || !legal) return null;
  const approved = request.status === 'APPROVED';
  const votes =
    committee.approvedCount ??
    committee.assignees?.filter((a) => a.status === 'APPROVED').length ??
    0;
  const needed = committee.requiredApprovals ?? 2;
  const alice = 'admin@acme.com',
    linda = 'legal@acme.com';
  const firstVote = committee.status === 'IN_REVIEW' && votes === 0;
  const legalPending = legal.status === 'IN_REVIEW';
  const step = firstVote ? committee : legalPending ? legal : committee;
  const reviewer = firstVote ? alice : linda;
  const name = firstVote ? 'Alice' : 'Linda';
  const pending = request.status === 'IN_PROGRESS' && step.status === 'IN_REVIEW';
  const message = approved
    ? email === request.requesterEmail
      ? 'Approved. You can find this purchase in My requests.'
      : 'All reviews are complete. Return to Charlie to check the result.'
    : pending
      ? firstVote
        ? 'Alice can cast the first committee vote.'
        : legalPending
          ? 'Linda checks the purchase for Legal.'
          : 'Linda can cast the remaining committee vote.'
      : 'Open the request for the latest decision.';
  const eligible =
    step.assignedTo?.email === reviewer ||
    step.assignees?.some((a) => a.assignedTo?.email === reviewer && a.status === 'PENDING');
  const amount = request.requestData?.amount;
  return (
    <section
      aria-label="Purchase walkthrough"
      className="border border-line rounded-xl p-5 bg-canvas flex flex-wrap items-center justify-between gap-4"
    >
      <div className="min-w-0 space-y-1.5" aria-live="polite">
        <h2 className="text-lg font-semibold break-words">
          {request.title}
          {typeof amount === 'number' ? ' · $' + amount.toLocaleString('en-US') : ''}
        </h2>
        <p className="text-sm">{message}</p>
        <p className="text-sm text-fg-secondary">
          Committee votes · {votes} of {needed} <span className="mx-2">/</span> Legal ·{' '}
          {legal.status === 'APPROVED'
            ? 'Approved'
            : legalPending
              ? 'Pending'
              : legal.status.toLowerCase()}
        </p>
      </div>
      <button
        className="rounded-lg bg-accent text-white py-3 px-4 font-semibold text-sm hover:bg-accent-pressed disabled:opacity-60"
        disabled={busy}
        onClick={() => {
          if (approved && email !== request.requesterEmail)
            return switchRole(request.requesterEmail);
          if (!pending || !eligible) return inspect();
          if (email !== reviewer) return switchRole(reviewer);
          approve(step.id);
        }}
      >
        {busy
          ? busyLabel
          : approved && email !== request.requesterEmail
            ? 'Switch back to Charlie'
            : !pending || !eligible
              ? 'View details'
              : email !== reviewer
                ? 'Switch to ' + name
                : step === legal
                  ? 'Approve for Legal'
                  : 'Approve for committee'}
      </button>
    </section>
  );
}
