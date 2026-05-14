import AppLayout from '../components/layout/AppLayout';
import SEOHead from '../components/shared/SEOHead';

export default function HomePage() {
  return (
    <>
      <SEOHead title="Chats" description="Your MitraX conversations" path="/" />
      <AppLayout />
    </>
  );
}
