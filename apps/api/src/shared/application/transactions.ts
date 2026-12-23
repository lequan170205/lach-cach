/**
 * Makes several repository calls succeed or fail together, without the use
 * case knowing about connections. If a nested call fails and the caller handles
 * the error, only the nested part is undone and the outer one can go on.
 */
export abstract class Transactions {
  abstract run<T>(work: () => Promise<T>): Promise<T>;
}
