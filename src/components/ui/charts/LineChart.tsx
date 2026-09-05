import React from 'react';

interface DataPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: DataPoint[];
  comparisonData?: DataPoint[];
  height?: number;
  className?: string;
}

export const LineChart: React.FC<LineChartProps> = ({ 
  data, 
  comparisonData, 
  height = 200,
  className = ''
}) => {
  if (!data || data.length === 0) return <div className="h-full flex items-center justify-center text-slate-400 text-sm">No data available</div>;

  const maxVal = Math.max(
    ...data.map(d => d.value),
    ...(comparisonData ? comparisonData.map(d => d.value) : [0])
  );
  
  // padding for top and bottom
  const paddedMax = maxVal * 1.1 || 10;
  
  const width = 1000; // viewBox width
  const stepX = width / Math.max(data.length - 1, 1);
  
  const getCoordinates = (points: DataPoint[]) => {
    return points.map((p, i) => {
      const x = i * stepX;
      const y = height - (p.value / paddedMax) * height;
      return `${x},${y}`;
    }).join(' ');
  };

  const mainPath = getCoordinates(data);
  const compPath = comparisonData ? getCoordinates(comparisonData) : '';

  return (
    <div className={`relative w-full ${className}`} style={{ height }}>
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className="w-full h-full overflow-visible"
        preserveAspectRatio="none"
      >
        {/* Comparison line */}
        {comparisonData && (
          <polyline
            fill="none"
            stroke="var(--color-platform-dark)"
            strokeWidth="2"
            strokeDasharray="5,5"
            strokeOpacity="0.3"
            points={compPath}
            className="transition-all duration-500 ease-in-out"
          />
        )}
        
        {/* Main Line */}
        <polyline
          fill="none"
          stroke="var(--color-platform-accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={mainPath}
          className="transition-all duration-500 ease-in-out drop-shadow-sm"
        />
        
        {/* Fill Gradient (Optional) */}
        <linearGradient id="gradient-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-platform-accent)" stopOpacity="0.1" />
          <stop offset="100%" stopColor="var(--color-platform-accent)" stopOpacity="0" />
        </linearGradient>
        <polygon 
          fill="url(#gradient-fill)" 
          points={`0,${height} ${mainPath} ${width},${height}`} 
          className="transition-all duration-500 ease-in-out"
        />
        
        {/* Data points */}
        {data.map((p, i) => {
          const x = i * stepX;
          const y = height - (p.value / paddedMax) * height;
          return (
            <circle 
              key={i} 
              cx={x} 
              cy={y} 
              r="4" 
              fill="white" 
              stroke="var(--color-platform-accent)" 
              strokeWidth="2" 
              className="hover:r-6 cursor-pointer transition-all duration-200"
            />
          );
        })}
      </svg>
      
      {/* X-Axis labels */}
      <div className="absolute top-full left-0 right-0 flex justify-between text-[10px] text-slate-400 mt-2">
        {data.map((d, i) => (
          <div key={i} className={i === 0 || i === data.length - 1 || i === Math.floor(data.length / 2) ? 'visible' : 'hidden md:block'}>
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
};
