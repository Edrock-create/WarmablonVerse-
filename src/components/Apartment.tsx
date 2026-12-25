import React, { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { createRoomTextures } from '../world/textures';
import { RoomShell } from './room/RoomShell';
import { FurnitureZones } from './room/FurnitureZones';
import { Effects } from './room/Effects';
import { OutsideWorld } from './world/OutsideWorld';

interface ApartmentProps {
  allowShadows: boolean;
}

export const Apartment: React.FC<ApartmentProps> = ({ allowShadows }) => {
  const { gl } = useThree();
  const textures = useMemo(
    () => createRoomTextures(gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  return (
    <group name="apartment-root">
      <OutsideWorld allowShadows={allowShadows} />
      <RoomShell textures={textures} allowShadows={allowShadows} />
      <FurnitureZones textures={textures} allowShadows={allowShadows} />
      <Effects />
    </group>
  );
};
