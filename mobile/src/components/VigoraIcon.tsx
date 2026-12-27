import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName = 'home' | 'workout' | 'coach' | 'nutrition' | 'progress' | 'profile' | 'chevron' | 'calendar' | 'target' | 'ruler' | 'scale' | 'settings' | 'book' | 'logout';

export function VigoraIcon({ name, color = '#102238', size = 24 }: { name: IconName; color?: string; size?: number }) {
  const common = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && <><Path d="M3 10.5 12 3l9 7.5v9a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z" {...common} /></>}
      {name === 'workout' && <><Path d="M7 12h10M2 12h2m16 0h2" {...common} /><Rect x={4} y={6} width={3} height={12} rx={1.2} {...common} /><Rect x={17} y={6} width={3} height={12} rx={1.2} {...common} /></>}
      {name === 'coach' && <><Path d="M12 2.5 14.7 9.3 21.5 12 14.7 14.7 12 21.5 9.3 14.7 2.5 12 9.3 9.3zM19 3v5m-2.5-2.5h5" {...common} /></>}
      {name === 'nutrition' && <><Path d="M6 3v7m-3-7v5a3 3 0 0 0 6 0V3M6 11v10m12-18c-3 1-4 5-4 10h4m0-10v18" {...common} /></>}
      {name === 'progress' && <><Path d="M4 4v16h16M7 15l5-5 4 3 5-7m-4 0h4v4" {...common} /></>}
      {name === 'profile' && <><Circle cx={12} cy={8} r={3.5} {...common} /><Path d="M4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2" {...common} /></>}
      {name === 'chevron' && <Path d="m9 18 6-6-6-6" {...common} />}
      {name === 'calendar' && <><Rect x={3} y={5} width={18} height={16} rx={2} {...common} /><Path d="M7 3v4m10-4v4M3 10h18" {...common} /></>}
      {name === 'target' && <><Circle cx={12} cy={12} r={9} {...common} /><Circle cx={12} cy={12} r={5.5} {...common} /><Circle cx={12} cy={12} r={1.7} {...common} /></>}
      {name === 'ruler' && <><Path d="m3 16 13-13 5 5L8 21zM13 6l2 2M10 9l2 2m-5 1 2 2" {...common} /></>}
      {name === 'scale' && <><Rect x={3} y={3} width={18} height={18} rx={3} {...common} /><Path d="M7 10a5 5 0 0 1 10 0m-5 0 2-3" {...common} /></>}
      {name === 'settings' && <><Path d="M9 3h6l.7 3 2.8 1 2-1 2 3.5-2 2.5 0 2 2 2.5-2 3.5-2-1-2.8 1-.7 3H9l-.7-3-2.8-1-2 1-2-3.5 2-2.5v-2l-2-2.5 2-3.5 2 1 2.8-1z" {...common} /><Circle cx={12} cy={12} r={3} {...common} /></>}
      {name === 'book' && <><Path d="M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2zM12 6v15" {...common} /></>}
      {name === 'logout' && <><Path d="M10 3H4v18h6m4-15 6 6-6 6m-6-6h12" {...common} /></>}
    </Svg>
  );
}
