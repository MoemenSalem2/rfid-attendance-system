import React from 'react';
import { useI18n } from '@/lib/i18n-context';
import { UsosCard } from '@/components/ui/usos-card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface HeatmapData {
  location: string;
  count: number;
}

interface CampusHeatmapProps {
  data: HeatmapData[];
}

export function CampusHeatmap({ data }: CampusHeatmapProps) {
  const { t } = useI18n();

  // Helper to determine color based on traffic count
  const getZoneColor = (locationName: string) => {
    const entry = data.find(d => d.location.toLowerCase().includes(locationName.toLowerCase()));
    const count = entry ? entry.count : 0;
    
    if (count === 0) return 'fill-muted/30 stroke-border';
    if (count < 10) return 'fill-blue-500/40 stroke-blue-500';
    if (count < 30) return 'fill-yellow-500/50 stroke-yellow-500';
    if (count < 50) return 'fill-orange-500/60 stroke-orange-500';
    return 'fill-red-500/70 stroke-red-500';
  };

  const getZoneCount = (locationName: string) => {
    const entry = data.find(d => d.location.toLowerCase().includes(locationName.toLowerCase()));
    return entry ? entry.count : 0;
  };

  const zones = [
    { id: 'main', name: 'Main Hall', x: 300, y: 350, width: 200, height: 150 },
    { id: 'library', name: 'Library', x: 50, y: 50, width: 200, height: 450 },
    { id: 'labs', name: 'Laboratories', x: 550, y: 50, width: 200, height: 200 },
    { id: 'cafe', name: 'Cafeteria', x: 550, y: 300, width: 200, height: 200 },
    { id: 'admin', name: 'Admin Block', x: 300, y: 50, width: 200, height: 250 },
  ];

  return (
    <UsosCard title={t('Live Campus Traffic Heatmap')} headerColor="gray">
      <div className="p-4 flex flex-col items-center">
        <div className="w-full max-w-3xl aspect-[4/3] bg-background border rounded-xl overflow-hidden relative shadow-inner">
          <TooltipProvider delayDuration={100}>
            <svg 
              viewBox="0 0 800 600" 
              className="w-full h-full"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Background Grid */}
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" className="text-muted/20" strokeWidth="1"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* Campus Zones */}
              {zones.map(zone => (
                <Tooltip key={zone.id}>
                  <TooltipTrigger asChild>
                    <g className="cursor-pointer transition-transform hover:-translate-y-1 hover:shadow-lg duration-200 origin-center">
                      <rect 
                        x={zone.x} 
                        y={zone.y} 
                        width={zone.width} 
                        height={zone.height} 
                        rx="12"
                        className={`transition-colors duration-500 stroke-2 ${getZoneColor(zone.name)} hover:brightness-110`}
                      />
                      <text 
                        x={zone.x + zone.width / 2} 
                        y={zone.y + zone.height / 2} 
                        textAnchor="middle" 
                        dominantBaseline="middle"
                        className="fill-foreground font-semibold text-sm pointer-events-none"
                      >
                        {t(zone.name)}
                      </text>
                      <text 
                        x={zone.x + zone.width / 2} 
                        y={zone.y + zone.height / 2 + 20} 
                        textAnchor="middle" 
                        dominantBaseline="middle"
                        className="fill-foreground/70 text-xs pointer-events-none"
                      >
                        {getZoneCount(zone.name)} {t('scans')}
                      </text>
                    </g>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="font-bold">{t(zone.name)}</p>
                    <p className="text-sm">{getZoneCount(zone.name)} {t('active scans today')}</p>
                  </TooltipContent>
                </Tooltip>
              ))}

              {/* Corridors / Connectors */}
              <path d="M 250 275 L 300 275" className="stroke-border stroke-[10] fill-none" />
              <path d="M 500 275 L 550 275" className="stroke-border stroke-[10] fill-none" />
              <path d="M 250 400 L 300 400" className="stroke-border stroke-[10] fill-none" />
              <path d="M 500 400 L 550 400" className="stroke-border stroke-[10] fill-none" />
              
            </svg>
          </TooltipProvider>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap justify-center gap-4 mt-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-muted/30 border border-border" /> {t('Empty (0)')}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500/40 border border-blue-500" /> {t('Low (1-9)')}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500/50 border border-yellow-500" /> {t('Medium (10-29)')}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-orange-500/60 border border-orange-500" /> {t('High (30-49)')}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500/70 border border-red-500" /> {t('Very High (50+)')}
          </div>
        </div>
      </div>
    </UsosCard>
  );
}
