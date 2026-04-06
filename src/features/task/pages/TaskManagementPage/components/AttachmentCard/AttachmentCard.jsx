import React from 'react';
import { formatBytes, formatRelativeTime, resolveApiAssetUrl } from '../../../../../../shared/lib/formatters';

export default function AttachmentCard({ attachment }) {
  const asset = attachment.asset;
  const assetUrl = resolveApiAssetUrl(asset?.url);
  const downloadUrl = resolveApiAssetUrl(asset?.download_url || asset?.url);

  return (
    <article className="tm-attachment-card">
      {asset?.is_image ? (
        <a href={assetUrl} target="_blank" rel="noreferrer" className="tm-attachment-preview-link">
          <img src={assetUrl} alt={asset.original_file_name || 'Task attachment'} className="tm-attachment-image" />
        </a>
      ) : (
        <div className="tm-file-icon" aria-hidden="true">📎</div>
      )}

      <div className="tm-attachment-copy">
        <strong>{asset?.original_file_name || 'Attachment'}</strong>
        <p>
          Uploaded by {attachment.uploaded_by?.name || 'Unknown'} · {formatRelativeTime(attachment.uploaded_at)}
        </p>
        <div className="tm-attachment-meta">
          <span>{formatBytes(asset?.size || 0)}</span>
          <span>{asset?.content_type || 'file'}</span>
        </div>
        <div className="tm-attachment-actions">
          <a href={assetUrl} target="_blank" rel="noreferrer" className="tm-inline-link">Open</a>
          <a href={downloadUrl} target="_blank" rel="noreferrer" className="tm-inline-link">Download</a>
        </div>
      </div>
    </article>
  );
}
