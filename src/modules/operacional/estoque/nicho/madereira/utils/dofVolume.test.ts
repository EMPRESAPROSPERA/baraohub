import { describe, expect, it } from 'vitest';
import {
  calculateDofDistributionVolumeM3,
  calculateDofPieceVolumeM3,
  isDofVolumeBalanced,
} from './dofVolume';

describe('dofVolume', () => {
  it('calcula m3 a partir de peças em centimetros', () => {
    expect(calculateDofPieceVolumeM3({
      length: 300,
      width: 10,
      thickness: 5,
      quantity: 10,
    })).toBeCloseTo(0.15, 6);
  });

  it('aceita a soma das peças dentro da tolerancia comercial de 10%', () => {
    const volume = calculateDofDistributionVolumeM3([
      { length: 300, width: 10, thickness: 5, quantity: 10 },
      { length: 250, width: 8, thickness: 4, quantity: 10 },
    ]);

    expect(volume).toBeCloseTo(0.23, 6);
    expect(isDofVolumeBalanced(volume, 0.23)).toBe(true);
    expect(isDofVolumeBalanced(volume, 0.25)).toBe(true);
    expect(isDofVolumeBalanced(volume, 0.30)).toBe(false);
  });
});
