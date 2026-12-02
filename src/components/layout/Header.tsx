import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell, Check, HelpCircle, User as UserIcon, 
  Calendar, Shield, LogOut, Lock
} from 'lucide-react';
import { User, AppNotification, RegistrationWindow } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useRealtimeSubscription } from '../../services/realtime.ts';

interface HeaderProps {
  currentUser: User;
  portalType: 'ec' | 'leadership';
  onSignOut: () => void;
  activeWindow: RegistrationWindow | null;
  onOpenCalcHelp: () => void;
  activeTab: string;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  portalType,
  onSignOut,
  activeWindow,
  onOpenCalcHelp,
  activeTab,
}) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);

  const loadNotifications = async () => {
    try {
      const list = await api.getNotifications();
      setNotifications(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadNotifications();

    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [currentUser]);

  useRealtimeSubscription(
    [
      'submission:created',
      'submission:updated',
      'submissions:cleared',
      'account_request:created',
      'account_request:updated',
      'notification:updated',
      'sync:reconnected',
    ],
    () => {
      loadNotifications();
    }
  );

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAsRead = async (id: string) => {
    await api.markNotificationRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const getBreadcrumbTitle = () => {
    switch (activeTab) {
      case 'ec-dashboard': return 'Personal Counselor Dashboard';
      case 'ec-submit': return 'Submit Student Registration';
      case 'ec-submissions': return 'Counselor Submission History';
      case 'tl-dashboard': return 'Team Lead Oversight & Performance';
      case 'tl-reviews': return 'Verification & Review Queue';
      case 'leadership-overview': return 'Executive Leadership Analytics';
      case 'historical-analytics': return 'Longitudinal Term Trends & Improvers';
      case 'reports': return 'Impact Reports & Spreadsheet Exports';
      case 'reconciliation': return 'Official SIS Registration Reconciliation';
      case 'admin-windows': return 'Registration Window Configuration';
      case 'admin-users': return 'Personnel Accounts & Department Teams';
      case 'admin-attribution': return 'App Settings & Feature Controls';
      case 'admin-audit': return 'Institutional Security Audit Trail';
      default: return 'Registration Performance Tracker';
    }
  };

  return (
    <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-6 shrink-0 z-30">
      {/* Zone 1: Context Breadcrumb & Portal Identifier */}
      <div className="flex items-center gap-3">
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
          portalType === 'ec'
            ? 'bg-blue-50 text-blue-700 border border-blue-200'
            : 'bg-slate-900 text-white'
        }`}>
          {portalType === 'ec' ? 'Counselor Portal' : 'Executive Leadership Suite'}
        </span>

        <span className="text-slate-300">/</span>

        <span className="text-xs font-bold text-slate-800 tracking-tight whitespace-nowrap">
          {getBreadcrumbTitle()}
        </span>

        {activeWindow && (
          <div className="hidden xl:flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700 whitespace-nowrap">
            <Calendar className="w-3 h-3 text-slate-500" />
            <span>{activeWindow.name}</span>
            <span className="text-slate-400">·</span>
            <span className="text-emerald-700 font-bold">{activeWindow.status.toUpperCase()}</span>
          </div>
        )}
      </div>

      {/* Zone 2 & 3: Actions & Authenticated Account */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Calculation Guide Button */}
        <button
          onClick={onOpenCalcHelp}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
          title="View official metric calculation methodology"
        >
          <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden md:inline">Calculations</span>
        </button>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
            title="Notification Center"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-600 ring-2 ring-white" />
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
                <span className="text-xs font-bold text-slate-800">Department Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">No notifications</div>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs hover:bg-slate-50 transition-colors ${!n.read ? 'bg-blue-50/40' : ''}`}
                      onClick={() => !n.read && handleMarkAsRead(n.id)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`font-semibold ${!n.read ? 'text-slate-900' : 'text-slate-700'}`}>
                          {n.title}
                        </span>
                        {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0 mt-1" />}
                      </div>
                      <p className="text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {new Date(n.createdAt).toLocaleDateString()} · {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Identity Pill */}
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50">
          <div className="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
            {currentUser.name.split(' ').map(n => n[0]).join('')}
          </div>
          <div className="hidden sm:block text-left">
            <span className="text-xs font-bold text-slate-900 block leading-tight">
              {currentUser.name}
            </span>
            <span className="text-[10px] text-slate-500 block leading-tight">
              {currentUser.role === 'ec' ? 'Counselor' : currentUser.role === 'team_lead' ? 'Team Lead' : currentUser.title}
            </span>
          </div>
        </div>

        {/* Explicit Sign Out / Exit Portal Button */}
        <button
          onClick={onSignOut}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
          title="Sign out of current portal"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
};
