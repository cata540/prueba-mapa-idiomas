import React from 'react';
import {Composition} from 'remotion';
import {MapaIdiomas} from './MapaIdiomas';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Prueba"
        component={MapaIdiomas}
        durationInFrames={185}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
