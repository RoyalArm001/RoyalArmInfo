import HayLingoApp from '../../../features/armeng/HayLingoApp';

export const dynamic = 'force-dynamic';

export default function HayLingoGuestPage() {
  return <HayLingoApp initialTab="Dashboard" guestMode />;
}
