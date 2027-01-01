import { useState } from 'react';
import { Check, X, CircleCheck } from 'lucide-react';
import type { ApprovalRequestDetail } from '@flowgate/shared-types';
import desk from './dashboard.module.css';

const alice = 'admin@acme.com',
  linda = 'legal@acme.com';
const nameOf = (email?: string) =>
  email === alice
    ? 'Alice'
    : email === linda
      ? 'Linda'
      : email === 'finance@acme.com'
        ? 'Bob'
        : undefined;

export function Tracker({ request }: { request: ApprovalRequestDetail }) {
  const complete = request.status === 'APPROVED',
    rejected = request.status === 'REJECTED';
  const rows = [
    {
      name: 'Submitted',
      who:
        nameOf(request.requesterEmail) ||
        (request.requesterEmail === 'engineer@acme.com' ? 'Charlie' : request.requesterName),
      done: true,
      failed: false,
    },
  ];
  const steps = [...request.steps];
  // Parallel branches can arrive in either order. Keep the walkthrough stable.
  if (steps.length === 2 && steps[0].nodeId === 'node_legal' && steps[1].nodeId === 'node_parallel')
    steps.reverse();
  for (const s of steps) {
    if (s.nodeId === 'node_parallel') {
      const votes = s.assignees?.filter((a) => a.status === 'APPROVED') ?? [];
      const voters = votes
        .map((v) => nameOf(v.actionedBy?.email || v.assignedTo?.email))
        .filter(Boolean);
      rows.push({
        name: 'Committee',
        who: voters.length
          ? voters.join(' + ') + (s.status === 'IN_REVIEW' && !rejected ? ' · 1 of 2' : '')
          : 'Two votes',
        done: s.status === 'APPROVED',
        failed: s.status === 'REJECTED',
      });
    } else
      rows.push({
        name: s.nodeId === 'node_legal' ? 'Legal review' : s.stepName,
        who: nameOf(s.assignedTo?.email) || s.assignedTo?.name || s.assignedRole || '',
        done: s.status === 'APPROVED',
        failed: s.status === 'REJECTED',
      });
  }
  rows.push({
    name: complete ? 'Approved' : rejected ? 'Rejected' : 'Decision',
    who:
      complete || rejected
        ? 'Final'
        : request.status === 'IN_PROGRESS'
          ? 'Awaiting review'
          : request.status.toLowerCase().replaceAll('_', ' '),
    done: complete,
    failed: rejected,
  });
  return (
    <ol className={desk.track} aria-label="Approval progress">
      {rows.map((r, i) => {
        const active =
          !complete && !rejected && !r.done && i > 0 && steps[i - 1]?.status === 'IN_REVIEW';
        return (
          <li
            key={i}
            data-state={r.done ? 'done' : r.failed ? 'failed' : active ? 'active' : 'waiting'}
          >
            <span className="sr-only">
              {r.done
                ? 'Complete'
                : r.failed
                  ? 'Rejected'
                  : active
                    ? 'In review'
                    : rejected
                      ? 'Stopped'
                      : 'Waiting'}
            </span>
            <i aria-hidden>{r.done ? <Check size={13} /> : r.failed ? <X size={13} /> : null}</i>
            <div>
              {r.name}
              <small>{r.who}</small>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type Props = {
  request: ApprovalRequestDetail;
  email: string;
  busy: boolean;
  busyLabel: string;
  switchRole: (email: string) => void;
  approve: (id: string) => void;
  reject: (id: string, reason: string) => void;
  rejection: boolean;
  inspect: () => void;
  restart: () => void;
};
export function PurchaseGuide({
  request,
  email,
  busy,
  busyLabel,
  switchRole,
  approve,
  reject,
  rejection,
  inspect,
  restart,
}: Props) {
  const [reason, setReason] = useState(
    'The vendor agreement is missing. Please attach it before we buy the servers.',
  );
  const committee = request.steps.find((s) => s.nodeId === 'node_parallel');
  const legal = request.steps.find((s) => s.nodeId === 'node_legal');
  if (!committee || !legal) return null;
  const approved = request.status === 'APPROVED',
    rejected = request.status === 'REJECTED';
  const finished = approved || rejected,
    home = email === request.requesterEmail;
  const votes =
    committee.approvedCount ??
    committee.assignees?.filter((a) => a.status === 'APPROVED').length ??
    0;
  const first = committee.status === 'IN_REVIEW' && votes === 0;
  const step = first ? committee : legal.status === 'IN_REVIEW' ? legal : committee;
  const reviewer = first ? alice : linda;
  const eligible =
    step.assignedTo?.email === reviewer ||
    step.assignees?.some((a) => a.assignedTo?.email === reviewer && a.status === 'PENDING');
  const pending = request.status === 'IN_PROGRESS' && step.status === 'IN_REVIEW' && eligible;
  const decline = rejection && step === legal;
  const message = finished
    ? home
      ? approved
        ? 'Approved. You can find this purchase in My requests.'
        : 'Rejected. ' +
          (request.steps.find((s) => s.status === 'REJECTED')?.comments ||
            'Open the request to see the decision.')
      : 'Return to Charlie to see the decision.'
    : !pending
      ? 'Open the request to see the latest update.'
      : first
        ? 'Alice can cast the first of two committee votes.'
        : step === legal
          ? decline
            ? 'Linda found a missing agreement. Explain why the purchase can’t go ahead.'
            : 'Linda checks the purchase for Legal.'
          : 'Linda can cast the second committee vote.';
  const label =
    finished && !home
      ? 'Switch back to Charlie'
      : !pending
        ? 'View details'
        : email !== reviewer
          ? 'Switch to ' + nameOf(reviewer)
          : decline
            ? 'Reject for Legal'
            : step === legal
              ? 'Approve for Legal'
              : 'Approve for committee';
  const editing = pending && email === reviewer && decline;
  return (
    <section className={desk.guide} aria-label="Purchase walkthrough">
      <div className={desk.next}>
        <div aria-live="polite" key={email + request.status + votes + legal.status}>
          <h2>
            {approved && home && <CircleCheck className={desk.success} size={21} />} {request.title}
            {typeof request.requestData?.amount === 'number'
              ? ' · $' + request.requestData.amount.toLocaleString('en-US')
              : ''}
          </h2>
          <p>{message}</p>
        </div>
        {editing && (
          <label>
            Reason for Charlie
            <textarea maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
        <div className={desk.buttons}>
          {finished && home && (
            <button disabled={busy} onClick={restart}>
              Try another scenario
            </button>
          )}
          <button
            key={email + step.id + label}
            type="button"
            className="touch-manipulation"
            aria-busy={busy}
            disabled={busy || (!!editing && !reason.trim())}
            onClick={() => {
              if (finished && !home) return switchRole(request.requesterEmail);
              if (!pending) return inspect();
              if (email !== reviewer) return switchRole(reviewer);
              if (decline) return reject(step.id, reason.trim());
              approve(step.id);
            }}
          >
            {busy ? busyLabel : label}
          </button>
        </div>
      </div>
      <Tracker request={request} />
    </section>
  );
}
