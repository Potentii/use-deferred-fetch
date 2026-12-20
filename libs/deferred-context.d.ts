import Deferred from './deferred'

export interface DeferredContextOptsBulk<K, V> {
    /**
     * Supplier called to resolve the items for a list of ids in bulk.
     */
    resolve: (ids: K[], resolveItem: (key: K, value: V | Deferred<any, V>) => void, rejectItem: (key: K, error: Error) => void) => Promise<void> | void,

    /**
     * Delay to wait before resolving items in bulk.
     */
    delay?: number,

    /**
     * Maximum time to wait before resolving items in bulk.
     */
    maxWait?: number,
}

export interface DeferredContextOptsSingle<K, V> {
    /**
     * Supplier called to resolve the item for a given id.
     */
    resolve: (id: K) => Promise<V> | V | Promise<Deferred<any,V>> | Deferred<any,V>,
}

export interface DeferredContextOpts<K, V> {
    singleMode?: DeferredContextOptsSingle<K, V>,
    bulkMode?: DeferredContextOptsBulk<K, V>,
    logErrors?: boolean | null,
    logWarnings?: boolean | null,
}

export default class DeferredContext<K, V> {
    constructor(opts: DeferredContextOpts<K, V>)

    /** Request a single deferred value by id. Triggers a fetch if not cached. */
    getById(id: K): Deferred<K, V>

    /** Upsert a loading deferred for id. */
    upsertLoading(id: K): void

    /** Upsert a resolved value for id. */
    upsertResolved(id: K, data: V): void

    /** Upsert a rejected value for id. */
    upsertRejected(id: K, error: Error): void

    /** Insert or update a single Deferred in the internal cache. */
    upsert(deferred: Deferred<K, V>): void

    /** Remove a value from the internal cache by id. */
    removeById(id: K): void

    /** Mark the given id as stale and refetch. */
    invalidateById(id: K): void
}
