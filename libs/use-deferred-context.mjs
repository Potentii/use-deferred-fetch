import DeferredContext from "./deferred-context.mjs";


export default function useDeferredContext(opts){
    return new DeferredContext(opts);
}

