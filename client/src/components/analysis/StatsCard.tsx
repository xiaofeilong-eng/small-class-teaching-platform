import { cn } from '@/lib/utils';

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  color?: 'blue' | 'green' | 'red' | 'orange' | 'purple';
  tooltip?: string;
  size?: 'sm' | 'md';
}

const colorMap = {
  blue: 'bg-blue-50 text-blue-600 border-blue-200',
  green: 'bg-green-50 text-green-600 border-green-200',
  red: 'bg-red-50 text-red-600 border-red-200',
  orange: 'bg-orange-50 text-orange-600 border-orange-200',
  purple: 'bg-purple-50 text-purple-600 border-purple-200',
};

export default function StatsCard({ label, value, sub, color = 'blue', tooltip, size = 'md' }: Props) {
  return (
    <div className={cn('rounded-lg border p-3', colorMap[color])} title={tooltip}>
      <p className={cn('font-bold', size === 'sm' ? 'text-lg' : 'text-2xl')}>{value}</p>
      <p className="text-xs opacity-80">{label}</p>
      {sub && <p className="text-xs opacity-60 mt-0.5">{sub}</p>}
    </div>
  );
}
