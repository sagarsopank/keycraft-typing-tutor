/** Debounce network work without letting a pending task move to another account. */
export class ScopedDebounce<Scope> {
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly getScope: () => Scope) {}

  cancel(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  schedule(scope: Scope, task: () => void | Promise<unknown>, onError: (error: unknown) => void, delayMs = 350): void {
    this.cancel();
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!Object.is(scope, this.getScope())) return;
      try {
        void Promise.resolve(task()).catch(onError);
      } catch (error) {
        onError(error);
      }
    }, delayMs);
  }
}
