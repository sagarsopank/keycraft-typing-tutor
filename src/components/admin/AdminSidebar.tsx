import React from 'react';
import { LayoutDashboard, Users, Activity, Keyboard, Server } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export type AdminSection = 'overview' | 'users' | 'visitors' | 'practice' | 'system';

interface AdminSidebarProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
}

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', desc: 'KPIs & daily trends', icon: LayoutDashboard },
  { id: 'users', label: 'Users', desc: 'Search & accounts', icon: Users },
  { id: 'visitors', label: 'Visitors', desc: 'Traffic & session time', icon: Activity },
  { id: 'practice', label: 'Practice Stats', desc: 'Lessons & global WPM', icon: Keyboard },
  { id: 'system', label: 'System & Info', desc: 'Health & admin setup', icon: Server }
];

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  onSelectSection
}) => {
  const { isClay } = useTheme();

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="kc-admin-sidebar rounded-[24px] glass-card shadow-sm p-2.5 lg:p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              data-active={active}
              className={`kc-admin-nav flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition whitespace-nowrap lg:whitespace-normal shrink-0 ${
                active
                  ? (isClay
                    ? 'kc-color-primary kc-border clay-pill-press bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/80 shadow-[inset_-2px_-2px_5px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.1)]'
                    : 'kc-action-accent bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_6px_16px_rgba(22,139,255,0.3)]')
                  : (isClay
                  ? 'kc-text hover:bg-[#ADD8E6]/50'
                  : 'kc-text hover:bg-blue-50/70')
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? (isClay ? 'kc-color-primary text-[#1F2937]' : 'kc-color-primary text-white') : 'kc-accent-text'
                }`}
              />
              <div>
                <div className="text-xs font-bold leading-tight">{item.label}</div>
                <div
                  className={`text-[10px] hidden lg:block mt-0.5 ${
                    active ? (isClay ? 'kc-color-primary text-[#374151]' : 'kc-color-accent text-sky-100') : 'kc-muted'
                  }`}
                >
                  {item.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
};
