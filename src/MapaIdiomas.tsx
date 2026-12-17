import React, {useMemo} from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {geoMercator, geoPath} from 'd3-geo';
import type {GeoPermissibleObjects} from 'd3-geo';
import countries from '../public/data/ne_50m_admin_0_countries.json';
import {loadFont as loadSerif} from '@remotion/google-fonts/CormorantGaramond';

const {fontFamily: SERIF} = loadSerif('normal', {weights: ['600', '700']});

// Paleta calcada de "Por Qué Se Habla Así": mar azul marino, territorio dominante en
// granate, territorio protagonista en verde, acentos en naranja/rojo para etiquetas.
const SEA = '#1b2a4a';
const DOMINANT = '#8c1d2c'; // Francia / lengua colonial
const PROTAGONIST = '#2f6b4f'; // Haití / lengua que gana
const ACCENT = '#d94e2a';
const PAPER_TINT = 'rgba(214,196,153,0.18)';

const box = (x0: number, y0: number, x1: number, y1: number) => ({
  type: 'Polygon' as const,
  coordinates: [[[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]]],
});
const CARIBBEAN_BOX = box(-86, 15, -58, 28);

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Textura de papel envejecido (ruido sutil), igual que el fondo del canal real.
const PaperTexture: React.FC = () => (
  <AbsoluteFill
    style={{
      opacity: 0.5,
      mixBlendMode: 'overlay',
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 3px),' +
        'repeating-linear-gradient(90deg, rgba(0,0,0,0.05) 0px, rgba(0,0,0,0.05) 1px, transparent 1px, transparent 3px)',
    }}
  />
);

const DataCard: React.FC<{text: string; appearAt: number}> = ({text, appearAt}) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [appearAt, appearAt + 12], [0, 1], cl);
  const y = interpolate(frame, [appearAt, appearAt + 12], [16, 0], cl);
  return (
    <div
      style={{
        position: 'absolute',
        top: 70,
        left: 70,
        background: ACCENT,
        color: '#fff',
        fontFamily: SERIF,
        fontWeight: 700,
        fontSize: 34,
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

const Bocadillo: React.FC<{text: string; sub: string; x: number; y: number; appearAt: number}> = ({text, sub, x, y, appearAt}) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [appearAt, appearAt + 14], [0, 1], cl);
  const scale = interpolate(frame, [appearAt, appearAt + 14], [0.85, 1], cl);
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
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 40}}>{text}</div>
      <div style={{fontFamily: SERIF, fontSize: 20, opacity: 0.7, marginTop: 2}}>{sub}</div>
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
    const projection = geoMercator().fitExtent(
      [[0, 0], [1920, 1080]],
      CARIBBEAN_BOX as GeoPermissibleObjects
    );
    const gp = geoPath(projection);
    const feats = (countries as any).features as any[];
    const kept = feats
      .map((f) => ({name: f.properties.NAME as string, d: gp(f) || ''}))
      .filter((p) => p.d);
    return {kept};
  }, []);

  const titleOp = interpolate(frame, [4, 20], [0, 1], cl);
  const titleY = interpolate(frame, [4, 20], [26, 0], cl);

  return (
    <AbsoluteFill style={{background: SEA}}>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {geo.kept.map((p) => {
          const isHaiti = p.name === 'Haiti';
          const fill = isHaiti ? PROTAGONIST : DOMINANT;
          return (
            <path
              key={p.name}
              d={p.d}
              fill={fill}
              stroke="#f3ecd9"
              strokeWidth={2.2}
              style={{filter: 'drop-shadow(0 3px 4px rgba(0,0,0,.4))'}}
            />
          );
        })}
      </svg>
      <PaperTexture />
      <div style={{position: 'absolute', inset: 0, background: PAPER_TINT, pointerEvents: 'none'}} />

      <DataCard text="200 AÑOS DE FRANCIA" appearAt={10} />

      <Bocadillo text="Bonjou!" sub="criollo haitiano" x={1180} y={210} appearAt={30} />

      <div style={{position: 'absolute', left: 70, bottom: 110, maxWidth: 1250}}>
        <div
          style={{
            display: 'inline-block',
            background: ACCENT,
            color: '#fff',
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 30,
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
            fontSize: 84,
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
