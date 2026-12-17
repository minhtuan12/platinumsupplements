import AdminDashboard from './AdminDashboard';

export const metadata = {
  title: 'Quản trị | Platinum Supplements',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard initialTab="overview" />;
}
