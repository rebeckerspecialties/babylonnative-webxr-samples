const {join,resolve}=require("node:path");
const root=resolve(process.env.WEBXR_SAMPLES_DIR || join(__dirname,"../third_party/webxr-samples"));
const deps=join(__dirname,"../node_modules");
if (!process.argv[2]) throw Error("Usage: node qualification/buildFlatSelection.cjs <output.js>");
const original=require("../benchmarkPlugin.cjs")();
const plugin={name:"flat-selection-control",setup(build){
  original.setup({onResolve:(opts,fn)=>build.onResolve(opts,fn),onLoad(opts,fn){
    if(opts.namespace!=="benchmark")return build.onLoad(opts,fn);
    build.onLoad(opts,()=>{
      const file=fn(),i=file.contents.lastIndexOf(" let deadline;");
      if(i<0)throw Error("Review entry point");
      const text=file.contents.slice(0,i).replace(/targetScene.addNode\(new Gltf2GPUNode\(\{url: root\+'spatial\/cube-room\/cube-room.gltf'\}\)\);/,"")
        .replace(/targetScene.enableStats\(true\);[\s\S]*?targetScene\._stats.translation = \[0, 1.0, -0.75\];/,"")
        .replace("const canvasSize = resizeCanvasToDisplaySize();","const canvasSize = {width:2032,height:2245};");
      return {...file,contents:text+`
      const report=globalThis.__nativePlaygroundStatus;
      device=globalThis.engine._device;
      report("grid-device-ready");
      device.addEventListener?.("uncapturederror",e=>report("grid-error: "+e.error.message));
      const fmt="bgra8unorm";
      const tex=device.createTexture({size:[2032,2245],format:fmt,usage:GPUTextureUsage.RENDER_ATTACHMENT});
      canvasContext={getCurrentTexture:()=>tex};
      createRendererAndScene(fmt);
      const modes=[[3,3],[2,2],[3,2],[2,3],[2,2],[3,3]];
      if(!device.features.has("timestamp-query"))throw Error("Missing hardware timestamps");
      const qs=device.createQuerySet({type:"timestamp",count:4});
      const resolveBuf=device.createBuffer({size:32,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});
      const read=device.createBuffer({size:32,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
      let mode=0,n=0,warm=performance.now(),prev=0,durations=[],gpu=[],stamp=null,busy=false,done=false;
      const original=device.createCommandEncoder;
      device.createCommandEncoder=function(desc){
        const encoder=original.call(this,desc);
        if(stamp)for(const [method,slot] of [["beginComputePass",0],["beginRenderPass",2]]){
          const begin=encoder[method];encoder[method]=function(options){
            if(stamp && !stamp.has(slot)){stamp.add(slot);options={...options,timestampWrites:{querySet:qs,beginningOfPassWriteIndex:slot,endOfPassWriteIndex:slot+1}};}
            return begin.call(this,options);};}
        return encoder;};
      const advance=()=>{grid=modes[mode];syncShapeCount();report("grid-active:"+JSON.stringify([grid,shapes.filter(s=>s.active).length]));};
      const frame=()=>{
        if(done)return;
        const now=performance.now(),capture=!busy && now-warm>4000 && (++n%8)===0;
        if(capture)stamp=new Set();
        scene.startFrame();updateShapeMatrices(now);
        rippleAnimator.update();drawCanvasFrame();scene.endFrame();
        if(capture){
          const slots=stamp;stamp=null;
          if(slots.size!==2)throw Error("Expected ripple and raster passes: "+slots.size);
          const e=original.call(device);e.resolveQuerySet(qs,0,4,resolveBuf,0);e.copyBufferToBuffer(resolveBuf,0,read,0,32);device.queue.submit([e.finish()]);
          const stage=mode;busy=true;read.mapAsync(GPUMapMode.READ).then(()=>{
            const t=new BigUint64Array(read.getMappedRange());if(stage===mode)gpu.push([Number(t[1]-t[0])/1e6,Number(t[3]-t[2])/1e6]);
            read.unmap();busy=false;}).catch(e=>report("grid-error:"+e));}
        if(now-warm>4000){if(prev)durations.push(now-prev);prev=now;}
        if(now-warm>20000){const total=durations.reduce((a,b)=>a+b,0);
          const med=i=>gpu.map(pair=>pair[i]).sort((a,b)=>a-b)[Math.floor(gpu.length/2)];
          report("grid-result:"+JSON.stringify({grid,cadence:durations.length*1000/total,n:durations.length,gpuSamples:gpu.length,rippleMs:med(0),rasterMs:med(1)}));
          if(++mode===modes.length){done=true;device.createCommandEncoder=original;report("grid-complete");return;}
          prev=0;durations=[];gpu=[];warm=now;advance();}
      };
      advance();globalThis.flatGridScene.onBeforeRenderObservable.add(frame);
      }`};
    });
  }});
}};
require("esbuild").build({stdin:{contents:'import {runBenchmark} from "input-selection-page"; globalThis.createScene=engine=>{const s=globalThis.flatGridScene=new BABYLON.Scene(engine);s.activeCamera=new BABYLON.FreeCamera("flat control",BABYLON.Vector3.Zero(),s);s.onBeforeRenderObservable.addOnce(()=>runBenchmark("",false,true).catch(e=>globalThis.__nativePlaygroundStatus("grid-error:"+e.message+" "+e.stack)));return s;};',resolveDir:root},bundle:true,format:"iife",target:"es2021",plugins:[plugin],nodePaths:[deps],outfile:resolve(process.argv[2])}).catch(error=>{console.error(error);process.exitCode=1;});
