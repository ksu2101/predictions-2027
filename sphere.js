class GlassSphere {
 constructor(canvas) {
  this.canvas = canvas;
  this.gl = canvas.getContext('webgl', {alpha:true, antialias:true, preserveDrawingBuffer:true, premultipliedAlpha:false});
  if (!this.gl) throw new Error('WebGL unavailable');
  const gl = this.gl;
  const vertex = 'attribute vec2 position;varying vec2 point;void main(){point=position;gl_Position=vec4(position,0.,1.);}';
  const fragment = `
   precision highp float;
   varying vec2 point;
   uniform sampler2D numberImage;
   uniform sampler2D portraitImage;
   uniform sampler2D environmentImage;
   uniform float environmentReady;
   uniform float angle;
   uniform float time;
   uniform float variation;
   float randomCell(vec2 cell){
    return fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
   }
   vec3 glitter(vec3 surface,vec2 screen,float density,float offset){
    // Cylindrical coordinates keep each fleck attached to the rotating sphere.
    vec2 grid=vec2(atan(surface.x,surface.z)/6.2831853+.5,
                   asin(clamp(surface.y,-1.,1.))/3.1415927+.5)*density;
    vec2 cell=floor(grid);
    float seed=randomCell(cell+offset+variation*17.31);
    vec2 center=vec2(.22)+.56*vec2(randomCell(cell+13.7+offset),
                                 randomCell(cell+54.2+offset));
    vec2 delta=fract(grid)-center;
    vec2 direction=normalize(screen+vec2(.001));
    vec2 rays=vec2(dot(delta,direction),dot(delta,vec2(-direction.y,direction.x)));
    float core=exp(-dot(delta,delta)/.0038);
    float ray=exp(-rays.x*rays.x/.035-rays.y*rays.y/.0009);
    float crossRay=exp(-rays.x*rays.x/.0012-rays.y*rays.y/.012);
    vec3 prism=.55+.45*cos(6.2831853*(seed+vec3(0.,.33,.67)+rays.x*1.6));
    float brightness=.55+.45*pow(abs(.5+.5*sin(angle*5.+seed*21.)),2.);
    float edgeArea=smoothstep(.22,.64,length(screen));
    float selected=step(.73,seed);
    return selected*edgeArea*brightness*
           (vec3(1.,.98,.93)*core*.95+prism*(ray*.9+crossRay*.4));
   }
   void main(){
    vec2 p=point/0.97;
    float radius=dot(p,p);
    if(radius>1.0)discard;
    vec3 n=vec3(p,sqrt(1.0-radius));
    float c=cos(angle),s=sin(angle);
    vec3 local=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
    vec2 uv=vec2(0.5+0.5*local.x,0.5+0.5*local.y);
    vec4 base;
    if(local.z>=0.0)base=texture2D(numberImage,uv);
    else base=texture2D(portraitImage,vec2(1.0-uv.x,uv.y));
    float shade=0.76+0.24*n.z;
    float glassEdge=smoothstep(.86,1.,sqrt(radius));
    vec3 baseColor=base.rgb*base.a*shade*(1.-glassEdge*.48);
    // Refraction uses the actual foliage behind this particular ornament
    vec2 refractedUV=.5+p*(.365+.17*radius*radius);
    vec3 transmitted=texture2D(environmentImage,refractedUV).rgb;
    float glassFresnel=.04+.96*pow(1.-n.z,5.);
    // Neutral, illuminated clear glass rather than a tinted dark surface
    float transmissionLuma=dot(transmitted,vec3(.2126,.7152,.0722));
    transmitted=mix(transmitted,vec3(transmissionLuma),.13)*1.18;
    transmitted*=1.-glassFresnel*.32;
    float interiorShadow=local.z>=0.0?texture2D(numberImage,uv+vec2(.018,-.022)).a:0.;
    transmitted*=1.-interiorShadow*(1.-base.a)*.28;
    vec3 transmittedColor=transmitted*(1.-base.a)*environmentReady;
    vec3 color=baseColor+transmittedColor;
    float profile=mod(variation,5.);
    float highlightSeed=randomCell(vec2(variation+3.,17.));
    float phase=variation*2.399963;
    float a=sin(phase),b=cos(phase);
    vec2 h=mat2(b,-a,a,b)*p;
    vec3 hn=vec3(h,n.z);
    vec3 light=normalize(vec3(-0.45,0.65,1.5));
    vec3 halfway=normalize(light+vec3(0.,0.,1.));
    float reflection=pow(max(dot(hn,halfway),0.),160.);
    float streak=exp(-pow(abs((h.x+0.42)/0.12),2.)-pow(abs((h.y-0.7)/0.045),2.));
    float small=exp(-pow(abs((h.x-0.82)/0.025),2.)-pow(abs((h.y+0.23)/0.13),2.));
    float fresnel=pow(1.-n.z,3.);
    vec3 rim=vec3(.77,.82,.82)*fresnel*.18;
    float edgeBand=exp(-pow(abs((sqrt(radius)-.978)/.007),2.));
    float innerBand=exp(-pow(abs((sqrt(radius)-.947)/.012),2.));
    float edgeLight=.32+.68*max(dot(normalize(vec3(h,.15)),normalize(vec3(-.6,.8,.2))),0.);
    color+=edgeBand*vec3(.91,.94,.92)*edgeLight*.40;
    color+=innerBand*vec3(.59,.65,.63)*edgeLight*.14;
    color+=rim+vec3(1.,.98,.91)*(reflection*.12+streak*.12)+vec3(.62,.8,1.)*small*.065;
    float sparkle=pow(max(dot(hn,normalize(vec3(.57,.53,.72))),0.),1800.);
    color+=glitter(local,p,32.+mod(variation,5.),variation)*.22+glitter(local,p,21.,74.8+variation)*.14;
    float lowerGlint=exp(-pow(abs((h.x+.64)/.026),2.)-pow(abs((h.y+.57)/.12),2.));
    float topGlint=exp(-pow(abs((h.x-.28)/.09),2.)-pow(abs((h.y-.91)/.018),2.));
    color+=vec3(.8,.9,1.)*lowerGlint*.09+vec3(1.,.96,.84)*topGlint*.12;
    color+=sparkle*vec3(.72,.86,1.)*(.10+.03*sin(time*1.4));
    // Curved window reflections and a second inner edge give the shell thickness
    float windowLeft=exp(-pow(abs((h.x+.64-.13*h.y*h.y)/.10),2.)-pow(abs((h.y-.19)/.49),4.));
    float windowRight=exp(-pow(abs((h.x-.73+.10*h.y*h.y)/.045),2.)-pow(abs((h.y+.04)/.53),4.));
    float crown=exp(-pow(abs((length(p-vec2(.02,-.08))-.88)/.024),2.))*smoothstep(.38,.82,h.y);
    float broadReflection=exp(-pow(abs((h.x+.48-.18*h.y*h.y)/.20),2.)-pow(abs((h.y-.28)/.48),4.));
    float reflectedFrame=1.-.72*exp(-pow(abs((h.y-.10)/.025),2.));
    vec2 reflectionUV=.5+vec2(-h.x,h.y)*(.24+.20*n.z);
    vec3 branchReflection=texture2D(environmentImage,reflectionUV).rgb;
    vec3 reflected=vec3(.92,.96,.96)*(windowLeft*(.12+.20*highlightSeed)+windowRight*(.15+.23*(1.-highlightSeed))+crown*(.15+.15*highlightSeed)+broadReflection*reflectedFrame*.10);
    reflected+=branchReflection*(.18+glassFresnel*.6)*environmentReady;
    // A dark inner rim next to a brighter outer rim reads as thick glass
    float innerDark=exp(-pow(abs((sqrt(radius)-.92)/.022),2.));
    color*=1.-innerDark*.42;
    // Five light-source shapes, each with a stable individual angle and proportion
    vec3 reflectedRay=reflect(vec3(0.,0.,-1.),hn);
    float panelU=atan(reflectedRay.x,reflectedRay.z);
    float panelV=asin(clamp(reflectedRay.y,-1.,1.));
    float panelCenter=.86+.37*highlightSeed;
    float verticalCenter=-.18+.46*randomCell(vec2(variation,31.));
    float sourceShape=0.;
    float sourceHeight=.42+.30*randomCell(vec2(variation,7.));
    if(profile<.5){
     float width=.23+.14*highlightSeed;
     sourceShape=(1.-smoothstep(width,width+.09,abs(panelU-panelCenter)))
                 *(1.-smoothstep(sourceHeight,sourceHeight+.12,abs(panelV-verticalCenter)));
     sourceShape*=1.-.72*exp(-pow(abs((panelV-verticalCenter-.12)/.027),2.));
    }else if(profile<1.5){
     sourceShape=exp(-pow(abs((panelU-panelCenter)/(.07+.05*highlightSeed)),2.)
                     -pow(abs((panelV-verticalCenter)/.86),4.));
    }else if(profile<2.5){
     float bars=exp(-pow(abs((panelU-panelCenter-.16)/.065),2.))
               +.61*exp(-pow(abs((panelU-panelCenter+.12)/.047),2.));
     sourceShape=bars*exp(-pow(abs((panelV-verticalCenter)/sourceHeight),4.));
    }else if(profile<3.5){
     sourceShape=exp(-pow(abs((panelU-panelCenter)/(.29+.09*highlightSeed)),2.)
                     -pow(abs((panelV-verticalCenter)/.25),2.));
    }else{
     sourceShape=exp(-pow(abs((length(h-vec2(-.04,-.07))-.87)/.035),2.))
                  *smoothstep(.15,.55,h.y)*(1.-smoothstep(.55,.89,abs(h.x)));
    }
    float windowShadow=.84+.16*sin(panelV*15.+panelU*12.);
    reflected+=vec3(.97,.98,.93)*sourceShape*windowShadow*(.48+.22*highlightSeed);
    // Reflected warm light under the bowl and a concentrated edge caustic
    float bowl=exp(-pow(abs((p.y+.72+.09*p.x*p.x)/.09),2.)-pow(abs(p.x/.74),4.));
    float caustic=exp(-pow(abs((sqrt(radius)-.956)/.016),2.))*smoothstep(.45,.91,-p.y);
    reflected+=vec3(.95,.86,.69)*(bowl*(.07+.07*highlightSeed)+caustic*(.23+.23*highlightSeed));
    color+=reflected*.50;
    float sideShade=smoothstep(.57,.98,sqrt(radius))*.18;
    vec3 highlights=max(color-baseColor-transmittedColor,vec3(0.));
    float reflectionAlpha=max(highlights.r,max(highlights.g,highlights.b));
    float opacity=mix(clamp(base.a+reflectionAlpha*.9+sideShade,.025,1.),1.,environmentReady);
    gl_FragColor=vec4(color/max(opacity,.025),opacity*(1.-smoothstep(.994,1.,radius)));
   }`;
  function shader(kind, code) {
   const result=gl.createShader(kind);gl.shaderSource(result,code);gl.compileShader(result);
   if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(result));
   return result;
  }
  this.program=gl.createProgram();
  gl.attachShader(this.program,shader(gl.VERTEX_SHADER,vertex));
  gl.attachShader(this.program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(this.program);
  if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program));
  gl.useProgram(this.program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const location=gl.getAttribLocation(this.program,'position');gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
  this.angle=gl.getUniformLocation(this.program,'angle');
  this.time=gl.getUniformLocation(this.program,'time');
  this.variation=gl.getUniformLocation(this.program,'variation');
  this.environmentReady=gl.getUniformLocation(this.program,'environmentReady');
  this.textures=[0,1,2].map(unit=>{
   const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
   gl.uniform1i(gl.getUniformLocation(this.program,['numberImage','portraitImage','environmentImage'][unit]),unit);
   return texture;
  });
 }
 texture(unit,image) {
  const gl=this.gl;
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,this.textures[unit]);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  if(unit===2)gl.uniform1f(this.environmentReady,1);
 }
 draw(angle,time=0,variation=0) {
  const gl=this.gl;gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(this.variation,variation);gl.uniform1f(this.angle,angle);gl.uniform1f(this.time,time);gl.drawArrays(gl.TRIANGLES,0,6);
 }
}
