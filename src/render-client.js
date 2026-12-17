(function(root){
  function createRenderClient(){
    let worker=null,seq=0,revision=null,failed=false;
    const pending=new Map();
    function reset(disable=false){
      if(worker)worker.terminate();worker=null;revision=null;failed=failed||disable;
      for(const p of pending.values())p.reject(new Error(disable?'Worker unavailable':'Cancelled'));
      pending.clear();
    }
    function request(type,state,rev,index,showMargins=true){
      if(failed||typeof Worker==='undefined')return Promise.reject(new Error('Worker unavailable'));
      return new Promise((resolve,reject)=>{
        try{
          if(!worker){
            worker=new Worker('./src/render-worker.js');
            worker.onmessage=({data:r})=>{const p=pending.get(r.id);if(!p)return;pending.delete(r.id);if(r.error)p.reject(Error(r.error));else p.resolve(r);};
            worker.onerror=()=>reset(true);
            worker.onmessageerror=()=>reset(true);
          }
          const id=++seq;
          pending.set(id,{resolve,reject});
          worker.postMessage({id,type,revision:rev,state:revision===rev?undefined:state,index,showMargins});
          revision=rev;
        }catch(e){reset(true);reject(e);}
      });
    }
    return {request,cancel:()=>{if(pending.size)reset();},dispose:()=>reset(),get active(){return pending.size>0;}};
  }
  root.Trazo=root.Trazo||{};root.Trazo.RenderClient={createRenderClient};
})(globalThis);
