// Activity log: every change made in the staff panel (who, what, when).
import { now } from './util.js';
import { AuditLog, User, nextId } from './models.js';

export async function audit(actor, action, targetType, targetId, summary) {
  await AuditLog.create({
    id: await nextId('audit_log'),
    actor_id: actor?.id ?? null,
    action,
    target_type: targetType || '',
    target_id: String(targetId ?? ''),
    summary: String(summary || '').slice(0, 500),
    created_at: now(),
  });
}

export async function auditRows({ targetType, targetId, limit = 50, offset = 0 } = {}) {
  const filter = targetType ? { target_type: targetType, target_id: String(targetId) } : {};
  const rows = await AuditLog.find(filter).sort({ id: -1 }).skip(offset).limit(limit).lean();
  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))];
  const actors = actorIds.length ? await User.find({ id: { $in: actorIds } }).lean() : [];
  const actorMap = new Map(actors.map((u) => [u.id, u]));

  return rows.map((a) => {
    const actor = a.actor_id ? actorMap.get(a.actor_id) : null;
    return {
      id: a.id,
      action: a.action,
      targetType: a.target_type,
      targetId: a.target_id,
      summary: a.summary,
      actor: actor ? `${actor.name}${actor.email ? ` (${actor.email})` : ''}` : 'System',
      at: a.created_at,
    };
  });
}
