import { useEffect, useState } from 'react';
import type { TikTokStudioOverlayConfig, WallpaperPreset } from '../types';

export interface WallpaperOption {
  id: WallpaperPreset;
  name: string;
  previewStyle: React.CSSProperties;
}

export const WALLPAPER_PRESETS: WallpaperOption[] = [
  {
    id: 'transparent',
    name: 'Transparan',
    previewStyle: {
      backgroundImage:
        'linear-gradient(45deg, rgba(255,255,255,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.12) 75%)',
      backgroundSize: '12px 12px',
      backgroundColor: '#0f172a'
    }
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    previewStyle: {
      background:
        'radial-gradient(circle at 20% 20%, rgba(6,182,212,0.55), transparent 55%), radial-gradient(circle at 80% 80%, rgba(217,70,239,0.55), transparent 55%), linear-gradient(135deg, #070b1e 0%, #140c2e 100%)'
    }
  },
  {
    id: 'galaxy-nebula',
    name: 'Galaxy Nebula',
    previewStyle: {
      background:
        'radial-gradient(circle at 75% 25%, rgba(139,92,246,0.65), transparent 50%), radial-gradient(circle at 25% 75%, rgba(56,189,248,0.45), transparent 55%), linear-gradient(160deg, #050816 0%, #1b103a 55%, #090d24 100%)'
    }
  },
  {
    id: 'inferno-dark',
    name: 'Inferno Fire',
    previewStyle: {
      background:
        'radial-gradient(circle at 50% 85%, rgba(249,115,22,0.6), transparent 55%), radial-gradient(circle at 25% 20%, rgba(244,63,94,0.45), transparent 50%), linear-gradient(180deg, #16070c 0%, #2b0d14 55%, #0d060a 100%)'
    }
  },
  {
    id: 'sakura-night',
    name: 'Sakura Night',
    previewStyle: {
      background:
        'radial-gradient(circle at 20% 25%, rgba(244,114,182,0.55), transparent 55%), radial-gradient(circle at 85% 70%, rgba(192,132,252,0.5), transparent 55%), linear-gradient(160deg, #1b0d29 0%, #2a1238 55%, #110c21 100%)'
    }
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    previewStyle: {
      background:
        'radial-gradient(circle at 50% 15%, rgba(245,158,11,0.5), transparent 55%), radial-gradient(circle at 80% 85%, rgba(217,119,6,0.35), transparent 50%), linear-gradient(180deg, #1c1306 0%, #0f0d16 65%, #09090e 100%)'
    }
  }
];

export function OverlayWallpaperLayer({
  config
}: {
  config?: Partial<TikTokStudioOverlayConfig>;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [config?.wallpaperUrl]);

  const preset = config?.wallpaperPreset || 'transparent';
  if (preset === 'transparent') return null;

  const opacity = Math.max(0, Math.min(100, config?.wallpaperOpacity ?? 90)) / 100;
  const blur = Math.max(0, Math.min(24, config?.wallpaperBlur ?? 0));

  if (preset === 'custom' && config?.wallpaperUrl && !imgError) {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        style={{ opacity }}
      >
        <img
          src={config.wallpaperUrl}
          alt="Overlay Wallpaper"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full scale-105 object-cover"
          style={{ filter: blur > 0 ? `blur(${blur}px)` : undefined }}
        />
        <div className="absolute inset-0 bg-black/25" />
      </div>
    );
  }

  const found = WALLPAPER_PRESETS.find((w) => w.id === preset);
  if (!found) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{
        ...found.previewStyle,
        opacity,
        filter: blur > 0 ? `blur(${blur}px)` : undefined
      }}
    >
      {preset === 'cyber-neon' && <div className="cyber-grid-bg h-full w-full opacity-70" />}
    </div>
  );
}
