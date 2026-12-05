// Untimed visual control for the offscreen A14 benchmark. Keep the timing harness unchanged.
(() => {
    const prior = globalThis.__nativePlaygroundConfigureEngine;
    globalThis.__nativePlaygroundConfigureEngine = engine => {
        prior?.(engine);
        const device = engine._device, createTexture = device.createTexture;
        let texture, bindGroup, pipeline, frames = 0;
        device.createTexture = function(desc) {
            if (desc.size?.[0] === 2032 && desc.size?.[1] === 2245 && desc.format === "bgra8unorm" &&
                desc.usage === GPUTextureUsage.RENDER_ATTACHMENT && !desc.sampleCount && !texture) {
                texture = createTexture.call(this, {...desc, usage: desc.usage | GPUTextureUsage.TEXTURE_BINDING});
                return texture;
            }
            return createTexture.call(this, desc);
        };
        // Babylon submits its own main-surface clear before this notification.
        engine.onEndFrameObservable.add(() => {
            if (!texture) return;
            const surface = engine._context.getCurrentTexture();
            if (!pipeline) {
                const shader = device.createShaderModule({code: `
                    @group(0) @binding(0) var source: texture_2d<f32>;
                    @group(0) @binding(1) var samp: sampler;
                    struct Out { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
                    @vertex fn vs(@builtin(vertex_index) i:u32) -> Out {
                        var o:Out; let uv=vec2f(f32((i<<1u)&2u), f32(i&2u));
                        o.uv=uv; o.pos=vec4f(uv*vec2f(2,-2)+vec2f(-1,1),0,1);return o;
                    }
                    @fragment fn fs(i:Out)->@location(0) vec4f{return textureSample(source,samp,i.uv);}`});
                pipeline=device.createRenderPipeline({layout:"auto",vertex:{module:shader,entryPoint:"vs"},fragment:{
                    module:shader,entryPoint:"fs",targets:[{format:"bgra8unorm-srgb"}]}});
                bindGroup=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
                    {binding:0,resource:texture.createView()},{binding:1,resource:device.createSampler({magFilter:"linear",minFilter:"linear"})}]});
            }
            const encoder=device.createCommandEncoder(), pass=encoder.beginRenderPass({colorAttachments:[{
                view:surface.createView({format:"bgra8unorm-srgb"}),loadOp:"clear",clearValue:{r:0,g:0,b:0,a:1},storeOp:"store"}]});
            const width=Math.min(surface.width, Math.floor(surface.height*2032/2245)), height=Math.floor(width*2245/2032);
            pass.setViewport(Math.floor((surface.width-width)/2),Math.floor((surface.height-height)/2),width,height,0,1);
            pass.setPipeline(pipeline);pass.setBindGroup(0,bindGroup);pass.draw(3);pass.end();device.queue.submit([encoder.finish()]);
            if (++frames === 3) globalThis.__nativePlaygroundStatus("grid-preview:presented:"+surface.format+":"+width+"x"+height);
        });
    };
})();
