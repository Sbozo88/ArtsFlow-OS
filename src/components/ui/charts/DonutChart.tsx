import React from 'react';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerSubLabel?: string;
  className?: string;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  data,
  size = 200,
  strokeWidth = 24,
  centerLabel,
  centerSubLabel,
  className = ''
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  
  const total = data.reduce((sum, item) => sum + item.value, 0);
  
  let currentOffset = 0;

  return (
    <div className={`relative flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {total === 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-platform-secondary)"
            strokeWidth={strokeWidth}
          />
        ) : (
          data.map((segment, index) => {
            const strokeDasharray = `${(segment.value / total) * circumference} ${circumference}`;
            const strokeDashoffset = -currentOffset;
            currentOffset += (segment.value / total) * circumference;
            
            // Add slight gap between segments if multiple
            const actualDasharray = data.length > 1 && segment.value > 0
              ? `${Math.max((segment.value / total) * circumference - 2, 0)} ${circumference}`
              : strokeDasharray;

            return (
              <circle
                key={index}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={strokeWidth}
                strokeDasharray={actualDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap={data.length === 1 ? 'round' : 'butt'}
                className="transition-all duration-500 ease-in-out hover:opacity-80 cursor-pointer"
              >
                <title>{`${segment.label}: ${segment.value}`}</title>
              </circle>
            );
          })
        )}
      </svg>
      
      {(centerLabel || centerSubLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          {centerLabel && <div className="text-3xl font-bold text-platform-dark">{centerLabel}</div>}
          {centerSubLabel && <div className="text-xs font-medium text-slate-500">{centerSubLabel}</div>}
        </div>
      )}
    </div>
  );
};
