'use client';

/**
 * Beautiful Admin Stats Card Component
 * 
 * Features:
 * - Gradient backgrounds
 * - Icon support
 * - Theme-aware
 * - Hover effects
 * - Trend indicators
 * - Click actions
 */
export default function AdminStatsCard({
  label,
  value,
  subtitle,
  icon: Icon,
  gradient = ['#3b82f6', '#2563eb'],
  primaryColor = '#3b82f6',
  trend,
  isDarkMode = false,
  onClick,
  className = '',
}) {
  return (
    <div
      onClick={onClick}
      className={`group relative rounded-2xl p-6 border-2 overflow-hidden transition-all duration-500 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
      style={{
        background: isDarkMode
          ? 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)'
          : `linear-gradient(135deg, ${gradient[0]}15 0%, ${gradient[1]}08 100%)`,
        borderColor: primaryColor + (isDarkMode ? '60' : '30'),
        boxShadow: isDarkMode ? `0 8px 32px rgba(0,0,0,0.4)` : '0 4px 20px rgba(0,0,0,0.08)',
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
          e.currentTarget.style.boxShadow = `0 20px 60px ${primaryColor}${isDarkMode ? '50' : '30'}`;
          e.currentTarget.style.borderColor = primaryColor;
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(0) scale(1)';
          e.currentTarget.style.boxShadow = isDarkMode ? `0 8px 32px rgba(0,0,0,0.4)` : '0 4px 20px rgba(0,0,0,0.08)';
          e.currentTarget.style.borderColor = primaryColor + (isDarkMode ? '60' : '30');
        }
      }}
    >
      {/* Shimmer effect */}
      <div
        className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"
        style={{
          background: `linear-gradient(90deg, transparent, ${primaryColor}15, transparent)`,
        }}
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <p
              className={`text-xs font-extrabold uppercase tracking-wider mb-3 ${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}
              style={{ color: primaryColor }}
            >
              {label}
            </p>
            <p
              className={`text-5xl font-extrabold mb-2 transition-all duration-300 group-hover:scale-105 ${
                isDarkMode ? 'text-white' : 'text-gray-900'
              }`}
            >
              {value}
            </p>
            {subtitle && (
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                {subtitle}
              </p>
            )}
          </div>
          {Icon && (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-500 group-hover:rotate-12 group-hover:scale-110"
              style={{
                background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`,
                boxShadow: `0 10px 30px ${primaryColor}40`,
              }}
            >
              <Icon className="w-9 h-9 text-white transition-all duration-300 group-hover:scale-125" />
            </div>
          )}
        </div>

        {trend !== undefined && (
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full ${
                trend >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'
              }`}
            >
              <span className={`text-sm font-bold ${trend >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                {trend >= 0 ? '+' : ''}
                {trend}%
              </span>
            </div>
            <span className={`text-xs font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              vs last period
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

