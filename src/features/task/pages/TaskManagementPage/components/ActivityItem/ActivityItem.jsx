import React from 'react';
import InitialAvatar from '../../../../../../shared/ui/InitialAvatar/InitialAvatar';
import StatusBadge from '../../../../../../shared/ui/StatusBadge/StatusBadge';
import { formatDateTime } from '../../../../../../shared/lib/formatters';

export default function ActivityItem({ activity }) {
  return (
    <article className="tm-activity-item">
      <InitialAvatar name={activity.actor?.name || activity.activity_type} size="md" />
      <div className="tm-activity-copy">
        <div className="tm-activity-top">
          <strong>{activity.actor?.name || 'System activity'}</strong>
          <StatusBadge tone="neutral">{activity.activity_type?.replace(/_/g, ' ')}</StatusBadge>
        </div>
        <p>{activity.message}</p>
        <small>{formatDateTime(activity.created_at)}</small>
      </div>
    </article>
  );
}
