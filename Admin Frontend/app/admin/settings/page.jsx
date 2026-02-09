'use client';

import { useRouter } from 'next/navigation';
import { useTheme } from '@/app/contexts/ThemeContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';
import {
  MdSettings,
  MdAttachMoney,
  MdViewList,
  MdSecurity,
  MdNotifications,
  MdArrowForward,
  MdInfo
} from 'react-icons/md';

export default function SettingsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const settingsCards = [
    {
      title: 'Platform Fee',
      description: 'Configure platform commission percentage',
      icon: MdAttachMoney,
      path: '/admin/settings/platform-fee',
      color: '#10b981',
      colorRgb: '16, 185, 129'
    },
    {
      title: 'All Settings',
      description: 'View complete platform configuration',
      icon: MdViewList,
      path: '/admin/settings/all',
      color: accentHex,
      colorRgb: accentRgb
    }
  ];

  return (
    <PageTemplate 
      title="Platform Settings" 
      subtitle="Configure and manage your platform settings"
      icon={MdSettings}
    >
      <div className="space-y-8">

        {/* Info Banner */}
        <div
          className="p-4 rounded-xl border-l-4 shadow-md"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08), rgba(255, 255, 255, 0.95))`,
            borderColor: accentHex
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{
                background: accentHex
              }}
            >
              <MdInfo className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold" style={{ color: accentHex }}>Settings Overview</h4>
              <p className="text-sm text-zinc-700">
                Manage platform configurations, fees, and system-wide settings
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdSettings className="w-6 h-6" style={{ color: accentHex }} />
            Quick Access
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Total Settings"
              value="2"
              change="Available sections"
              icon={MdSettings}
              variant="blue"
            />
            <StatCard
              title="Platform Fee"
              value="Active"
              change="Commission enabled"
              icon={MdAttachMoney}
              variant="green"
            />
            <StatCard
              title="Security"
              value="Protected"
              change="All settings secured"
              icon={MdSecurity}
              variant="purple"
            />
          </div>
        </div>

        {/* Settings Cards */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdViewList className="w-6 h-6" style={{ color: accentHex }} />
            Settings Categories
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {settingsCards.map((setting, index) => (
              <div
                key={index}
                onClick={() => router.push(setting.path)}
                className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden cursor-pointer transform transition-all hover:scale-[1.02] hover:shadow-3xl group"
                style={{
                  background: `linear-gradient(135deg, rgba(${setting.colorRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${setting.colorRgb}, 0.05) 100%)`,
                  borderColor: `rgba(${setting.colorRgb}, 0.2)`,
                  boxShadow: `0 20px 60px rgba(${setting.colorRgb}, 0.15)`,
                }}
              >
                {/* Decorative gradient bar */}
                <div
                  className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl transition-all group-hover:h-2"
                  style={{
                    background: `linear-gradient(90deg, ${setting.color}, ${setting.color})`,
                  }}
                />

                <div className="flex items-center gap-4">
                  {/* Icon */}
                  <div
                    className="w-16 h-16 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"
                    style={{
                      background: `linear-gradient(135deg, ${setting.color}, ${setting.color})`,
                      boxShadow: `0 8px 20px rgba(${setting.colorRgb}, 0.3)`,
                    }}
                  >
                    <setting.icon className="w-8 h-8 text-white" />
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-zinc-900 mb-1 flex items-center gap-2">
                      {setting.title}
                      <MdArrowForward 
                        className="w-5 h-5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" 
                        style={{ color: setting.color }}
                      />
                    </h3>
                    <p className="text-sm text-zinc-600">
                      {setting.description}
                    </p>
                  </div>
                </div>

                {/* Hover effect indicator */}
                <div 
                  className="absolute bottom-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition-opacity"
                  style={{
                    background: setting.color
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Additional Info */}
        <div
          className="rounded-xl p-6 border"
          style={{
            background: 'rgba(255, 255, 255, 0.6)',
            borderColor: `rgba(${accentRgb}, 0.15)`,
          }}
        >
          <div className="flex items-center gap-3 mb-3">
            <MdNotifications className="w-6 h-6" style={{ color: accentHex }} />
            <h4 className="font-bold text-zinc-900">Important Notes</h4>
          </div>
          <ul className="space-y-2 text-sm text-zinc-700">
            <li className="flex items-start gap-2">
              <span style={{ color: accentHex }}>•</span>
              <span>Changes to platform settings may affect all users and transactions</span>
            </li>
            <li className="flex items-start gap-2">
              <span style={{ color: accentHex }}>•</span>
              <span>Only super admins can modify critical platform settings</span>
            </li>
            <li className="flex items-start gap-2">
              <span style={{ color: accentHex }}>•</span>
              <span>All configuration changes are logged for security and audit purposes</span>
            </li>
          </ul>
        </div>

      </div>
    </PageTemplate>
  );
}
