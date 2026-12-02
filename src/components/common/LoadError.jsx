import { CloudOff } from 'lucide-react';
import EmptyState from './EmptyState.jsx';
import { friendlyError } from '../../utils/errors.js';

export default function LoadError({ error, onRetry }) {
  return (
    <EmptyState icon={CloudOff} title="Your library could not be loaded" text={friendlyError(error)}>
      <button className="btn primary" onClick={onRetry}>Try again</button>
    </EmptyState>
  );
}
