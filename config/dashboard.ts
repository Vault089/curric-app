import {
  LineChart,
  Package,
  Package2,
  Settings,
  ShoppingCart,
  Users2,
  Inbox,
  FileText,
  Briefcase,
  Send,
  User,
  Users,
  CreditCard
} from 'lucide-react';

export interface NavItem {
  href: string;
  icon: keyof typeof iconComponents;
  label: string;
  disabled?: boolean;
  role?: 'teacher' | 'school';
}

export const iconComponents = {
  Inbox,
  ShoppingCart,
  FileText,
  Package,
  Users2,
  LineChart,
  Briefcase,
  Send,
  User,
  Users,
  CreditCard
};

export const navConfig: NavItem[] = [
  { href: '/dashboard/applicants', icon: 'Users', label: 'Applicants', role: 'school' },
  { href: '/dashboard/applications', icon: 'Send', label: 'My Applications', role: 'teacher' },
  { href: '/dashboard/jobs', icon: 'Briefcase', label: 'Job Listings', role: 'school' },
  { href: '/dashboard/profile', icon: 'User', label: 'My Profile' },
  { href: '/dashboard/billing', icon: 'CreditCard', label: 'Plan and billing', role: 'teacher' },
];
