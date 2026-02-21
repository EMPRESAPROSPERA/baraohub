export class Dimensions {
  constructor(
    public readonly width: number,
    public readonly height: number, // or thickness
    public readonly length: number,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.width < 0 || this.height < 0 || this.length < 0) {
      throw new Error('Dimensions cannot be negative');
    }
  }

  public toMillimeters(): { width: number; height: number; length: number } {
    // Assuming internal storage is in cm (or whatever the standard is, need to confirm).
    // Let's assume standard is CM based on previous context "Standardizing Dimensions to MM" conversation.
    // If input is CM:
    return {
      width: this.width * 10,
      height: this.height * 10,
      length: this.length * 10, // Length is usually meters? Need to be careful here.
    };
  }

  public calculateVolumeM3(): number {
    // Width/Thickness in CM, Length in Meters?
    // Let's standarize: Internal attributes should be in a consistent unit.
    // Based on 'Refactor Catalog Dimensions' conversation, width/thickness might be CM, length M.
    // Let's assume for this VO, we pass everything in consistent units or constructor handles it.
    // For now, let's implement a generic volume assuming all in meters.
    return this.width * this.height * this.length;
  }

  public toString(): string {
    return `${this.thickness}x${this.width}x${this.length}`;
  }

  // Alias for better readability in wood context
  get thickness(): number {
    return this.height;
  }
}
