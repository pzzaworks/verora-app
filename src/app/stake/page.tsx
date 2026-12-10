import { permanentRedirect } from 'next/navigation';

/** Staking lives on each agent page and in the dashboard; old /stake links move to the dashboard for good */
export default function StakePage() {
  permanentRedirect('/dashboard');
}
