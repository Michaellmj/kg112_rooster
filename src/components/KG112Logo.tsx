import React, { useState, useEffect } from 'react';

interface KG112LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  customLogoUrl?: string | null;
}

export const KG112Logo: React.FC<KG112LogoProps> = ({ 
  className = '', 
  size = 'md',
  customLogoUrl
}) => {
  const [logoSrc, setLogoSrc] = useState<string | null>(customLogoUrl || null);

  useEffect(() => {
    if (customLogoUrl !== undefined) {
      setLogoSrc(customLogoUrl);
    } else {
      const saved = localStorage.getItem('church_roster_custom_logo');
      if (saved) {
        setLogoSrc(saved);
      }
    }
  }, [customLogoUrl]);

  const heightClass = 
    size === 'sm' ? 'h-9' : size === 'lg' ? 'h-14' : 'h-11';

  if (logoSrc) {
    return (
      <div className={`inline-flex items-center select-none ${heightClass} ${className}`}>
        <img
          src={logoSrc}
          alt="KG112 Logo"
          className="h-full w-auto max-w-[180px] object-contain rounded drop-shadow-sm"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center select-none ${heightClass} ${className}`}>
      <svg
        viewBox="0 0 220 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto drop-shadow-sm"
      >
        <defs>
          {/* Gold Cross Gradient */}
          <linearGradient id="goldCrossGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF176" />
            <stop offset="30%" stopColor="#FDD835" />
            <stop offset="70%" stopColor="#FBC02D" />
            <stop offset="100%" stopColor="#E65100" />
          </linearGradient>

          {/* Red Flame / Banner Gradient */}
          <linearGradient id="redBannerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF3D00" />
            <stop offset="40%" stopColor="#D50000" />
            <stop offset="100%" stopColor="#B71C1C" />
          </linearGradient>

          {/* Gold Ribbon Border Gradient */}
          <linearGradient id="goldBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFEE58" />
            <stop offset="50%" stopColor="#FDD835" />
            <stop offset="100%" stopColor="#F57F17" />
          </linearGradient>

          {/* Royal Blue Text Gradient */}
          <linearGradient id="blueTextGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0091EA" />
            <stop offset="50%" stopColor="#0277BD" />
            <stop offset="100%" stopColor="#01579B" />
          </linearGradient>

          {/* Drop Shadows */}
          <filter id="shadowCross" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.4" />
          </filter>
          <filter id="shadowBanner" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="3" stdDeviation="3" floodColor="#000" floodOpacity="0.35" />
          </filter>
          <filter id="shadowText" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="2" stdDeviation="1.5" floodColor="#002171" floodOpacity="0.5" />
          </filter>
        </defs>

        {/* 1. Red Flame / Wave Banner with Gold Border */}
        <g filter="url(#shadowBanner)">
          {/* Gold Outline Wave */}
          <path
            d="M 68 88 C 115 110 185 85 210 22 C 185 10 135 15 102 24 C 75 32 50 65 68 88 Z"
            fill="url(#goldBorderGrad)"
          />
          {/* Crimson Red Center Wave */}
          <path
            d="M 72 84 C 112 104 180 80 204 24 C 180 14 133 18 104 27 C 78 35 55 64 72 84 Z"
            fill="url(#redBannerGrad)"
          />
          {/* "KINGDOM FOR GLORY" text on arched top of banner */}
          <text
            x="146"
            y="26"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="7"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            letterSpacing="1.2"
          >
            KINGDOM FOR
          </text>
          <text
            x="146"
            y="34"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            letterSpacing="1.5"
          >
            GLORY
          </text>
        </g>

        {/* 2. Golden Artistic Cross on Left */}
        <g filter="url(#shadowCross)">
          {/* Vertical Beam of Cross with rugged artistic texture */}
          <path
            d="M 37 4 Q 45 4 47 10 L 44 26 L 50 28 L 43 36 L 45 52 L 49 54 L 44 65 L 47 80 L 42 98 L 38 95 L 39 78 L 36 68 L 38 52 L 35 34 L 39 28 L 36 10 Z"
            fill="url(#goldCrossGrad)"
          />
          {/* Horizontal Beam of Cross */}
          <path
            d="M 12 30 Q 15 23 24 25 L 35 24 L 38 18 L 45 20 L 47 25 L 68 23 Q 75 27 72 34 L 62 33 L 53 38 L 48 33 L 42 36 L 35 32 L 23 37 L 14 36 Z"
            fill="url(#goldCrossGrad)"
          />
          {/* Cross Inner Highlight Streaks */}
          <path
            d="M 40 10 L 42 45 L 40 85"
            stroke="#FFF9C4"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M 18 28 L 65 29"
            stroke="#FFF9C4"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>

        {/* 3. Bold Dynamic Blue Script "KG 112" */}
        <g filter="url(#shadowText)">
          {/* White Stroke / Border for KG 112 */}
          <text
            x="48"
            y="76"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinejoin="round"
            fontSize="44"
            fontFamily="'Brush Script MT', 'Segoe Script', 'Comic Sans MS', cursive, sans-serif"
            fontStyle="italic"
            fontWeight="900"
          >
            KG112
          </text>
          {/* Inner Royal Blue Lettering */}
          <text
            x="48"
            y="76"
            fill="url(#blueTextGrad)"
            fontSize="44"
            fontFamily="'Brush Script MT', 'Segoe Script', 'Comic Sans MS', cursive, sans-serif"
            fontStyle="italic"
            fontWeight="900"
          >
            KG112
          </text>
        </g>

        {/* 4. Chinese Subtitle "荣美国度" */}
        <g>
          {/* White shadow text for clarity */}
          <text
            x="172"
            y="94"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            fontSize="14"
            fontFamily="'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif"
            fontWeight="900"
            letterSpacing="3"
          >
            荣美国度
          </text>
          {/* Main Blue Chinese Text */}
          <text
            x="172"
            y="94"
            textAnchor="middle"
            fill="#0277BD"
            fontSize="14"
            fontFamily="'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif"
            fontWeight="900"
            letterSpacing="3"
          >
            荣美国度
          </text>
        </g>
      </svg>
    </div>
  );
};
