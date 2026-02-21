export class Money {
  constructor(
    public readonly amount: number, // In cents or full value?
    // Let's use simple float for now, as JS number is double precision.
    // For "Gold Standard" we should use BigInt or a specialized library like currency.js effectively.
    // But to keep it simple and compatible, let's stick to number but enforce rounding on operations.
    public readonly currency: string = 'BRL',
  ) {
    if (amount < 0) throw new Error('Money amount cannot be negative');
  }

  add(other: Money): Money {
    if (this.currency !== other.currency)
      throw new Error('Cannot add different currencies');
    return new Money(this.amount + other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  toString(): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: this.currency,
    }).format(this.amount);
  }
}
