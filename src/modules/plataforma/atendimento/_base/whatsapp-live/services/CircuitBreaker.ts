/**
 * Circuit Breaker Pattern para evitar falhas em cascata
 */
export class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private readonly threshold: number;
  private readonly timeout: number;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

  constructor(threshold: number = 5, timeout: number = 60000) {
    this.threshold = threshold;
    this.timeout = timeout;
  }

  async execute<T>(
    operation: () => Promise<T>, 
    fallback: () => Promise<T>,
    operationName: string = 'operation'
  ): Promise<T> {
    if (this.state === 'OPEN') {
      if (this.shouldAttemptReset()) {
        this.state = 'HALF_OPEN';
      } else {
        console.warn(`🔴 Circuit Breaker OPEN - usando fallback para ${operationName}`);
        return fallback();
      }
    }

    try {
      const result = await operation();
      this.onSuccess(operationName);
      return result;
    } catch (error) {
      this.onFailure(operationName, error);
      console.warn(`⚠️ Circuit Breaker falha em ${operationName}:`, error);
      return fallback();
    }
  }

  private onSuccess(operationName: string): void {
    this.failures = 0;
    this.state = 'CLOSED';
    console.log(`✅ Circuit Breaker sucesso em ${operationName} - estado CLOSED`);
  }

  private onFailure(operationName: string, error: unknown): void {
    this.failures++;
    this.lastFailureTime = Date.now();
    
    if (this.failures >= this.threshold) {
      this.state = 'OPEN';
      console.error(`🔴 Circuit Breaker OPEN para ${operationName} após ${this.failures} falhas`);
    }
  }

  private shouldAttemptReset(): boolean {
    return (Date.now() - this.lastFailureTime) >= this.timeout;
  }

  getState(): string {
    return this.state;
  }

  getFailureCount(): number {
    return this.failures;
  }

  reset(): void {
    this.failures = 0;
    this.lastFailureTime = 0;
    this.state = 'CLOSED';
    console.log('🔄 Circuit Breaker resetado');
  }
}

/**
 * Circuit Breakers específicos para cada fonte
 */
export class HybridCircuitBreakers {
  static readonly evolutionAPI = new CircuitBreaker(3, 30000); // 3 falhas, 30s timeout
  static readonly supabase = new CircuitBreaker(5, 60000);     // 5 falhas, 60s timeout
  static readonly indexedDB = new CircuitBreaker(2, 10000);    // 2 falhas, 10s timeout

  static getStatus(): Record<string, unknown> {
    return {
      evolutionAPI: {
        state: this.evolutionAPI.getState(),
        failures: this.evolutionAPI.getFailureCount()
      },
      supabase: {
        state: this.supabase.getState(),
        failures: this.supabase.getFailureCount()
      },
      indexedDB: {
        state: this.indexedDB.getState(),
        failures: this.indexedDB.getFailureCount()
      }
    };
  }

  static resetAll(): void {
    this.evolutionAPI.reset();
    this.supabase.reset();
    this.indexedDB.reset();
  }
}
