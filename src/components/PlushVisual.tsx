import React, { useState } from 'react';
import type { Plushie } from '../types/plush.ts';

interface PlushVisualProps {
  plush: Plushie;
  className?: string;
}

export const PlushVisual: React.FC<PlushVisualProps> = ({ plush, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (plush.imageUrl && !imgFailed) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#F4F4F5] ${className}`}>
        <img
          src={plush.imageUrl}
          alt={plush.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-[#F4F4F5] ${className}`}
    >
      <svg
        viewBox="0 0 240 180"
        className="w-full h-full p-6 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
        aria-label={plush.name}
      >
        <ellipse cx="120" cy="154" rx="54" ry="9" fill="#E4E4E7" />
        {renderPresetSvg(plush.svgPreset, plush.accentHex, plush.secondaryHex)}
      </svg>
    </div>
  );
};

function renderPresetSvg(preset: string, accent: string, secondary: string) {
  switch (preset) {
    case 'pusheen-sirena':
      return (
        <g>
          {/* Mermaid tail */}
          <path d="M128 134 C156 138, 174 124, 184 112 C194 120, 194 134, 180 144 C168 148, 146 146, 128 142 Z" fill={accent} />
          <path d="M184 112 C196 104, 206 110, 198 122 C208 128, 200 142, 184 134 Z" fill="#5EEAD4" />
          {/* Chubby body */}
          <ellipse cx="110" cy="102" rx="46" ry="42" fill={secondary} />
          {/* Ears */}
          <polygon points="78,74 86,52 100,66" fill={secondary} />
          <polygon points="142,74 134,52 120,66" fill={secondary} />
          {/* Head stripes */}
          <rect x="103" y="61" width="4" height="10" rx="2" fill="#475569" />
          <rect x="110" y="60" width="4" height="11" rx="2" fill="#475569" />
          <rect x="117" y="61" width="4" height="10" rx="2" fill="#475569" />
          {/* Face */}
          <circle cx="96" cy="88" r="3.5" fill="#18181B" />
          <circle cx="124" cy="88" r="3.5" fill="#18181B" />
          <path d="M105 92 Q110 96 110 90 Q110 96 115 92" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
          <line x1="72" y1="88" x2="84" y2="90" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <line x1="72" y1="95" x2="84" y2="94" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <line x1="148" y1="88" x2="136" y2="90" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <line x1="148" y1="95" x2="136" y2="94" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          {/* Star */}
          <circle cx="136" cy="70" r="6" fill="#FDE047" />
        </g>
      );

    case 'pusheen-gamer':
      return (
        <g>
          {/* Tail */}
          <path d="M158 118 Q182 114 180 96 Q172 90 156 106 Z" fill={secondary} />
          {/* Body */}
          <ellipse cx="120" cy="104" rx="48" ry="42" fill={secondary} />
          {/* Ears */}
          <polygon points="84,74 92,50 106,66" fill={secondary} />
          <polygon points="156,74 148,50 134,66" fill={secondary} />
          {/* Headset */}
          <path d="M74 88 C74 44, 166 44, 166 88" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
          <rect x="65" y="80" width="14" height="24" rx="7" fill={accent} />
          <rect x="161" y="80" width="14" height="24" rx="7" fill={accent} />
          {/* Face */}
          <circle cx="105" cy="90" r="3.5" fill="#18181B" />
          <circle cx="135" cy="90" r="3.5" fill="#18181B" />
          <path d="M115 94 Q120 98 120 92 Q120 98 125 94" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
          {/* Mini gamepad */}
          <rect x="98" y="114" width="44" height="22" rx="10" fill="#1E293B" />
          <circle cx="110" cy="125" r="4" fill="#E2E8F0" />
          <circle cx="130" cy="123" r="2.5" fill="#F472B6" />
          <circle cx="135" cy="127" r="2.5" fill="#38BDF8" />
        </g>
      );

    case 'croissant':
      return (
        <g>
          {/* Corduroy legs */}
          <line x1="102" y1="126" x2="98" y2="148" stroke="#78350F" strokeWidth="6" strokeLinecap="round" />
          <line x1="138" y1="126" x2="142" y2="148" stroke="#78350F" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="95" cy="149" rx="7" ry="4" fill="#78350F" />
          <ellipse cx="145" cy="149" rx="7" ry="4" fill="#78350F" />
          {/* Croissant body */}
          <path d="M62 110 C62 74, 178 74, 178 110 C178 126, 158 134, 144 128 C128 134, 112 134, 96 128 C82 134, 62 126, 62 110 Z" fill={accent} />
          <path d="M84 88 C98 76, 142 76, 156 88" fill="none" stroke={secondary} strokeWidth="5" strokeLinecap="round" opacity="0.6" />
          <path d="M100 80 L94 126 M140 80 L146 126" stroke="#B45309" strokeWidth="2.5" opacity="0.5" />
          {/* Cute smile */}
          <circle cx="109" cy="105" r="3" fill="#18181B" />
          <circle cx="131" cy="105" r="3" fill="#18181B" />
          <path d="M114 111 Q120 117 126 111" fill="none" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'pikachu':
      return (
        <g>
          {/* Ears */}
          <ellipse cx="82" cy="56" rx="11" ry="28" transform="rotate(-24 82 56)" fill={accent} />
          <ellipse cx="158" cy="56" rx="11" ry="28" transform="rotate(24 158 56)" fill={accent} />
          <path d="M70 36 L82 32 L80 48 Z" fill="#18181B" />
          <path d="M170 36 L158 32 L160 48 Z" fill="#18181B" />
          {/* Body */}
          <ellipse cx="120" cy="110" rx="48" ry="38" fill={accent} />
          {/* Sleeping eyes */}
          <path d="M95 96 Q102 102 109 96" fill="none" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M131 96 Q138 102 145 96" fill="none" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
          {/* Red cheeks */}
          <circle cx="88" cy="104" r="8" fill={secondary} opacity="0.85" />
          <circle cx="152" cy="104" r="8" fill={secondary} opacity="0.85" />
          <path d="M116 104 Q120 108 124 104" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'snorlax':
      return (
        <g>
          <polygon points="82,66 88,42 104,58" fill={accent} />
          <polygon points="158,66 152,42 136,58" fill={accent} />
          <circle cx="120" cy="104" r="48" fill={accent} />
          <ellipse cx="120" cy="114" rx="34" ry="32" fill={secondary} />
          <ellipse cx="120" cy="78" rx="26" ry="18" fill={secondary} />
          <line x1="103" y1="76" x2="114" y2="76" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="126" y1="76" x2="137" y2="76" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M113 84 Q120 88 127 84" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
          {/* Feet */}
          <ellipse cx="86" cy="142" rx="14" ry="10" fill={secondary} />
          <ellipse cx="154" cy="142" rx="14" ry="10" fill={secondary} />
        </g>
      );

    case 'totoro':
      return (
        <g>
          {/* Ears */}
          <ellipse cx="96" cy="48" rx="8" ry="18" fill={accent} />
          <ellipse cx="144" cy="48" rx="8" ry="18" fill={accent} />
          {/* Leaf */}
          <path d="M110 38 Q126 24 142 36 Q126 48 110 38 Z" fill={secondary} />
          <line x1="120" y1="42" x2="120" y2="52" stroke="#15803D" strokeWidth="2.5" />
          {/* Body */}
          <ellipse cx="120" cy="102" rx="46" ry="48" fill={accent} />
          {/* Belly */}
          <ellipse cx="120" cy="114" rx="34" ry="30" fill="#F1F5F9" />
          {/* Belly marks */}
          <path d="M100 104 L106 99 L112 104 M114 102 L120 97 L126 102 M128 104 L134 99 L140 104" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          {/* Eyes */}
          <circle cx="102" cy="74" r="6" fill="#FFFFFF" />
          <circle cx="138" cy="74" r="6" fill="#FFFFFF" />
          <circle cx="102" cy="74" r="2.8" fill="#18181B" />
          <circle cx="138" cy="74" r="2.8" fill="#18181B" />
          <ellipse cx="120" cy="78" rx="5" ry="3" fill="#334155" />
        </g>
      );

    case 'kirby':
      return (
        <g>
          {/* Red feet */}
          <ellipse cx="94" cy="140" rx="18" ry="11" fill={secondary} />
          <ellipse cx="146" cy="140" rx="18" ry="11" fill={secondary} />
          {/* Arms */}
          <ellipse cx="72" cy="96" rx="14" ry="10" transform="rotate(-25 72 96)" fill={accent} />
          <ellipse cx="168" cy="96" rx="14" ry="10" transform="rotate(25 168 96)" fill={accent} />
          {/* Round body */}
          <circle cx="120" cy="96" r="44" fill={accent} />
          {/* Eyes */}
          <ellipse cx="108" cy="88" rx="4.5" ry="9" fill="#1E293B" />
          <ellipse cx="132" cy="88" rx="4.5" ry="9" fill="#1E293B" />
          <circle cx="108" cy="84" r="2" fill="#FFFFFF" />
          <circle cx="132" cy="84" r="2" fill="#FFFFFF" />
          {/* Cheeks & smile */}
          <ellipse cx="94" cy="98" rx="7" ry="4" fill="#FB7185" />
          <ellipse cx="146" cy="98" rx="7" ry="4" fill="#FB7185" />
          <path d="M115 102 Q120 108 125 102" fill="none" stroke="#881337" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'axolotl':
      return (
        <g>
          {/* Gills */}
          <ellipse cx="66" cy="78" rx="14" ry="5" transform="rotate(-20 66 78)" fill="#F43F5E" />
          <ellipse cx="62" cy="92" rx="15" ry="5" fill="#F43F5E" />
          <ellipse cx="66" cy="106" rx="14" ry="5" transform="rotate(20 66 106)" fill="#F43F5E" />
          <ellipse cx="174" cy="78" rx="14" ry="5" transform="rotate(20 174 78)" fill="#F43F5E" />
          <ellipse cx="178" cy="92" rx="15" ry="5" fill="#F43F5E" />
          <ellipse cx="174" cy="106" rx="14" ry="5" transform="rotate(-20 174 106)" fill="#F43F5E" />
          {/* Squishmallow egg shape */}
          <path d="M74 106 C74 58, 166 58, 166 106 C166 142, 146 148, 120 148 C94 148, 74 142, 74 106 Z" fill={accent} />
          <ellipse cx="120" cy="120" rx="28" ry="22" fill={secondary} opacity="0.6" />
          <circle cx="102" cy="88" r="4" fill="#18181B" />
          <circle cx="138" cy="88" r="4" fill="#18181B" />
          <path d="M110 94 Q120 100 130 94" fill="none" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'kuromi':
      return (
        <g>
          {/* Jester hood ears */}
          <path d="M84 72 L70 36 L108 58 Z" fill={accent} />
          <path d="M156 72 L170 36 L132 58 Z" fill={accent} />
          <circle cx="70" cy="36" r="6" fill={secondary} />
          <circle cx="170" cy="36" r="6" fill={secondary} />
          {/* Body */}
          <ellipse cx="120" cy="122" rx="28" ry="24" fill={accent} />
          <ellipse cx="120" cy="118" rx="14" ry="12" fill="#FFFFFF" />
          {/* Head */}
          <ellipse cx="120" cy="80" rx="36" ry="28" fill={accent} />
          <ellipse cx="120" cy="84" rx="26" ry="19" fill="#FFFFFF" />
          {/* Pink skull */}
          <circle cx="120" cy="60" r="6" fill={secondary} />
          {/* Mischievous eyes */}
          <ellipse cx="107" cy="84" rx="3.5" ry="5" fill="#18181B" />
          <ellipse cx="133" cy="84" rx="3.5" ry="5" fill="#18181B" />
          <path d="M115 92 Q120 96 125 92" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'labubu':
      return (
        <g>
          {/* Bunny-monster ears */}
          <ellipse cx="100" cy="44" rx="10" ry="24" fill={accent} />
          <ellipse cx="140" cy="44" rx="10" ry="24" fill={accent} />
          {/* Fluffy body */}
          <ellipse cx="120" cy="118" rx="32" ry="28" fill={accent} />
          {/* Head */}
          <ellipse cx="120" cy="78" rx="36" ry="28" fill={accent} />
          {/* Vinyl face */}
          <ellipse cx="120" cy="81" rx="26" ry="20" fill="#FDE68A" />
          <circle cx="108" cy="76" r="4" fill="#18181B" />
          <circle cx="132" cy="76" r="4" fill="#18181B" />
          {/* Iconic toothy grin */}
          <path d="M104 88 Q120 96 136 88" fill="none" stroke="#18181B" strokeWidth="2" />
          <polygon points="109,90 112,95 115,91" fill="#FFFFFF" stroke="#18181B" strokeWidth="0.8" />
          <polygon points="118,92 120,97 122,92" fill="#FFFFFF" stroke="#18181B" strokeWidth="0.8" />
          <polygon points="125,91 128,95 131,90" fill="#FFFFFF" stroke="#18181B" strokeWidth="0.8" />
        </g>
      );

    case 'miffy':
      return (
        <g>
          {/* Long upright ears */}
          <ellipse cx="104" cy="46" rx="9" ry="26" fill={accent} />
          <ellipse cx="136" cy="46" rx="9" ry="26" fill={accent} />
          {/* Dress body */}
          <path d="M94 98 L146 98 L154 144 L86 144 Z" fill={accent} />
          {/* Head */}
          <ellipse cx="120" cy="78" rx="30" ry="24" fill={secondary} />
          <circle cx="108" cy="76" r="3" fill="#18181B" />
          <circle cx="132" cy="76" r="3" fill="#18181B" />
          {/* X mouth */}
          <line x1="116" y1="84" x2="124" y2="90" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
          <line x1="124" y1="84" x2="116" y2="90" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'rilakkuma':
    case 'teddy-steiff':
    case 'bear-brown':
    case 'pooh':
      return (
        <g>
          {/* Bear ears */}
          <circle cx="88" cy="56" r="14" fill={accent} />
          <circle cx="152" cy="56" r="14" fill={accent} />
          <circle cx="88" cy="56" r="7" fill={secondary} />
          <circle cx="152" cy="56" r="7" fill={secondary} />
          {/* Body */}
          <ellipse cx="120" cy="116" rx="38" ry="34" fill={accent} />
          {preset === 'pooh' ? (
            <path d="M84 100 C84 86, 156 86, 156 100 L156 122 L84 122 Z" fill={secondary} />
          ) : (
            <ellipse cx="120" cy="118" rx="22" ry="20" fill={secondary} opacity="0.7" />
          )}
          {/* Head */}
          <ellipse cx="120" cy="76" rx="36" ry="30" fill={accent} />
          <ellipse cx="120" cy="83" rx="16" ry="12" fill={secondary} opacity="0.85" />
          <circle cx="105" cy="72" r="3.5" fill="#18181B" />
          <circle cx="135" cy="72" r="3.5" fill="#18181B" />
          <ellipse cx="120" cy="79" rx="5" ry="3.5" fill="#18181B" />
          <path d="M114 86 Q120 90 126 86" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'monchhichi':
      return (
        <g>
          <circle cx="82" cy="76" r="14" fill={accent} />
          <circle cx="158" cy="76" r="14" fill={accent} />
          <ellipse cx="120" cy="118" rx="30" ry="28" fill={accent} />
          {/* Red bib */}
          <path d="M98 104 Q120 126 142 104 L136 126 Q120 132 104 126 Z" fill={secondary} />
          {/* Head & vinyl face */}
          <circle cx="120" cy="76" r="32" fill={accent} />
          <ellipse cx="120" cy="80" rx="22" ry="18" fill="#FDE68A" />
          <circle cx="110" cy="75" r="3.5" fill="#18181B" />
          <circle cx="130" cy="75" r="3.5" fill="#18181B" />
          <circle cx="103" cy="83" r="4" fill="#FDA4AF" />
          <circle cx="137" cy="83" r="4" fill="#FDA4AF" />
          <path d="M115 86 Q120 90 125 86" fill="none" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'stitch':
      return (
        <g>
          {/* Giant ears */}
          <ellipse cx="70" cy="64" rx="28" ry="12" transform="rotate(-20 70 64)" fill={accent} />
          <ellipse cx="170" cy="64" rx="28" ry="12" transform="rotate(20 170 64)" fill={accent} />
          <ellipse cx="72" cy="65" rx="18" ry="6" transform="rotate(-20 72 65)" fill="#F9A8D4" />
          <ellipse cx="168" cy="65" rx="18" ry="6" transform="rotate(20 168 65)" fill="#F9A8D4" />
          {/* Body */}
          <ellipse cx="120" cy="116" rx="34" ry="30" fill={accent} />
          <ellipse cx="120" cy="118" rx="22" ry="20" fill={secondary} />
          {/* Head */}
          <ellipse cx="120" cy="78" rx="34" ry="27" fill={accent} />
          <ellipse cx="104" cy="76" rx="9" ry="11" fill={secondary} />
          <ellipse cx="136" cy="76" rx="9" ry="11" fill={secondary} />
          <circle cx="104" cy="76" r="5" fill="#18181B" />
          <circle cx="136" cy="76" r="5" fill="#18181B" />
          <ellipse cx="120" cy="82" rx="8" ry="5" fill="#1E3A8A" />
        </g>
      );

    case 'hello-kitty':
      return (
        <g>
          {/* Ears */}
          <polygon points="84,66 90,42 108,58" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="1.5" />
          <polygon points="156,66 150,42 132,58" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="1.5" />
          {/* Kimono */}
          <path d="M92 98 L148 98 L156 144 L84 144 Z" fill={accent} />
          <path d="M104 98 L120 118 L136 98" fill="none" stroke="#FFFFFF" strokeWidth="4" />
          {/* Head */}
          <ellipse cx="120" cy="76" rx="36" ry="26" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="1.5" />
          {/* Bow */}
          <circle cx="144" cy="54" r="6" fill={accent} />
          <circle cx="136" cy="50" r="7" fill={accent} />
          <circle cx="152" cy="58" r="7" fill={accent} />
          {/* Face */}
          <ellipse cx="104" cy="76" rx="3" ry="4.5" fill="#18181B" />
          <ellipse cx="136" cy="76" rx="3" ry="4.5" fill="#18181B" />
          <ellipse cx="120" cy="82" rx="4.5" ry="3" fill="#FACC15" />
        </g>
      );

    case 'jiji-cat':
      return (
        <g>
          <polygon points="94,68 96,38 114,56" fill={accent} />
          <polygon points="146,68 144,38 126,56" fill={accent} />
          <ellipse cx="120" cy="116" rx="22" ry="28" fill={accent} />
          <circle cx="120" cy="74" r="24" fill={accent} />
          {/* Big eyes */}
          <circle cx="110" cy="72" r="7" fill="#FFFFFF" />
          <circle cx="130" cy="72" r="7" fill="#FFFFFF" />
          <circle cx="110" cy="72" r="3" fill="#18181B" />
          <circle cx="130" cy="72" r="3" fill="#18181B" />
          {/* Red bow */}
          <polygon points="106,96 120,102 106,108" fill={secondary} />
          <polygon points="134,96 120,102 134,108" fill={secondary} />
          <circle cx="120" cy="102" r="4" fill={secondary} />
        </g>
      );

    default:
      return (
        <g>
          <circle cx="88" cy="56" r="14" fill={accent} />
          <circle cx="152" cy="56" r="14" fill={accent} />
          <ellipse cx="120" cy="116" rx="38" ry="34" fill={accent} />
          <ellipse cx="120" cy="118" rx="22" ry="20" fill={secondary} />
          <ellipse cx="120" cy="76" rx="36" ry="30" fill={accent} />
          <circle cx="106" cy="74" r="3.5" fill="#18181B" />
          <circle cx="134" cy="74" r="3.5" fill="#18181B" />
          <ellipse cx="120" cy="82" rx="5" ry="3.5" fill="#18181B" />
        </g>
      );
  }
}
