import {ref} from "vue";
import Deferred from "./deferred.mjs";
import useDebounceResolve from "@potentii/use-debounce-resolve";



/**
 * @template K, V
 */
export default class DeferredContext {

    /**
     *
     * @type {import('vue').Ref<Map<K,Deferred<K,V>>>}
     */
    #deferredById = ref(new Map());


    /**
     * @type {(K) => (Promise<V> | V)}
     */
    #resolveFn;


    /**
     *
     * @type {?DeferredContextOpts<K,V>}
     */
    #opts;



    /**
     *
     * @param {?DeferredContextOpts<K,V>} [opts]
     */
    constructor(opts) {
        this.#opts = opts;
        if(!this.#opts || (!this.#opts.singleMode && !this.#opts.bulkMode))
            throw new Error(`use-deferred-context: Missing 'singleMode' or 'bulkMode' option.`);

        if(this.#opts.singleMode && this.#opts.bulkMode)
            throw new Error(`use-deferred-context: Cannot use both 'singleMode' and 'bulkMode' options.`);

        if(this.#opts.singleMode){
            if(!this.#opts.singleMode.resolve)
                throw new Error(`use-deferred-context: Missing 'singleMode.resolve' option.`);
            if(typeof this.#opts.singleMode.resolve !== 'function')
                throw new Error(`use-deferred-context: Invalid 'singleMode.resolve' option, it must be a function.`);

            this.#resolveFn = function(id){ return this.#opts.singleMode.resolve(id) };

        } else if (this.#opts.bulkMode){
            if(!this.#opts.bulkMode.resolve)
                throw new Error(`use-deferred-context: Missing 'bulkMode.resolve' option.`);
            if(typeof this.#opts.bulkMode.resolve !== 'function')
                throw new Error(`use-deferred-context: Invalid 'bulkMode.resolve' option, it must be a function.`);


            const bulkResolver = useDebounceResolve(async (ids, resolveItem, rejectItem) => {
                try{
                    await this.#opts.bulkMode.resolve(ids, resolveItem, rejectItem);
                } catch (err) {
                    if(this.#opts.logErrors)
                        console.error(`use-deferred-context: Error while resolving in bulk: `, err);
                    for (let id of ids)
                        rejectItem(id, err);
                }
            }, {
                delay: this.#opts.bulkMode.delay ?? 300,
                maxWait: this.#opts.bulkMode.maxWait ?? 1000,
                logErrors: this.#opts.logErrors,
            });

            this.#resolveFn = function(id){ return bulkResolver.handle(id) };
        }
    }



    /**
     *
     * @param {Deferred<K,V>} deferred
     * @return {Promise<void>}
     */
    async #tryResolve(deferred){
        try {
            this.#deferredById.value.set(deferred.id, deferred.withLoading(true));
            const data = await this.#resolveFn(deferred.id);
            this.#deferredById.value.set(deferred.id, Deferred.resolved(deferred.id, data));
        } catch (err) {
            if(this.#opts.logErrors)
                console.error(err);
            this.#deferredById.value.set(deferred.id, Deferred.rejected(deferred.id, err));
        }
    }



    /**
     *
     * @param {K} id
     * @returns {Deferred<K, V>}
     */
    getById(id){
        if(!this.#deferredById.value.has(id)){
            // *Queueing request if not created yet:
            const deferred = new Deferred(id, true);
            this.#deferredById.value.set(id, deferred);
            this.#tryResolve(deferred); // Not awaiting the Promise
        }

        return this.#deferredById.value.get(id);
    }



    /**
     *
     * @param {K} id
     * @param {V} data
     */
    upsertResolved(id, data){
        this.#deferredById.value.set(id, Deferred.resolved(id, data));
    }



    /**
     *
     * @param {K} id
     * @param {Error} error
     */
    upsertRejected(id, error){
        this.#deferredById.value.set(id, Deferred.rejected(id, error));
    }



    /**
     *
     * @param {Deferred<K,V>} deferred
     */
    upsert(deferred){
        this.#deferredById.value.set(deferred.id, deferred);
    }



    /**
     *
     * @param {K} id
     */
    removeById(id){
        this.#deferredById.value.delete(id);
    }



    /**
     *
     * @param {K} id
     */
    invalidateById(id){
        let deferred;
        if(this.#deferredById.value.has(id)){
            deferred = this.#deferredById.value.get(id);
            this.#deferredById.value.set(deferred.id, deferred.withLoading(true));
        } else{
            deferred = new Deferred(id, true);
            this.#deferredById.value.set(id, deferred);
        }

        this.#tryResolve(this.#deferredById.value.get(id)); // Not awaiting the Promise
    }

}