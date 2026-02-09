import { MdTrendingUp, MdTrendingDown } from 'react-icons/md';

const StatsCard = ({ title, value, change, icon: Icon, color = '#3b82f6', prefix = '', suffix = '' }) => {
  const isPositive = change >= 0;

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {prefix}{typeof value === 'number' ? value.toLocaleString() : value}{suffix}
          </p>
        </div>
        {Icon && (
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${color}20` }}
          >
            <Icon className="w-6 h-6" style={{ color }} />
          </div>
        )}
      </div>
      
      {change !== undefined && (
        <div className="flex items-center gap-1">
          {isPositive ? (
            <MdTrendingUp className="w-4 h-4 text-green-600" />
          ) : (
            <MdTrendingDown className="w-4 h-4 text-red-600" />
          )}
          <span className={`text-sm font-semibold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {Math.abs(change)}%
          </span>
          <span className="text-sm text-gray-500">vs last period</span>
        </div>
      )}
    </div>
  );
};

export default StatsCard;


