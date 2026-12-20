export type EDeferredStatus = 'pending' | 'fulfilled' | 'rejected';

export default class Deferred<K, V> {
    constructor(id: K, loading: boolean, data?: V | null, error?: Error | null)

    /** The id of the deferred value */
    get id(): K

    /** Whether the value is currently being loaded */
    get loading(): boolean

    /** The loaded value, or null/undefined if not loaded or on error */
    get data(): V | null | undefined

    /** The error, if any */
    get error(): Error | null | undefined

    /** The current status of the deferred */
    get status(): EDeferredStatus

    /**
     * Create a loading Deferred
     */
    static loading<K, V>(id: K): Deferred<K, V>

    /**
     * Create a resolved Deferred with data
     */
    static resolved<K, V>(id: K, data: V | null | undefined): Deferred<K, V>

    /**
     * Create a rejected Deferred with error
     */
    static rejected<K, V>(id: K, error: Error | null | undefined): Deferred<K, V>

    /**
     * Return a new Deferred with updated loading flag
     * @deprecated
     */
    withLoading(loading: boolean): Deferred<K, V>

    /**
     * Return a new Deferred with updated data
     * @deprecated
     */
    withData(data: V | null | undefined): Deferred<K, V>

    /**
     * Return a new Deferred with updated error
     * @deprecated
     */
    withError(error: Error | null | undefined): Deferred<K, V>



    /**
     * Resets this deferred to its initial state
     */
    startLoading(): this

    /**
     * Resolve this deferred with data
     */
    resolve(data: V): this

    /**
     * Reject this deferred with an error
     */
    reject(error: Error): this

    /**
     * Internal function that resets the internal events state, so the Deferred can be reactivated once again
     * @internal
     * @package
     */
    __resetEvents(): void

    /**
     * Return a promise that resolves when the deferred is resolved
     */
    promise(): Promise<V>

    /**
     * Thenable to use in promises
     */
    then(resolve: (value: V | null | undefined) => any|void, reject?: (error: Error | null | undefined) => any|void): this

    /**
     * Catchable to use in promises
     */
    catch(reject: (error: Error | null | undefined) => any|void): this
}
