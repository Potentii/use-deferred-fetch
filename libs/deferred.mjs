/**
 * @template K, V
 */
export default class Deferred{

    /**
     * @type {K}
     */
    #id;

    /**
     * @type {boolean}
     */
    #loading;

    /**
     * @type {?V}
     */
    #data;

    /**
     * @type {?Error}
     */
    #error;


    /**
     * @type {EDeferredStatus}
     */
    #status;


    /**
     * @type {EventTarget}
     */
    #ee = new EventTarget();

    /**
     * @type {AbortController}
     */
    #controller = new AbortController();


    /**
     *
     * @param {K} id
     * @param {boolean} loading
     * @param {?V} data
     * @param {?Error} error
     * @param {EDeferredStatus} status
     */
    constructor(id, loading, data, error, status){
        this.#id = id;
        this.#loading = loading;
        this.#data = data;
        this.#error = error;
        this.#status = status;
    }


    /**
     * @return {K}
     */
    get id(){
        return this.#id;
    }

    /**
     * @return {boolean}
     */
    get loading(){
        return this.#loading;
    }

    /**
     * @return {?V}
     */
    get data(){
        return this.#data;
    }

    /**
     * @return {?Error}
     */
    get error(){
        return this.#error;
    }

    /**
     * @return {EDeferredStatus}
     */
    get status(){
        return this.#status;
    }


    /**
     *
     * @param {K} id
     * @return {Deferred<K,V>}
     */
    static loading(id){
        return new Deferred(id, true, undefined, undefined, 'pending');
    }

    /**
     *
     * @param {K} id
     * @param {V} data
     * @return {Deferred<K,V>}
     */
    static resolved(id, data){
        return new Deferred(id, false, data, undefined, 'fulfilled');
    }

    /**
     *
     * @param {K} id
     * @param {Error} error
     * @return {Deferred<K,V>}
     */
    static rejected(id, error){
        return new Deferred(id, false, undefined, error, 'rejected');
    }


    /**
     *
     * @deprecated
     * @param {boolean} loading
     * @return {Deferred<K,V>}
     */
    withLoading(loading){
        return new Deferred(this.id, loading, this.data, this.error, 'pending');
    }

    /**
     *
     * @deprecated
     * @param {V} data
     * @return {Deferred<K,V>}
     */
    withData(data){
        return new Deferred(this.id, this.loading, data, this.error, 'fulfilled');
    }

    /**
     *
     * @deprecated
     * @param {?Error} error
     * @return {Deferred<K,V>}
     */
    withError(error){
        return new Deferred(this.id, this.loading, this.data, error, 'rejected');
    }


    /**
     * @return {Deferred<K,V>}
     */
    startLoading(){
        this.#loading = true;
        this.#data = undefined;
        this.#error = undefined;
        this.#status = 'pending';

        this.#resetEvents();

        return this;
    }


    /**
     * @param {V} data
     * @return {Deferred<K,V>}
     */
    resolve(data){
        this.#loading = false;
        this.#data = data;
        this.#error = undefined;
        this.#status = 'fulfilled';

        const event = new CustomEvent('resolve', { detail: data });
        this.#ee.dispatchEvent(event);
        this.#controller.abort('fulfilled');

        return this;
    }

    /**
     * @param {Error} error
     * @return {Deferred<K,V>}
     */
    reject(error){
        this.#loading = false;
        this.#data = undefined;
        this.#error = error;
        this.#status = 'rejected';

        const event = new CustomEvent('reject', { detail: error });
        this.#ee.dispatchEvent(event);
        this.#controller.abort('rejected');

        return this;
    }


    #resetEvents(){
        this.#controller.abort('reset');

        this.#ee = new EventTarget();
        this.#controller = new AbortController();
    }


    /**
     * @return {Promise<?V>}
     */
    promise() {
        return new Promise((resolve, reject) => {
            if(this.#status === 'fulfilled'){
                resolve(this.#data);
            } else if(this.#status === 'rejected'){
                reject(this.#error);
            } else{
                this.then(resolve).catch(reject);
            }
        });
    }


    /**
     * @param {(data?: ?V) => (any|void)} resolve
     * @param {(err?: Error) => (any|void)} [reject]
     * @return {Deferred<K,V>}
     */
    then(resolve, reject){
        if(typeof resolve === "function")
            this.#ee.addEventListener('resolve', e => resolve.call(null, e.detail), { once: true, signal: this.#controller.signal });
        if(typeof reject === "function")
            this.#ee.addEventListener('reject', e => reject.call(null, e.detail), { once: true, signal: this.#controller.signal });
        return this;
    }

    /**
     * @param {(err?: Error) => (any|void)} reject
     * @return {Deferred<K,V>}
     */
    catch(reject){
        if(typeof reject === "function")
            this.#ee.addEventListener('reject', e => reject.call(null, e.detail), { once: true, signal: this.#controller.signal });
        return this;
    }

}