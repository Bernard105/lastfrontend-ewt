import React from 'react';
import InlineHelp from '../InlineHelp/InlineHelp';
import { classNames } from '../../lib/formatters';

export default function TitleWithHelp({
  title,
  helpText = '',
  className = '',
}) {
  return (
    <span className={classNames('ui-title-with-help', className)}>
      <span>{title}</span>
      {helpText ? <InlineHelp text={helpText} inline /> : null}
    </span>
  );
}
