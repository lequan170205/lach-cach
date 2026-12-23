import { MeshPhysicalMaterial } from 'three';
import { toOklch } from '@/shared/colour';

export const dark = '#141518';
export const gold = '#d2a54f';

/** The name tells the script that takes the pictures what it is made of. */
export const plastic = (name: string, colour: string, roughness = 0.4) =>
  Object.assign(
    new MeshPhysicalMaterial({ color: colour, roughness, ior: 1.5 }),
    { name },
  );

/** Anodised or, if it is almost white, painted. */
export const metal = (name: string, colour: string, roughness = 0.42) => {
  const { lightness } = toOklch(colour);
  const isPainted = lightness > 0.86;
  return Object.assign(
    new MeshPhysicalMaterial({
      color: colour,
      // Dark dyes swallow the shine of the metal.
      metalness: isPainted ? 0 : Math.min(0.1 + lightness, 0.85),
      roughness: isPainted ? 0.45 : roughness,
    }),
    { name },
  );
};
