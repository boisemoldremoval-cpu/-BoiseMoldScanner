// Sun shadows that are crisp where things touch and spread softly with distance from whatever casts them.
// shadowRadius carries two numbers from the quality preset: half-width of the shadow map in metres * 100 + filter samples.
import * as T from 'three';
export const pack = (span, taps) => span * 100 + taps;
export function softShadows() {
  const C = T.ShaderChunk, s = C.shadowmap_pars_fragment, a = s.indexOf('float getShadow('), b = s.indexOf('#if', s.indexOf('if ( frustumTest )')), e = s.indexOf('return mix( 1.0, shadow, shadowIntensity );', a); if (a < 0 || b < 0 || e < 0 || C.softSun) return; C.softSun = s;
  C.shadowmap_pars_fragment = s.slice(0, a) + `
vec2 sunDisc(float i,float n,float a){float r=sqrt((i+.5)/n),t=i*2.399963+a;return r*vec2(cos(t),sin(t));}
float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowIntensity,float shadowBias,float shadowRadius,vec4 shadowCoord){
  vec3 q=shadowCoord.xyz/shadowCoord.w;vec3 dx=dFdx(q),dy=dFdy(q);
  float edge=max(abs(q.x-.5),abs(q.y-.5));if(edge>=.5||q.z>1.)return 1.;
  float span=floor(shadowRadius/100.),taps=shadowRadius-span*100.,perM=.5/span,depthM=189.;
  // slope of the lit surface in light space, so wide filters do not shade the surface with itself
  float det=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(det)>1e-14?vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det:vec2(0.);
  float lim=6./(perM*depthM),gl=length(g);if(gl>lim)g*=lim/gl;
  float z=q.z+shadowBias,ang=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float search=.42*perM,sum=0.,hits=0.,nb=min(24.,taps);
  for(int i=0;i<24;i++){if(float(i)>=nb)break;vec2 o=sunDisc(float(i),nb,ang)*search;float d=unpackRGBAToDepth(texture2D(shadowMap,q.xy+o)),r=z+dot(g,o);if(d<r){sum+=r-d;hits+=1.;}}
  if(hits<.5)return 1.;
  float gap=sum/hits*depthM,w=max(clamp(gap*.042,.018,.42)*perM,1.1/shadowMapSize.x),lit=0.;
  for(int i=0;i<40;i++){if(float(i)>=taps)break;vec2 o=sunDisc(float(i),taps,ang+1.3)*w;lit+=smoothstep(-.0004,.0004,unpackRGBAToDepth(texture2D(shadowMap,q.xy+o))-z-dot(g,o));}
  return mix(1.,mix(lit/taps,1.,smoothstep(.41,.495,edge)),shadowIntensity);
}
` + s.slice(s.indexOf('}', e) + 1);
}
