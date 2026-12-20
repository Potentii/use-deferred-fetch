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
     * @param {K} id
     * @return {Promise<void>}
     */
    async #tryResolve(id){
        try {
            // *Set as loading:
            this.upsertLoading(id);

            // *Resolving the deferred:
            const data = await this.#resolveFn(id);

            // *Checking the deferred return type:
            if(data && data instanceof Deferred) {
                // *If it is another deferred:
                try {
                    // *Awaiting the returned deferred to resolve:
                    const returnedData = await data.promise();

                    // *Setting the original deferred as resolved:
                    this.upsertResolved(id, returnedData);
                } catch (err){
                    // *Logging the error if it is enabled: (This probably is a double log, because the other deferred may be logging this error as well)
                    if(this.#opts.logErrors)
                        console.error(err);

                    // *Rejecting the original deferred:
                    this.upsertRejected(id, err);
                }

            } else {
                // *If the returned value is not a deferred, we may resolve it directly:

                // *Setting the deferred as resolved:
                this.upsertResolved(id, data);
            }
        } catch (err) {
            // *Logging the error if it is enabled:
            if(this.#opts.logErrors)
                console.error(err);

            // *Rejecting the deferred:
            this.upsertRejected(id, err);
        }
    }



    /**
     *
     * @param {K} id
     * @returns {Deferred<K, V>}
     */
    getById(id){
        if(!this.#deferredById.value.has(id)){
            // *Adding the deferred, if not created yet:
            const deferred = Deferred.loading(id);
            this.#deferredById.value.set(id, deferred);
            this.#tryResolve(id); // Not awaiting the Promise
        }

        return this.#deferredById.value.get(id);
    }



    /**
     *
     * @param {K} id
     */
    upsertLoading(id){
        if(this.#deferredById.value.has(id)){
            this.#deferredById.value.get(id).startLoading();
        } else{
            this.#deferredById.value.set(id, Deferred.loading(id));
        }
    }



    /**
     *
     * @param {K} id
     * @param {V} data
     */
    upsertResolved(id, data){
        if(this.#deferredById.value.has(id)){
            this.#deferredById.value.get(id).resolve(data);
        } else{
            this.#deferredById.value.set(id, Deferred.resolved(id, data));
        }
    }



    /**
     *
     * @param {K} id
     * @param {Error} error
     */
    upsertRejected(id, error){
        if(this.#deferredById.value.has(id)){
            this.#deferredById.value.get(id).reject(error);
        } else{
            this.#deferredById.value.set(id, Deferred.rejected(id, error));
        }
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
        if(!this.#deferredById.value.has(id)){
            this.#deferredById.value.set(id, Deferred.loading(id));
        }

        this.#tryResolve(id); // Not awaiting the Promise
    }

}