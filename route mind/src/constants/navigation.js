import {
  LayoutDashboard,
  BarChart3,
  Users,
  UserRound,
  Route,
  ClipboardList,
  FileText,
  CalendarCheck,
  Bell,
  Settings,
  BrainCircuit,
  Navigation,
  MapPin,
  PackageCheck,
  Upload,
  History,
  UserCog,
  Truck,
  Package,
  LifeBuoy,
  Search,
  MessageSquare,
  Siren,
} from 'lucide-react';

import { USER_ROLES } from './roles';

/**
 * Navigation configuration for each user role.
 * Structure: { label, items: [{ name, path, icon }] }
 */

export const NAV_ITEMS = {
  [USER_ROLES.ADMIN]: {
    primary: [
      { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
      { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
      { name: 'Salesmen', path: '/admin/salesmen', icon: Users },
      { name: 'Customers', path: '/admin/customers', icon: UserRound },
      { name: 'Routes', path: '/admin/routes', icon: Route },
      { name: 'Algorithm Benchmark', path: '/admin/benchmark', icon: BrainCircuit },
      { name: 'Assignments', path: '/admin/assignments', icon: ClipboardList },
      { name: 'Reports', path: '/admin/reports', icon: FileText },
      { name: 'Attendance', path: '/admin/attendance', icon: CalendarCheck },
      { name: 'Notifications', path: '/admin/notifications', icon: Bell },
      { name: 'AI Insights', path: '/admin/ai-insights', icon: BrainCircuit },
      { name: 'Vehicles', path: '/admin/vehicles', icon: Truck },
      { name: 'Tasks', path: '/admin/tasks', icon: ClipboardList },
      { name: 'Deliveries', path: '/admin/deliveries', icon: PackageCheck },
      { name: 'Chat', path: '/admin/chat', icon: MessageSquare },
      { name: 'Emergency', path: '/admin/emergency', icon: Siren },
      { name: 'Search', path: '/admin/search', icon: Search },
    ],
    secondary: [
      { name: 'Settings', path: '/admin/settings', icon: Settings },
    ],
  },
  [USER_ROLES.DRIVER]: {
    primary: [
      { name: 'Dashboard', path: '/driver', icon: LayoutDashboard },
      { name: 'Today Route', path: '/driver/routes', icon: Route },
      { name: 'Navigation', path: '/driver/navigation', icon: Navigation },
      { name: 'Deliveries', path: '/driver/deliveries', icon: PackageCheck },
      { name: 'Live GPS', path: '/driver/live-gps', icon: MapPin },
      { name: 'Upload Proof', path: '/driver/proof', icon: Upload },
      { name: 'Attendance', path: '/driver/attendance', icon: CalendarCheck },
      { name: 'History', path: '/driver/history', icon: History },
      { name: 'Notifications', path: '/driver/notifications', icon: Bell },
    ],
    secondary: [
      { name: 'Profile', path: '/driver/profile', icon: UserCog },
    ],
  },
  [USER_ROLES.SALESMAN]: {
    primary: [
      { name: 'Dashboard', path: '/salesman', icon: LayoutDashboard },
      { name: 'Customers', path: '/salesman/customers', icon: UserRound },
      { name: 'Routes', path: '/salesman/routes', icon: Route },
      { name: 'Orders & Deliveries', path: '/salesman/orders', icon: PackageCheck },
      { name: 'Live GPS', path: '/salesman/live-gps', icon: MapPin },
      { name: 'Chat', path: '/salesman/chat', icon: MessageSquare },
      { name: 'Emergency SOS', path: '/salesman/sos', icon: Siren },
      { name: 'Notifications', path: '/salesman/notifications', icon: Bell },
    ],
    secondary: [
      { name: 'Profile', path: '/salesman/profile', icon: UserCog },
    ],
  },
  [USER_ROLES.CUSTOMER]: {
    primary: [
      { name: 'Track Delivery', path: '/customer', icon: Package },
      { name: 'ETA & Status', path: '/customer/eta', icon: Truck },
      { name: 'Order History', path: '/customer/orders', icon: ClipboardList },
      { name: 'Messages', path: '/customer/chat', icon: MessageSquare },
      { name: 'Notifications', path: '/customer/notifications', icon: Bell },
    ],
    secondary: [
      { name: 'Profile', path: '/customer/profile', icon: UserCog },
      { name: 'Support', path: '/customer/support', icon: LifeBuoy },
    ],
  },
};

export const getNavItems = (role) => NAV_ITEMS[role] || { primary: [], secondary: [] };

export const DEFAULT_ROUTES = {
  [USER_ROLES.ADMIN]: '/admin',
  [USER_ROLES.DRIVER]: '/driver',
  [USER_ROLES.SALESMAN]: '/salesman',
  [USER_ROLES.CUSTOMER]: '/customer',
};