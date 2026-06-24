export const DOF_VOLUME_TOLERANCE_PERCENT = 0.10;

export interface DofPieceVolumeInput {
  length: number;
  width: number;
  thickness: number;
  quantity: number;
}

export function calculateDofPieceVolumeM3(piece: DofPieceVolumeInput): number {
  const lengthM = Number(piece.length || 0) / 100;
  const widthM = Number(piece.width || 0) / 100;
  const thicknessM = Number(piece.thickness || 0) / 100;
  const quantity = Number(piece.quantity || 0);
  const volume = lengthM * widthM * thicknessM * quantity;
  return Number.isFinite(volume) ? volume : 0;
}

export function calculateDofDistributionVolumeM3(pieces: DofPieceVolumeInput[]): number {
  return pieces.reduce((sum, piece) => sum + calculateDofPieceVolumeM3(piece), 0);
}

export function isDofVolumeBalanced(totalVolumeM3: number, expectedVolumeM3: number): boolean {
  const total = Number(totalVolumeM3);
  const expected = Number(expectedVolumeM3);
  if (!Number.isFinite(total) || !Number.isFinite(expected) || expected <= 0) return false;
  return Math.abs(total - expected) <= expected * DOF_VOLUME_TOLERANCE_PERCENT;
}
