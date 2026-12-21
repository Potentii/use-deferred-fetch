/**
 * @template K, V
 */
export default class Deferred{

    /**
     * @type {K}
     */
    __id;

    /**
     * @type {boolean}
     */
    __loading;

    /**
     * @type {?V}
     */
    __data;

    /**
     * @type {?Error}
     */
    __error;


    /**
     * @type {EDeferredStatus}
     */
    __status;


    /**
     * @type {EventTarget}
     */
    __ee = new EventTarget();

    /**
     * @type {AbortController}
     */
    __controller = new AbortController();


    /**
     *
     * @param {K} id
     * @param {boolean} loading
     * @param {?V} data
     * @param {?Error} error
     * @param {EDeferredStatus} status
     */
    constructor(id, loading, data, error, status){
        this.__id = id;
        this.__loading = loading;
        this.__data = data;
        this.__error = error;
        this.__status = status;
    }


    /**
     * @return {K}
     */
    get id(){
        return this.__id;
    }

    /**
     * @return {boolean}
     */
    get loading(){
        return this.__loading;
    }

    /**
     * @return {?V}
     */
    get data(){
        return this.__data;
    }

    /**
     * @return {?Error}
     */
    get error(){
        return this.__error;
    }

    /**
     * @return {EDeferredStatus}
     */
    get status(){
        return this.__status;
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
        this.__loading = true;
        this.__data = undefined;
        this.__error = undefined;
        this.__status = 'pending';

        this.__resetEvents();

        return this;
    }


    /**
     * @param {V} data
     * @return {Deferred<K,V>}
     */
    resolve(data){
        this.__loading = false;
        this.__data = data;
        this.__error = undefined;
        this.__status = 'fulfilled';

        const event = new CustomEvent('resolve', { detail: data });
        this.__ee.dispatchEvent(event);
        this.__controller.abort('fulfilled');

        return this;
    }

    /**
     * @param {Error} error
     * @return {Deferred<K,V>}
     */
    reject(error){
        this.__loading = false;
        this.__data = undefined;
        this.__error = error;
        this.__status = 'rejected';

        const event = new CustomEvent('reject', { detail: error });
        this.__ee.dispatchEvent(event);
        this.__controller.abort('rejected');

        return this;
    }


    __resetEvents(){
        this.__controller.abort('reset');

        this.__ee = new EventTarget();
        this.__controller = new AbortController();
    }


    /**
     * @return {Promise<?V>}
     */
    promise() {
        return new Promise((resolve, reject) => {
            if(this.__status === 'fulfilled'){
                resolve(this.__data);
            } else if(this.__status === 'rejected'){
                reject(this.__error);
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
            this.__ee.addEventListener('resolve', e => resolve.call(null, e.detail), { once: true, signal: this.__controller.signal });
        if(typeof reject === "function")
            this.__ee.addEventListener('reject', e => reject.call(null, e.detail), { once: true, signal: this.__controller.signal });
        return this;
    }

    /**
     * @param {(err?: Error) => (any|void)} reject
     * @return {Deferred<K,V>}
     */
    catch(reject){
        if(typeof reject === "function")
            this.__ee.addEventListener('reject', e => reject.call(null, e.detail), { once: true, signal: this.__controller.signal });
        return this;
    }

}