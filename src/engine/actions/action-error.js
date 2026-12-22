/** Expected player-command rejection, distinct from an engine invariant failure. */
export class ActionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ActionError';
    this.code = code;
  }
}
export function requireAction(condition, code, message) {
  if (!condition) throw new ActionError(code, message);
}
