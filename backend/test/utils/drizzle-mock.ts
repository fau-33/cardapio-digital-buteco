import { vi } from 'vitest';

type Call = { op: string; method: string; args: unknown[] };

/**
 * Mock encadeável do Drizzle: cada chamada de topo (select/insert/update/delete)
 * consome o próximo resultado da fila, na ordem em que as consultas são criadas.
 * Se o resultado for um Error, a consulta é rejeitada com ele.
 */
export function createDrizzleMock() {
  const results: unknown[] = [];
  const calls: Call[] = [];

  const makeChain = (op: string, result: unknown): unknown => {
    const run = () =>
      result instanceof Error ? Promise.reject(result) : Promise.resolve(result);

    const chain: unknown = new Proxy(
      {},
      {
        get(_target, prop) {
          if (typeof prop === 'symbol') return undefined;
          if (prop === 'then') {
            return (onFulfilled?: never, onRejected?: never) =>
              run().then(onFulfilled, onRejected);
          }
          if (prop === 'catch') {
            return (onRejected?: never) => run().catch(onRejected);
          }
          if (prop === 'finally') {
            return (onFinally?: () => void) => run().finally(onFinally);
          }
          return (...args: unknown[]) => {
            calls.push({ op, method: prop, args });
            return chain;
          };
        },
      },
    );
    return chain;
  };

  const topLevel = (op: string) =>
    vi.fn((...args: unknown[]) => {
      calls.push({ op, method: op, args });
      return makeChain(op, results.length > 0 ? results.shift() : []);
    });

  const db = {
    select: topLevel('select'),
    insert: topLevel('insert'),
    update: topLevel('update'),
    delete: topLevel('delete'),
  };

  return {
    db,
    calls,
    queueResult: (...values: unknown[]) => {
      results.push(...values);
    },
    argsOf: (method: string) =>
      calls.filter((c) => c.method === method).map((c) => c.args),
  };
}
