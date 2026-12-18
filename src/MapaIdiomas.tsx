import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {geoMercator, geoPath} from 'd3-geo';
import type {GeoPermissibleObjects} from 'd3-geo';
import countries from '../public/data/ne_50m_admin_0_countries.json';
import {loadFont as loadSerif} from '@remotion/google-fonts/CormorantGaramond';

const {fontFamily: SERIF} = loadSerif('normal', {weights: ['600', '700']});

// Paleta calcada de "Por Qué Se Habla Así": mar azul marino, territorio dominante en
// granate, territorio protagonista en verde, acentos en naranja/rojo para etiquetas.
const SEA = '#1b2a4a';
const NEUTRAL = '#8a7f63'; // gris-pardo, antes de que el latín/francés "conquiste"
const DOMINANT = '#8c1d2c'; // Francia / lengua colonial
const PROTAGONIST = '#2f6b4f'; // Haití / lengua que gana
const ACCENT = '#d94e2a';

const box = (x0: number, y0: number, x1: number, y1: number) => ({
  type: 'Polygon' as const,
  coordinates: [[[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]]],
});
// Caja ancha: de Francia al Caribe, igual que el canal real conecta metrópoli y colonia.
const ATLANTIC_BOX = box(-88, 8, 6, 50);

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const W = 1920;
const H = 1080;

const GrainTexture: React.FC = () => (
  <AbsoluteFill
    style={{
      opacity: 0.6,
      mixBlendMode: 'overlay',
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 3px),' +
        'repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0px, rgba(0,0,0,0.06) 1px, transparent 1px, transparent 3px)',
    }}
  />
);

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      background: 'radial-gradient(ellipse at center, transparent 45%, rgba(5,8,16,0.65) 100%)',
      pointerEvents: 'none',
    }}
  />
);

const DataCard: React.FC<{text: string; appearAt: number; top?: number}> = ({text, appearAt, top = 70}) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [appearAt, appearAt + 12], [0, 1], cl);
  const y = interpolate(frame, [appearAt, appearAt + 12], [16, 0], cl);
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 70,
        background: ACCENT,
        color: '#fff',
        fontFamily: SERIF,
        fontWeight: 700,
        fontSize: 32,
        letterSpacing: 2,
        textTransform: 'uppercase',
        padding: '10px 22px',
        borderRadius: 4,
        boxShadow: '0 6px 18px rgba(0,0,0,.45)',
        opacity: op,
        transform: `translateY(${y}px)`,
      }}
    >
      {text}
    </div>
  );
};

const Pin: React.FC<{x: number; y: number; label: string; appearAt: number; fadeOutAt?: number}> = ({
  x,
  y,
  label,
  appearAt,
  fadeOutAt,
}) => {
  const frame = useCurrentFrame();
  const opIn = interpolate(frame, [appearAt, appearAt + 10], [0, 1], cl);
  const opOut = fadeOutAt ? interpolate(frame, [fadeOutAt, fadeOutAt + 14], [1, 0], cl) : 1;
  const op = Math.min(opIn, opOut);
  const pulse = 0.7 + 0.3 * Math.sin(frame / 6);
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: op, transform: 'translate(-50%,-50%)'}}>
      <div
        style={{
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: ACCENT,
          boxShadow: `0 0 0 ${6 * pulse}px rgba(217,78,42,0.35)`,
          margin: '0 auto',
        }}
      />
      <div
        style={{
          marginTop: 6,
          background: '#f3ecd9',
          color: '#20140f',
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: 22,
          letterSpacing: 1,
          textTransform: 'uppercase',
          padding: '3px 12px',
          borderRadius: 3,
          whiteSpace: 'nowrap',
          boxShadow: '0 4px 10px rgba(0,0,0,.4)',
        }}
      >
        {label}
      </div>
    </div>
  );
};

const Route: React.FC<{x0: number; y0: number; x1: number; y1: number; appearAt: number}> = ({x0, y0, x1, y1, appearAt}) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [appearAt, appearAt + 36], [0, 1], {...cl, easing: Easing.out(Easing.cubic)});
  const len = Math.hypot(x1 - x0, y1 - y0);
  return (
    <line
      x1={x0}
      y1={y0}
      x2={x0 + (x1 - x0) * draw}
      y2={y0 + (y1 - y0) * draw}
      stroke="#f3ecd9"
      strokeWidth={3}
      strokeDasharray="2 10"
      strokeLinecap="round"
      opacity={0.85}
      style={{strokeDashoffset: -(frame % 24)}}
    />
  );
};

// Tarjeta de comparación con dos etiquetas y flecha, calcada del canal real
// ("LLANURA mucho trato: gana el latín → MONTE poco trato: sigue el euskera").
const ComparisonCard: React.FC<{
  x: number;
  y: number;
  appearAt: number;
  fadeOutAt?: number;
  leftLabel: string;
  leftColor: string;
  leftText: string;
  rightLabel: string;
  rightColor: string;
  rightText: string;
}> = ({x, y, appearAt, fadeOutAt, leftLabel, leftColor, leftText, rightLabel, rightColor, rightText}) => {
  const frame = useCurrentFrame();
  const opIn = interpolate(frame, [appearAt, appearAt + 12], [0, 1], cl);
  const opOut = fadeOutAt ? interpolate(frame, [fadeOutAt, fadeOutAt + 16], [1, 0], cl) : 1;
  const op = Math.min(opIn, opOut);
  const yOff = interpolate(frame, [appearAt, appearAt + 12], [16, 0], cl);
  const chip = (label: string, color: string) => (
    <span
      style={{
        background: color,
        color: '#fff',
        fontFamily: SERIF,
        fontWeight: 700,
        fontSize: 20,
        letterSpacing: 1,
        textTransform: 'uppercase',
        padding: '4px 12px',
        borderRadius: 4,
      }}
    >
      {label}
    </span>
  );
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: op,
        transform: `translateY(${yOff}px)`,
        background: '#f3ecd9',
        borderRadius: 8,
        padding: '16px 22px',
        boxShadow: '0 10px 24px rgba(0,0,0,.45)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
        {chip(leftLabel, leftColor)}
        <span style={{color: ACCENT, fontSize: 22, fontWeight: 700}}>→</span>
        {chip(rightLabel, rightColor)}
      </div>
      <div style={{fontFamily: SERIF, fontSize: 22, color: '#20140f', display: 'flex', alignItems: 'center', gap: 10}}>
        <span>{leftText}</span>
        <span style={{color: ACCENT}}>→</span>
        <span>{rightText}</span>
      </div>
    </div>
  );
};

// Insignia circular con icono simple (libro), igual a los sellos que marca el canal
// junto a hitos históricos o documentos.
const IconBadge: React.FC<{x: number; y: number; appearAt: number; fadeOutAt?: number}> = ({x, y, appearAt, fadeOutAt}) => {
  const frame = useCurrentFrame();
  const opIn = interpolate(frame, [appearAt, appearAt + 10], [0, 1], cl);
  const opOut = fadeOutAt ? interpolate(frame, [fadeOutAt, fadeOutAt + 14], [1, 0], cl) : 1;
  const op = Math.min(opIn, opOut);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 52,
        height: 52,
        borderRadius: '50%',
        background: '#f3ecd9',
        opacity: op,
        boxShadow: '0 6px 16px rgba(0,0,0,.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: 'translate(-50%,-50%)',
      }}
    >
      <svg width={26} height={26} viewBox="0 0 24 24" fill="none">
        <path
          d="M4 5c2-1 5-1.2 8 0v14c-3-1.2-6-1-8 0V5Z"
          fill="#8c1d2c"
        />
        <path
          d="M20 5c-2-1-5-1.2-8 0v14c3-1.2 6-1 8 0V5Z"
          fill="#2f6b4f"
        />
      </svg>
    </div>
  );
};

const Bocadillo: React.FC<{text: string; sub: string; x: number; y: number; appearAt: number}> = ({text, sub, x, y, appearAt}) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [appearAt, appearAt + 14], [0, 1], cl);
  const scale = interpolate(frame, [appearAt, appearAt + 14], [0.85, 1], {...cl, easing: Easing.out(Easing.back(1.5))});
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        background: '#f3ecd9',
        color: '#20140f',
        padding: '14px 26px',
        borderRadius: 10,
        boxShadow: '0 10px 24px rgba(0,0,0,.5)',
        opacity: op,
        transform: `scale(${scale})`,
        transformOrigin: 'bottom left',
      }}
    >
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 38}}>{text}</div>
      <div style={{fontFamily: SERIF, fontSize: 19, opacity: 0.7, marginTop: 2}}>{sub}</div>
      <div
        style={{
          position: 'absolute',
          left: 30,
          bottom: -14,
          width: 0,
          height: 0,
          borderLeft: '14px solid transparent',
          borderRight: '14px solid transparent',
          borderTop: '14px solid #f3ecd9',
        }}
      />
    </div>
  );
};

export const MapaIdiomas: React.FC = () => {
  const frame = useCurrentFrame();

  const geo = useMemo(() => {
    const projection = geoMercator().fitExtent([[0, 0], [W, H]], ATLANTIC_BOX as GeoPermissibleObjects);
    const gp = geoPath(projection);
    const feats = (countries as any).features as any[];
    const kept = feats.map((f) => ({name: f.properties.NAME as string, d: gp(f) || ''})).filter((p) => p.d);
    const franceXY = projection([2.3, 48.6])!;
    const haitiXY = projection([-72.3, 18.9])!;
    return {kept, franceXY, haitiXY};
  }, []);

  // --- Línea de tiempo del plano (nunca una sola composición estática) ---
  // 1) 0-40: plano general Francia-Caribe, se traza la ruta, aparecen los pines.
  // 2) 44-70: entra el territorio colonial en granate (revelado), dato "200 AÑOS DE FRANCIA".
  // 3) 76-150: SOSTENIDO en plano general, pero entra contenido nuevo: insignia + tarjeta
  //    de comparación (élite/pueblo) + Haití vira a verde + segundo dato.
  // 4) 150-220: la cámara empuja hacia Haití (reencuadre real), entra el bocadillo + titular.
  const colonyReveal = interpolate(frame, [44, 70], [0, 1], cl); // 0 = gris neutro, 1 = granate
  const haitiReveal = interpolate(frame, [120, 144], [0, 1], cl); // Haití pasa a verde

  // Empuje de cámara: de plano general a Haití en primer plano (3 posiciones reales, no una sola).
  const pushStart = 150;
  const pushEnd = 215;
  const push = interpolate(frame, [pushStart, pushEnd], [0, 1], {...cl, easing: Easing.inOut(Easing.cubic)});
  const scale = interpolate(push, [0, 1], [1, 2.35]);
  const originX = interpolate(push, [0, 1], [50, (geo.haitiXY[0] / W) * 100]);
  const originY = interpolate(push, [0, 1], [50, (geo.haitiXY[1] / H) * 100]);

  const titleOp = interpolate(frame, [184, 200], [0, 1], cl);
  const titleY = interpolate(frame, [184, 200], [26, 0], cl);

  return (
    <AbsoluteFill style={{background: SEA, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale})`,
          transformOrigin: `${originX}% ${originY}%`,
        }}
      >
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          {geo.kept.map((p) => {
            const isHaiti = p.name === 'Haiti';
            const isColony = ['Haiti', 'Dominican Rep.', 'Cuba', 'Jamaica'].includes(p.name);
            let fill = '#cdbfa0'; // tierra neutra (resto del mapa)
            if (isColony && !isHaiti) {
              fill = `color-mix(in srgb, ${NEUTRAL}, ${DOMINANT} ${colonyReveal * 100}%)`;
            }
            if (isHaiti) {
              const colonial = `color-mix(in srgb, ${DOMINANT}, ${PROTAGONIST} ${haitiReveal * 100}%)`;
              fill = `color-mix(in srgb, ${NEUTRAL}, ${colonial} ${colonyReveal * 100}%)`;
            }
            return (
              <path
                key={p.name}
                d={p.d}
                fill={fill}
                stroke="#f3ecd9"
                strokeWidth={2}
                style={{filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.4))'}}
              />
            );
          })}
          <Route x0={geo.franceXY[0]} y0={geo.franceXY[1]} x1={geo.haitiXY[0]} y1={geo.haitiXY[1]} appearAt={6} />
        </svg>
        <Pin x={geo.franceXY[0]} y={geo.franceXY[1]} label="Francia" appearAt={14} fadeOutAt={146} />
        <Pin x={geo.haitiXY[0]} y={geo.haitiXY[1]} label="Haití" appearAt={22} fadeOutAt={146} />
        <IconBadge x={geo.franceXY[0] + 90} y={geo.franceXY[1] - 40} appearAt={60} fadeOutAt={146} />
      </AbsoluteFill>

      <GrainTexture />
      <Vignette />

      <DataCard text="200 AÑOS DE FRANCIA" appearAt={48} />
      <DataCard text="EL CRIOLLO GANÓ" top={136} appearAt={122} />

      <ComparisonCard
        x={70}
        y={210}
        appearAt={78}
        fadeOutAt={146}
        leftLabel="ÉLITE"
        leftColor={DOMINANT}
        leftText="habla francés"
        rightLabel="PUEBLO"
        rightColor={PROTAGONIST}
        rightText="habla criollo"
      />

      <Bocadillo text="Bonjou!" sub="criollo haitiano" x={1300} y={640} appearAt={194} />

      <div style={{position: 'absolute', left: 70, bottom: 110, maxWidth: 1350}}>
        <div
          style={{
            display: 'inline-block',
            background: ACCENT,
            color: '#fff',
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 28,
            letterSpacing: 2,
            textTransform: 'uppercase',
            padding: '6px 16px',
            marginBottom: 10,
            opacity: titleOp,
          }}
        >
          Francia gobernó, el criollo ganó
        </div>
        <div
          style={{
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 78,
            lineHeight: 1.04,
            color: '#f3ecd9',
            textShadow: '0 4px 14px rgba(0,0,0,.6)',
            opacity: titleOp,
            transform: `translateY(${titleY}px)`,
          }}
        >
          Por qué Haití no habla francés
        </div>
      </div>
    </AbsoluteFill>
  );
};
