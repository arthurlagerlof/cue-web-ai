// @ts-nocheck
import foxSvgSource from '../assets/fox-animation.svg?raw';

const foxMarkup = foxSvgSource.replace(/<script\b[^>]*>[\s\S]*?<\/script>/i, '');
export const HERO_INTRO_TIMING = { startDelay: 900, screenFade: 250, duration: 2500, foxDelay: 500, jump: 650, apexHold: 150, settle: 1200 } as const;

function createEngine(svg: SVGSVGElement) {
var CinEngine=function ye(e,t){var n={pos:`v`,org:`v`,p0:`v`,p1:`v`,rad:`n`,ts:`n`,te:`n`,to:`n`,rot:`n`,scl:`v`,op:`n`,fill:`c`,stk:`c`,sw:`n`,d:`m`,skw:`v`,fo:`n`,so:`n`,dof:`n`,sz:`v`,da:`a`},r={ease:[.25,.1,.25,1],in:[.42,0,1,1],out:[0,0,.58,1],inOut:[.42,0,.58,1],inSine:[.12,0,.39,0],outSine:[.61,1,.88,1],inOutSine:[.37,0,.63,1],inQuad:[.11,0,.5,0],outQuad:[.5,1,.89,1],inOutQuad:[.45,0,.55,1],inCubic:[.32,0,.67,0],outCubic:[.33,1,.68,1],inOutCubic:[.65,0,.35,1],inQuart:[.5,0,.75,0],outQuart:[.25,1,.5,1],inOutQuart:[.76,0,.24,1],inQuint:[.64,0,.78,0],outQuint:[.22,1,.36,1],inOutQuint:[.83,0,.17,1],inExpo:[.7,0,.84,0],outExpo:[.16,1,.3,1],inOutExpo:[.87,0,.13,1],inCirc:[.55,0,1,.45],outCirc:[0,.55,.45,1],inOutCirc:[.85,0,.15,1],inBack:[.36,0,.66,-.56],outBack:[.34,1.56,.64,1],inOutBack:[.68,-.6,.32,1.6]},i={},a={},o=2*Math.PI/3,s=2*Math.PI/4.5,c={hold:function(e){return e<1?0:1},outBounce:u,inBounce:function(e){return 1-u(1-e)},inOutBounce:function(e){return e<.5?(1-u(1-2*e))/2:(1+u(2*e-1))/2},outElastic:function(e){return e===0||e===1?e:2**(-10*e)*Math.sin((e*10-.75)*o)+1},inElastic:function(e){return e===0||e===1?e:-(2**(10*e-10))*Math.sin((e*10-10.75)*o)},inOutElastic:function(e){return e===0||e===1?e:e<.5?-(2**(20*e-10)*Math.sin((20*e-11.125)*s))/2:2**(-20*e+10)*Math.sin((20*e-11.125)*s)/2+1}};function l(e){var t=3*e[0],n=3*(e[2]-e[0])-t,r=1-t-n,i=3*e[1],a=3*(e[3]-e[1])-i,o=1-i-a;function s(e){return((r*e+n)*e+t)*e}function c(e){return((o*e+a)*e+i)*e}function l(e){return(3*r*e+2*n)*e+t}return function(e){var t=e,n,r,i,a=0,o=1;for(n=0;n<8;n++){if(r=s(t)-e,Math.abs(r)<1e-6)return c(t);if(i=l(t),Math.abs(i)<1e-6)break;t-=r/i}for(t=e;o-a>1e-6&&(r=s(t),!(Math.abs(r-e)<1e-6));)e>r?a=t:o=t,t=(a+o)/2;return c(t)}}function u(e){var t=7.5625,n=2.75;return e<1/n?t*e*e:e<2/n?t*(e-=1.5/n)*e+.75:e<2.5/n?t*(e-=2.25/n)*e+.9375:t*(e-=2.625/n)*e+.984375}function d(e,t){if(!e||e===`linear`)return t;if(typeof e!=`string`){var n=e.join(`,`);return(i[n]||(i[n]=l(e)))(t)}return c[e]?c[e](t):(i[e]||(i[e]=l(r[e]||r.ease)))(t)}function f(e){if(typeof e!=`string`)return null;var t=e.trim();if(t[0]===`#`){var n=t.slice(1);return(n.length===3||n.length===4)&&(n=n.replace(/./g,`$&$&`)),n.length===6&&(n+=`ff`),n.length===8?[parseInt(n.substr(0,2),16),parseInt(n.substr(2,2),16),parseInt(n.substr(4,2),16),parseInt(n.substr(6,2),16)/255]:null}var r=t.match(/^rgba?\(([^)]+)\)$/);if(r){var i=r[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);return i.length===3&&i.push(1),i.length===4?i:null}return null}function p(e){return!!e&&typeof e==`object`&&(e.g===`lin`||e.g===`rad`)&&e.s&&e.s.length>0}function m(e,t){var n=e.s;if(t<=n[0][0])return n[0][1];for(var r=0;r<n.length-1;r++)if(t<=n[r+1][0]){var i=n[r+1][0]-n[r][0];return g(n[r][1],n[r+1][1],i>0?(t-n[r][0])/i:0)}return n[n.length-1][1]}function h(e,t,n){if(p(e)||(e={g:t.g,a:t.a,cx:t.cx,cy:t.cy,r:t.r,p:t.p,ra:t.ra,rr:t.rr,s:[[0,e],[1,e]]}),p(t)||(t={g:e.g,a:e.a,cx:e.cx,cy:e.cy,r:e.r,p:e.p,ra:e.ra,rr:e.rr,s:[[0,t],[1,t]]}),e.g!==t.g)return n<1?e:t;var r=[];e.s.concat(t.s).forEach(function(e){r.indexOf(e[0])<0&&r.push(e[0])}),r.sort(function(e,t){return e-t});var i=e.s.length===t.s.length?e.s.map(function(e,r){return[e[0]+(t.s[r][0]-e[0])*n,g(e[1],t.s[r][1],n)]}):r.map(function(r){return[r,g(m(e,r),m(t,r),n)]}),a=function(e,t,r){return(e==null?r:e)+((t==null?r:t)-(e==null?r:e))*n},o={g:e.g,a:a(e.a,t.a,90),cx:a(e.cx,t.cx,.5),cy:a(e.cy,t.cy,.5),r:a(e.r,t.r,.5),s:i};if(e.p||t.p){var s=k(e),c=k(t);o.p=s.map(function(e,t){return e+(c[t]-e)*n})}return(e.ra!=null||t.ra!=null)&&(o.ra=a(e.ra,t.ra,0)),(e.rr!=null||t.rr!=null)&&(o.rr=a(e.rr,t.rr,1)),o}function g(e,t,n){if(p(e)||p(t))return h(e,t,n);var r=f(e),i=f(t);if(!r||!i)return n<1?e:t;var a=[0,1,2].map(function(e){return Math.round(r[e]+(i[e]-r[e])*n)}),o=r[3]+(i[3]-r[3])*n;return o>=.999?`rgb(`+a.join(`,`)+`)`:`rgba(`+a.join(`,`)+`,`+Math.round(o*1e3)/1e3+`)`}function _(e,t){if(!e||!t||e.length!==t.length)return!1;for(var n=0;n<e.length;n++)if(e[n].n.length!==t[n].n.length)return!1;return!0}function v(e,t,n){return _(e,t)?e.map(function(e,r){return{c:e.c,n:e.n.map(function(e,i){var a=t[r].n[i];return e.map(function(e,t){return e+(a[t]-e)*n})})}}):n<1?e:t}function y(e,t,n){e=e||[],t=t||[];var r=e.length,i=t.length,a=[],o;if(r!==i){if(!r)e=S(t.map(b),1);else if(!i)t=S(e.map(b),1);else{var s=r*i/x(r,i);e=S(e,s/r),t=S(t,s/i)}}for(o=0;o<e.length;o++)a.push(e[o]+(t[o]-e[o])*n);return a}function b(){return 0}function x(e,t){return t?x(t,e%t):e||1}function S(e,t){for(var n=[],r=0;r<t;r++)n=n.concat(e);return n}function C(e,t,n,r){return e===`c`?g(t,n,r):e===`a`?y(t,n,r):e===`m`?v(t,n,r):e===`v`?[t[0]+(n[0]-t[0])*r,t[1]+(n[1]-t[1])*r]:t+(n-t)*r}function ee(e,t,n,r,i){var a=i*i,o=a*i;return[0,1].map(function(s){return .5*(2*t[s]+(-e[s]+n[s])*i+(2*e[s]-5*t[s]+4*n[s]-r[s])*a+(-e[s]+3*t[s]-3*n[s]+r[s])*o)})}function te(e,t,n,r){var i=1-r,a=i*i*i,o=3*i*i*r,s=3*i*r*r,c=r*r*r;return[a*e[0]+o*(e[0]+t[0])+s*(n[0]+t[2])+c*n[0],a*e[1]+o*(e[1]+t[1])+s*(n[1]+t[3])+c*n[1]]}var ne={},re=0;function ie(e,t,n,r){if(r<=0||r>=1)return r;var i=e.join()+`;`+t.join()+`;`+n.join(),a=ne[i],o=64,s;if(!a){++re>400&&(ne={},re=1),a=[0];var c=e;for(s=1;s<=o;s++){var l=te(e,t,n,s/o);a.push(a[s-1]+Math.hypot(l[0]-c[0],l[1]-c[1])),c=l}ne[i]=a}var u=r*a[o];if(!(a[o]>0))return r;for(s=1;s<=o;s++)if(a[s]>=u)return(s-1+(u-a[s-1])/(a[s]-a[s-1]||1))/o;return 1}function ae(e,t,r){var i=e.t[t],a=i.length,o,s,c,l;if(a===1||r<=i[0][0])return i[0][1];if(r>=i[a-1][0])return i[a-1][1];for(o=0;o<a-1;o++)if(s=i[o],c=i[o+1],r<c[0])return l=d(s[2],(r-s[0])/(c[0]-s[0])),t===`pos`&&s[3]?te(s[1],s[3],c[1],e.ev?ie(s[1],s[3],c[1],l):l):t===`pos`&&e.sm&&a>2?ee((i[o-1]||s)[1],s[1],c[1],(i[o+2]||c)[1],l):C(n[t]||(typeof s[1]==`string`?`c`:typeof s[1]==`object`?`v`:`n`),s[1],c[1],l);return i[a-1][1]}function oe(e){return typeof e==`number`||!!e&&e.length===2&&typeof e[0]==`number`&&typeof e[1]==`number`}function se(e,t,n,r){return typeof e==`number`?e+(t-n)*r:[e[0]+(t[0]-n[0])*r,e[1]+(t[1]-n[1])*r]}function ce(e,t,n,r,i,a,o){var s=i-r,c=o.s;if(!(s>0))return ae(e,t,n);var l=ae(e,t,r),u=ae(e,t,i),d=(c===`o`||c===`c`)&&oe(l);if(c===`c`&&d){var f=Math.min(s/2,.01),p=a>0?i:r;return se(ae(e,t,p),ae(e,t,p),ae(e,t,p-a*f),(a>0?n-i:r-n)/f)}var m=a>0?n-i:r-n,h=Math.floor(m/s),g=m-h*s;o.x>0&&m>=o.x*s&&(h=o.x-1,g=s);var _=c===`p`&&h%2==0,v=ae(e,t,a>0?_?i-g:r+g:_?r+g:i-g);return c===`o`&&d?se(v,u,l,a*(h+1)):v}function le(e,t,n,r,i){var a=r.length,o=i.n>=2?Math.min(i.n,a):a,s=i.w||`a`;return s!==`b`&&n>r[a-1][0]?ce(e,t,n,r[a-o][0],r[a-1][0],1,i):s!==`a`&&n<r[0][0]?ce(e,t,n,r[0][0],r[o-1][0],-1,i):ae(e,t,n)}function ue(e,t){var n=Math.imul((e|0)^Math.imul(t|0,668265261),739982445);return n=Math.imul(n^n>>>15,695872825),n^=n>>>15,(n>>>0)/4294967295*2-1}function de(e,t){var n=Math.floor(e),r=e-n,i=ue(n-1,t),a=ue(n,t),o=ue(n+1,t),s=ue(n+2,t);return .5*(2*a+(o-i)*r+(2*i-5*a+4*o-s)*r*r+(3*a-i-3*o+s)*r*r*r)}function fe(e,t,n,r){if(!(r>0))return de(e*t,n);var i=e-Math.floor(e/r)*r,a=i/r;return de(i*t,n)*(1-a)+de((i-r)*t,n)*a}function pe(t,n,r,i){var a=i.lp<0?e.dur||1:i.lp||0,o=+i.a||0,s=i.f>0?i.f:1,c=i.sd|0;if(typeof n==`number`)return n+o*fe(r,s,c,a);if(!oe(n))return n;var l=o*fe(r,s,c,a);return[n[0]+l,n[1]+(t===`scl`?l:o*fe(r,s,c+7919,a))]}function me(e,t,n,r,i){var a=i.lp&&!i.lp.off?i.lp:null,o=i.wg&&!i.wg.off?i.wg:null,s=a&&r.length>1?le(e,t,n,r,a):ae(e,t,n);return o?pe(t,s,n,o):s}var he=!1,ge=null;function _e(t,n,r){var i=!he&&t.t&&t.t[n];if(!i||!i.length)return n===`org`?t.o||[0,0]:t.b[n];var a=!e.nm&&t.m&&t.m[n];return a?me(t,n,r,i,a):ae(t,n,r)}function ve(e,t,r){var i=_e(e,t,r);if(!ge||!e.t||!e.t[t]||!e.t[t].length)return i;var a=_e(e,t,ge[0]);return a===i?i:C(n[t]||(typeof i==`string`?`c`:typeof i==`object`?`v`:`n`),a,i,ge[1])}function ye(e,t,n){var r=ve(e,`org`,t)||[0,0],i=ve(e,`pos`,t)||[0,0],a=ve(e,`rot`,t)||0,o=ve(e,`scl`,t)||[1,1],s=ve(e,`skw`,t)||[0,0],c=e.t&&e.t.pos,l=ve(e,`op`,t);if(e.type===`raw`&&e.geo&&e.geo.box){var u=ve(e,`sz`,t),d=e.geo.box;u&&d[2]>0&&d[3]>0&&(o=[o[0]*(u[0]/d[2]),o[1]*(u[1]/d[3])])}if(e.or&&c&&c.length>1&&!he){var f=c[0][0],p=c[c.length-1][0],m=Math.min(.02,(p-f)/4),h=Math.max(f,Math.min(t-m,p-2*m)),g=ve(e,`pos`,h),_=ve(e,`pos`,h+2*m);(_[0]!==g[0]||_[1]!==g[1])&&(a+=Math.atan2(_[1]-g[1],_[0]-g[0])*180/Math.PI)}return n?{x:i[0]+r[0],y:i[1]+r[1],r:a,sx:o[0],sy:o[1],ox:r[0],oy:r[1],kx:s[0],ky:s[1],ba:Te(e),cp:we(e,t)}:{x:i[0]+r[0],y:i[1]+r[1],r:a,sx:o[0],sy:o[1],ox:r[0],oy:r[1],op:l==null?1:l,fill:ve(e,`fill`,t),stk:ve(e,`stk`,t),sw:ve(e,`sw`,t),d:Oe(e,t),kx:s[0],ky:s[1],fo:ve(e,`fo`,t),so:ve(e,`so`,t),dof:ve(e,`dof`,t),rad:e.t&&e.t.rad&&e.t.rad.length?ve(e,`rad`,t):null,gb:je(e,t),da:e.t&&e.t.da&&e.t.da.length?ve(e,`da`,t):null,trim:Ee(e,t),ba:Te(e),cp:we(e,t)}}for(var be={},xe=null,Se=0;Se<e.L.length;Se++)be[e.L[Se].id]=e.L[Se];function Ce(e){return e&&(be[e]||xe&&xe(e))||null}function we(e,t){var n=e.cs||e.type===`bone`&&!e.inh?Ce(e.parent):null;if(!n||!e.cs&&n.type!==`bone`)return null;var r=ve(n,`scl`,t)||[1,1];if(r[0]===1&&r[1]===1)return null;var i=e.j||(e.geo?[e.geo.x,e.geo.y]:[0,0]);return[Te(n),r[0]||1e-6,r[1]||1e-6,i[0],i[1]]}function Te(e){return e.ba==null?e.type===`bone`&&e.geo&&e.geo.ang?e.geo.ang:0:e.ba}function Ee(e,t){var n=e.t||{};if(![`ts`,`te`,`to`].some(function(t){return n[t]&&n[t].length||e.b&&e.b[t]!=null&&e.b[t]!==(t===`te`?100:0)}))return null;var r=ve(e,`ts`,t),i=ve(e,`te`,t),a=ve(e,`to`,t);return[r==null?0:r,i==null?100:i,a==null?0:a]}function De(e){var t=Math.max(0,Math.min(100,Math.min(e[0],e[1]))),n=Math.max(0,Math.min(100,Math.max(e[0],e[1])))-t,r=t+(e[2]||0),i=(r%100+100)%100;return n<1e-6?[`0 300`,String(A(150-i))]:i+n<=100+1e-6?[A(n)+` `+A(200-n),String(A(-i))]:[A(n)+` `+A(100-n),String(A(-r))]}function Oe(e,t){var n=Ze(e,t);return n&&e.t&&e.t.sz&&e.t.sz.length&&(n=Me(e,n,t)),n&&e.pins&&e.pins.length&&!Pe?Ye(e,n,t):n}function ke(e,t,n){var r=e[2]?t[0]/e[2]:1,i=e[3]?t[1]/e[3]:1;return[n[0]-(n[0]-e[0])*r,n[1]-(n[1]-e[1])*i,Math.max(0,t[0]),Math.max(0,t[1])]}function Ae(e,t,n){return e.sa?[t[0]+e.sa[0]*t[2],t[1]+e.sa[1]*t[3]]:ve(e,`org`,n)||[0,0]}function je(e,t){var n=e.geo;if(!n||!e.t||!e.t.sz||!e.t.sz.length||e.type!==`rect`&&e.type!==`image`&&e.type!==`ellipse`)return null;var r=e.type===`ellipse`?[(n.cx||0)-(n.rx||0),(n.cy||0)-(n.ry||0),2*(n.rx||0),2*(n.ry||0)]:[n.x||0,n.y||0,n.w||0,n.h||0];return ke(r,ve(e,`sz`,t),Ae(e,r,t))}function Me(e,t,n){var r=Ne(e.b&&e.b.d||t),i=ve(e,`sz`,n),a=Ae(e,r,n),o=r[2]>1e-9?i[0]/r[2]:1,s=r[3]>1e-9?i[1]/r[3]:1;return t.map(function(e){return{c:e.c,n:e.n.map(function(e){return e.map(function(e,t){return t%2?a[1]+(e-a[1])*s:a[0]+(e-a[0])*o})})}})}function Ne(e){var t=1/0,n=1/0,r=-1/0,i=-1/0;function a(e,a){e<t&&(t=e),e>r&&(r=e),a<n&&(n=a),a>i&&(i=a)}function o(e,t,n,r){var i=-e+3*t-3*n+r,a=2*(e-2*t+n),o=t-e,s=[];if(Math.abs(i)<1e-12)Math.abs(a)>1e-12&&s.push(-o/a);else{var c=a*a-4*i*o;if(c>=0){var l=Math.sqrt(c);s.push((-a+l)/(2*i),(-a-l)/(2*i))}}return s.filter(function(e){return e>0&&e<1})}function s(e,t){var n=[e[0],e[4],t[2],t[0]],r=[e[1],e[5],t[3],t[1]];a(t[0],t[1]),o(n[0],n[1],n[2],n[3]).concat(o(r[0],r[1],r[2],r[3])).forEach(function(e){var t=1-e,i=t*t*t,o=3*t*t*e,s=3*t*e*e,c=e*e*e;a(i*n[0]+o*n[1]+s*n[2]+c*n[3],i*r[0]+o*r[1]+s*r[2]+c*r[3])})}return(e||[]).forEach(function(e){var t=e.n;if(t.length){a(t[0][0],t[0][1]);for(var n=1;n<t.length;n++)s(t[n-1],t[n]);e.c&&t.length>1&&s(t[t.length-1],t[0])}}),isFinite(t)?[t,n,r-t,i-n]:[0,0,0,0]}var Pe=!1;function Fe(e,t){return[e[0]*t[0]+e[2]*t[1],e[1]*t[0]+e[3]*t[1],e[0]*t[2]+e[2]*t[3],e[1]*t[2]+e[3]*t[3],e[0]*t[4]+e[2]*t[5]+e[4],e[1]*t[4]+e[3]*t[5]+e[5]]}function Ie(e){var t=e[0]*e[3]-e[1]*e[2]||1e-12;return[e[3]/t,-e[1]/t,-e[2]/t,e[0]/t,(e[2]*e[5]-e[3]*e[4])/t,(e[1]*e[4]-e[0]*e[5])/t]}function Le(e,t){return[1,0,0,1,e,t]}function Re(e){var t=e*Math.PI/180;return[Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),0,0]}function ze(e,t){return[e,0,0,t,0,0]}function Be(e){var t=[1,0,0,1,0,0],n=e.cp;n&&(t=Fe(t,Le(n[3],n[4])),t=Fe(t,Re(n[0])),t=Fe(t,ze(1/n[1],1/n[2])),t=Fe(t,Re(-n[0])),t=Fe(t,Le(-n[3],-n[4]))),t=Fe(t,Le(e.x,e.y)),t=Fe(t,Re(e.r)),e.kx&&(t=Fe(t,[1,0,Math.tan(e.kx*Math.PI/180),1,0,0])),e.ky&&(t=Fe(t,[1,Math.tan(e.ky*Math.PI/180),0,1,0,0]));var r=e.ba&&e.sx!==e.sy;return r&&(t=Fe(t,Re(e.ba))),t=Fe(t,ze(e.sx,e.sy)),r&&(t=Fe(t,Re(-e.ba))),Fe(t,Le(-e.ox,-e.oy))}var Ve={};function He(e){if(Ve[e])return Ve[e];for(var t=[1,0,0,1,0,0],n=/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g,r;r=n.exec(e);){var i=r[2].split(/[\s,]+/).filter(Boolean).map(Number),a=r[1];a===`matrix`&&i.length===6?t=Fe(t,i):a===`translate`?t=Fe(t,Le(i[0]||0,i[1]||0)):a===`scale`?t=Fe(t,ze(i[0],i.length>1?i[1]:i[0])):a===`rotate`?t=i.length>2?Fe(Fe(Fe(t,Le(i[1],i[2])),Re(i[0])),Le(-i[1],-i[2])):Fe(t,Re(i[0]||0)):a===`skewX`?t=Fe(t,[1,0,Math.tan((i[0]||0)*Math.PI/180),1,0,0]):a===`skewY`&&(t=Fe(t,[1,Math.tan((i[0]||0)*Math.PI/180),0,1,0,0]))}return Ve[e]=t}function Ue(e,t,n){for(var r=Be(ye(e,t,!0)),i=Ce(e.parent),a=0;i&&i!==n&&a++<100;)i.xf&&(r=Fe(He(i.xf),r)),r=Fe(Be(ye(i,t,!0)),r),i=Ce(i.parent);return r}function We(e,t,n){var r=Ue(e,t,n);return(e.type?e.type===`path`:!e.mesh)&&e.xf?Fe(r,He(e.xf)):r}function Ge(e,t,n,r,i){for(var a=[],o=Ce(t.parent),s=null,c=0;o&&c++<100;)a.push(o),o=Ce(o.parent);for(o=Ce(e.parent),c=0;o&&c++<100;o=Ce(o.parent))if(a.indexOf(o)>=0){s=o;break}var l=he;he=r;var u=We(e,n,s),d=Math.abs(u[0]*u[3]-u[1]*u[2])<1e-12?[1,0,0,1,0,0]:Fe(Ie(u),Ue(t,n,s));he=l;var f=t.geo||{},p=(f.ang||0)*Math.PI/180,m=(f.x||0)+(i&&i[0]||0),h=(f.y||0)+(i&&i[1]||0),g=d[0]*Math.cos(p)+d[2]*Math.sin(p),_=d[1]*Math.cos(p)+d[3]*Math.sin(p);return[d[0]*m+d[2]*h+d[4],d[1]*m+d[3]*h+d[5],Math.atan2(_,g)*180/Math.PI]}function Ke(e,t,n){var r=t.bone?Ce(t.bone):null;if(r){var i=Ge(e,r,n,!0,t.bo),a=Ge(e,r,n,!1,t.bo);return[i[0],i[1],a[0],a[1],a[2]-i[2]]}var o=ve(e,`pin`+t.n,n)||[t.x,t.y];return[t.x,t.y,o[0],o[1],ve(e,`pinr`+t.n,n)||0]}function qe(e,t){var n=e.pins||[],r=Math.max(10,Math.min(1e3,e.reach||100)),i=Math.max(.5,Math.min(8,200/r));return[n.map(function(n){var r=Ke(e,n,t),i=r[4]*Math.PI/180;return[r[0],r[1],r[2],r[3],Math.cos(i),Math.sin(i)]}),i]}function Je(e,t,n,r,i,a,o,s){for(var c=0,l=0,u=0,d=0;d<e.length;d++){var f=e[d],p=n-f[0],m=r-f[1],h=1/((p*p+m*m)**(t/2)+1e-6),g=i-f[0],_=a-f[1];c+=h,l+=h*(f[2]+g*f[4]-_*f[5]),u+=h*(f[3]+g*f[5]+_*f[4])}o[s]=c?l/c:i,o[s+1]=c?u/c:a}function Ye(e,t,n){var r=qe(e,n),i=r[0],a=r[1];return t.map(function(e){return{c:e.c,n:e.n.map(function(e){for(var t=[0,0,0,0,0,0],n=0;n<6;n+=2)Je(i,a,e[0],e[1],e[n],e[n+1],t,n);return t})}})}function Xe(e,t){var n=e.mesh,r=[];if(!n)return r;for(var i=!Pe&&e.pins&&e.pins.length?qe(e,t):null,a=[],o=0;o<n.v.length;o++)i?Je(i[0],i[1],n.v[o][0],n.v[o][1],n.v[o][0],n.v[o][1],a,o*2):(a[o*2]=n.v[o][0],a[o*2+1]=n.v[o][1]);for(o=0;o<n.t.length;o++){var s=n.t[o],c=n.v[s[0]],l=n.v[s[1]],u=n.v[s[2]],d=l[0]-c[0],f=l[1]-c[1],p=u[0]-c[0],m=u[1]-c[1],h=d*m-f*p;if(!i||!h)r.push([1,0,0,1,0,0]);else{var g=a[s[0]*2],_=a[s[0]*2+1],v=a[s[1]*2]-g,y=a[s[1]*2+1]-_,b=a[s[2]*2]-g,x=a[s[2]*2+1]-_,S=m/h,C=-p/h,ee=-f/h,te=d/h,ne=v*S+b*ee,re=v*C+b*te,ie=y*S+x*ee,ae=y*C+x*te;r.push([ne,ie,re,ae,g-ne*c[0]-re*c[1],_-ie*c[0]-ae*c[1]])}}return r}function Ze(e,t){var n=ve(e,`d`,t),r=e.t||{};if(e.shape&&r.rad&&r.rad.length)return D(e.shape,ve(e,`rad`,t),!0);if(n&&n[0]&&n[0].n.length===2&&(r.p0&&r.p0.length||r.p1&&r.p1.length)){var i=n[0].n.map(function(n,i){var a=r[`p`+i]&&r[`p`+i].length?ve(e,`p`+i,t):null;if(!a)return n;var o=a[0]-n[0],s=a[1]-n[1];return[n[0]+o,n[1]+s,n[2]+o,n[3]+s,n[4]+o,n[5]+s]});return[{c:n[0].c,n:i}]}return n}function w(e){for(var t=[],n=e.kind===`star`,r=n?e.n*2:e.n,i=0;i<r;i++){var a=(-90+e.rot+i*360/r)*Math.PI/180,o=n&&i%2?e.r*(e.ratio==null?.45:e.ratio):e.r;t.push([e.cx+o*Math.cos(a),e.cy+o*Math.sin(a)])}return t}function T(e,t){return Math.hypot(e[0]-t[0],e[1]-t[1])}function Qe(e){for(var t=e.length,n=1/0,r=0;r<t;r++){var i=e[(r+t-1)%t],a=e[r],o=e[(r+1)%t],s=Math.atan2(i[1]-a[1],i[0]-a[0]),c=Math.atan2(o[1]-a[1],o[0]-a[0]),l=Math.abs(s-c);l>Math.PI&&(l=2*Math.PI-l),n=Math.min(n,Math.min(T(i,a),T(o,a))/2*Math.tan(l/2))}return isFinite(n)?Math.max(0,n):0}function E(e){return Math.round(e*100)/100}function D(e,t,n){for(var r=w(e),i=r.length,a=Math.max(0,Math.min(t||0,Qe(r))),o=[],s=0;s<i;s++){var c=r[s];if(a<=0&&!n)o.push([E(c[0]),E(c[1]),E(c[0]),E(c[1]),E(c[0]),E(c[1])]);else{var l=r[(s+i-1)%i],u=r[(s+1)%i],d=[(l[0]-c[0])/T(l,c),(l[1]-c[1])/T(l,c)],f=[(u[0]-c[0])/T(u,c),(u[1]-c[1])/T(u,c)],p=Math.acos(Math.max(-1,Math.min(1,d[0]*f[0]+d[1]*f[1]))),m=a/Math.tan(p/2),h=4/3*Math.tan((Math.PI-p)/4)*a,g=[c[0]+d[0]*m,c[1]+d[1]*m],_=[c[0]+f[0]*m,c[1]+f[1]*m];o.push([E(g[0]),E(g[1]),E(g[0]),E(g[1]),E(g[0]-d[0]*h),E(g[1]-d[1]*h)]),o.push([E(_[0]),E(_[1]),E(_[0]-f[0]*h),E(_[1]-f[1]*h),E(_[0]),E(_[1])])}}return[{c:!0,n:o}]}function O(e){if(e.g===`rad`){var t=e.cx==null?.5:e.cx,n=e.cy==null?.5:e.cy,r=e.r==null?.5:e.r,i=e.ra||0,a=e.rr==null?1:e.rr,o={cx:String(A(t)),cy:String(A(n)),r:String(A(r)),fx:String(A(t)),fy:String(A(n))};return(A(i)||A(a)!==1)&&(o.gradientTransform=`translate(`+A(t)+`,`+A(n)+`) rotate(`+A(i)+`) scale(1,`+A(a)+`) translate(`+A(-t)+`,`+A(-n)+`)`),o}var s=k(e);return{x1:String(A(s[0])),y1:String(A(s[1])),x2:String(A(s[2])),y2:String(A(s[3]))}}function k(e){if(e.p&&e.p.length===4)return e.p.slice();var t=((e.a==null?90:e.a)-90)*Math.PI/180,n=Math.cos(t)/2,r=Math.sin(t)/2;return[.5-n,.5-r,.5+n,.5+r]}function A(e){return Math.round(e*1e3)/1e3}var j=[.2126,.7152,.0722,.2126,.7152,.0722,.2126,.7152,.0722],M=[.393,.769,.189,.349,.686,.168,.272,.534,.131];function N(e,t,n){if(!e)return String(typeof t==`number`?A(t):t);var r=Math.max(0,+t||0),i;if(e===`add`)return String(A(r+Math.max(0,+n||0)));if(e===`half`)return String(A(r/2));if(e===`bri`)i=[r,0,0,0,0,0,r,0,0,0,0,0,r,0,0];else if(e===`con`){var a=.5-.5*r;i=[r,0,0,0,a,0,r,0,0,a,0,0,r,0,a]}else if(e===`inv`){r=Math.min(1,r);var o=1-2*r;i=[o,0,0,0,r,0,o,0,0,r,0,0,o,0,r]}else{r=Math.min(1,r);var s=e===`sep`?M:j;i=[];for(var c=0;c<3;c++){for(var l=0;l<3;l++)i.push(s[c*3+l]*r+(c===l?1-r:0));i.push(0,0)}}return i.concat([0,0,0,1,0]).map(A).join(` `)}function $e(e){return Math.round(e*1e6)/1e6}function et(e){var t=e.cp;return(t?`translate(`+A(t[3])+`,`+A(t[4])+`) rotate(`+A(t[0])+`) scale(`+A(1/t[1])+`,`+A(1/t[2])+`) rotate(`+A(-t[0])+`) translate(`+A(-t[3])+`,`+A(-t[4])+`) `:``)+`translate(`+A(e.x)+`,`+A(e.y)+`) rotate(`+A(e.r)+(e.kx?`) skewX(`+A(e.kx):``)+(e.ky?`) skewY(`+A(e.ky):``)+(e.ba&&e.sx!==e.sy?`) rotate(`+A(e.ba):``)+`) scale(`+A(e.sx)+`,`+A(e.sy)+(e.ba&&e.sx!==e.sy?`) rotate(`+A(-e.ba):``)+`) translate(`+A(-e.ox)+`,`+A(-e.oy)+`)`}function tt(e){return e&&e.length?e.map(function(e){return String(A(Math.max(0,e)))}).join(` `):`none`}function nt(e){var t=``;function n(e,n){e[4]===e[0]&&e[5]===e[1]&&n[2]===n[0]&&n[3]===n[1]?t+=`L`+A(n[0])+` `+A(n[1]):t+=`C`+A(e[4])+` `+A(e[5])+` `+A(n[2])+` `+A(n[3])+` `+A(n[0])+` `+A(n[1])}return(e||[]).forEach(function(e){var r=e.n,i;if(r.length){for(t+=`M`+A(r[0][0])+` `+A(r[0][1]),i=1;i<r.length;i++)n(r[i-1],r[i]);e.c&&(n(r[r.length-1],r[0]),t+=`Z`)}}),t||`M0 0`}function rt(e){return e in a||(a[e]=t?t.querySelector(`#`+e):null),a[e]}function it(e,t,n){if(!p(n))return n;var r=n.g===`rad`?`radialGradient`:`linearGradient`,i=rt(t);if(!i||i.tagName!==r){var o=(e.ownerDocument||document).createElementNS(`http://www.w3.org/2000/svg`,r);o.setAttribute(`id`,t),i&&i.parentNode?i.parentNode.replaceChild(o,i):e.parentNode.insertBefore(o,e),i=o,a[t]=o}var s=O(n);for(var c in s)i.setAttribute(c,s[c]);for(var l=i.getElementsByTagName(`stop`);l.length>n.s.length;)i.removeChild(l[l.length-1]);for(;l.length<n.s.length;)i.appendChild((e.ownerDocument||document).createElementNS(`http://www.w3.org/2000/svg`,`stop`));for(var u=0;u<n.s.length;u++){var d=f(n.s[u][1])||[0,0,0,1];l[u].setAttribute(`offset`,String(A(n.s[u][0]))),l[u].setAttribute(`stop-color`,`rgb(`+Math.round(d[0])+`,`+Math.round(d[1])+`,`+Math.round(d[2])+`)`),l[u].setAttribute(`stop-opacity`,String(A(d[3])))}return`url(#`+t+`)`}function at(t){for(var n=0;n<e.L.length;n++){var r=e.L[n],i=rt(e.p+r.id),a=rt(e.p+r.id+`-s`),o=rt(e.p+r.id+`-sf`);if(i&&r.io&&(t>=r.io[0]-1e-9&&(r.io[1]==null||r.io[1]>=e.dur||t<r.io[1])?i.removeAttribute(`display`):i.setAttribute(`display`,`none`)),i&&a){var s=ye(r,t),c=function(e,t){a.setAttribute(e,t),o&&o.setAttribute(e,t)};if(i.setAttribute(`transform`,et(s)),i.setAttribute(`opacity`,String(A(s.op))),s.fill!=null&&c(`fill`,it(a,e.p+r.id+`-gf`,s.fill)),s.stk!=null&&a.setAttribute(`stroke`,it(a,e.p+r.id+`-gs`,s.stk)),s.sw!=null&&a.setAttribute(`stroke-width`,String(A(o?s.sw*2:s.sw))),s.trim){var l=De(s.trim);a.setAttribute(`pathLength`,`100`),a.setAttribute(`stroke-dasharray`,l[0]),a.setAttribute(`stroke-dashoffset`,l[1])}else s.dof!=null&&a.setAttribute(`stroke-dashoffset`,String(A(s.dof))),s.da&&a.setAttribute(`stroke-dasharray`,tt(s.da));if(s.fo!=null&&c(`fill-opacity`,String(A(s.fo))),s.so!=null&&a.setAttribute(`stroke-opacity`,String(A(s.so))),s.d&&c(`d`,nt(s.d)),s.gb){var u=s.gb,d=r.type===`ellipse`?{cx:u[0]+u[2]/2,cy:u[1]+u[3]/2,rx:u[2]/2,ry:u[3]/2}:{x:u[0],y:u[1],width:u[2],height:u[3]};for(var f in d)c(f,String(A(d[f])))}if(s.rad!=null&&!r.shape&&(c(`rx`,String(A(s.rad))),c(`ry`,String(A(s.rad)))),r.dw){var p=Ce(r.dw),m=rt(e.p+r.id+`-w`);p&&m&&m.setAttribute(`transform`,`matrix(`+Ue(p,t,Ce(r.du)).map($e).join(`,`)+`)`)}if(r.mesh)for(var h=Xe(r,t),g=0;g<h.length;g++){var _=rt(e.p+r.id+`-m`+g);_&&_.setAttribute(`transform`,`matrix(`+h[g].map($e).join(`,`)+`)`)}if(r.fa)for(var v in r.fa){var y=ve(r,v,t),b=r.fa[v];if(y!=null){typeof b[0]==`string`&&(b=[b]);for(var x=0;x<b.length;x++){var S=b[x],C=rt(e.p+r.id+S[0]);C&&C.setAttribute(S[1],N(S[2],y,S[3]?ve(r,S[3],t):0))}}}}}}var ot=e.dur||1,st=e.it>0?Math.floor(e.it):0,ct=/alternate/.test(e.dir||``),lt=/reverse/.test(e.dir||``)?-1:1,ut=lt,dt=e.speed>0?e.speed:1,ft=e.fps>0?Math.min(100,e.fps):100,pt=e.fill===-1||e.fill===`backwards`?-1:1,mt=!1,ht=0,gt=-1e9,_t=!1,vt=!1,yt=!1,bt={},xt=0;function St(){return st?st*ot:ot}function P(){return lt>0?0:St()}var Ct=P();function wt(e){var t=Math.floor(e/ot),n=e-t*ot;return st&&(e<=0?(t=0,n=0):t>=st&&(t=st-1,n=ot)),ct&&(t%2+2)%2==1?ot-n:n}function Tt(e){var t=bt[e];t&&t.slice().forEach(function(e){try{e.call(jt,Math.round(Ct*1e3))}catch{}})}function Et(){at(wt(Ct)),Tt(`keyframe`)}function Dt(){mt=!1,xt&&cancelAnimationFrame(xt),xt=0}function Ot(){Dt(),vt&&(vt=!1,ut=lt),_t=!0,pt<0&&(Ct=P()),Et(),Tt(`end`)}function kt(e){if(mt&&!yt){if(Ct+=(e-ht)/1e3*dt*ut,ht=e,ut>0&&(st||vt&&lt<0)&&Ct>=St())return Ct=St(),Ot();if(ut<0&&(st||vt&&lt>0)&&Ct<=0)return Ct=0,Ot();e-gt>=1e3/ft-1&&(gt=e,Et()),xt=requestAnimationFrame(kt)}}function At(){mt||yt||(mt=!0,_t=!1,ht=performance.now(),gt=-1e9,xt=requestAnimationFrame(kt))}var jt={play:function(){return yt||mt||(_t&&(ut=lt,vt=!1,Ct=P()),At(),Tt(`play`)),jt},pause:function(){return yt||!mt||(Dt(),Tt(`pause`)),jt},toggle:function(){return mt?jt.pause():jt.play()},togglePlay:function(){return jt.toggle()},restart:function(){return yt||(Dt(),vt=!1,ut=lt,Ct=P(),_t=!1,Et(),At(),Tt(`restart`)),jt},reverse:function(){return yt||(ut=-ut,vt=!1,_t=!1,At(),Tt(`reverse`)),jt},rollback:function(){if(yt)return jt;if(!st){var e=ct?2*ot:ot;Ct=(Ct%e+e)%e}return Math.abs(Ct-P())<1e-6&&!mt||(ut=-lt,vt=!0,_t=!1,At(),Tt(`reverse`)),jt},stop:function(){return yt||(Dt(),vt=!1,ut=lt,Ct=P(),_t=!1,Et(),Tt(`stop`)),jt},seek:function(e){return yt||(Ct=Math.max(0,Math.min(100,+e||0))/100*St(),_t=!1,Et()),jt},seekTo:function(e){return yt||(Ct=(+e||0)/1e3,st&&(Ct=Math.max(0,Math.min(St(),Ct))),_t=!1,Et()),jt},seekBy:function(e){return jt.seekTo(Ct*1e3+(+e||0))},set:function(e,t){return yt||(e===`speed`?dt=Math.max(.01,Math.min(100,+t||1)):e===`fps`?ft=Math.max(1,Math.min(100,+t||100)):e===`iterations`?st=t===1/0||!(+t>0)?0:Math.floor(+t):e===`direction`?(ut=+t<0?-1:1,vt=!1):e===`alternate`?ct=!!t:e===`fill`&&(pt=+t<0?-1:1)),jt},ready:function(e){return typeof e==`function`&&setTimeout(function(){e.call(jt,jt)},0),jt},on:function(e,t,n){return typeof t==`function`&&String(e).split(/[\s,]+/).forEach(function(e){e&&(bt[e]=bt[e]||[],n?bt[e].unshift(t):bt[e].push(t))}),jt},off:function(e,t){return bt[e]&&(bt[e]=t?bt[e].filter(function(e){return e!==t}):[]),jt},destruct:function(){yt||(Dt(),bt={},(jt._cleanup||[]).forEach(function(e){try{e()}catch{}}),jt._cleanup=[],at(wt(P())),yt=!0)},onEnd:function(e){return jt.on(`end`,e)},setRate:function(e){return jt.set(`speed`,e)},apply:at,blend:function(e,t){ge=t==null||!(t<1)?null:[e||0,Math.max(0,t)]},comp:ye,lookup:function(e){xe=e},meshMats:Xe,pinAt:Ke,worldOf:Ue,restPins:function(e){var t=Pe;return Pe=!!e,t},get:ve,fxv:N,gAttrs:O,linP:k,trimDash:De,isG:p,pc:f,dstr:nt,dashStr:tt,pathBox:Ne,xfM:He,poly:D,corners:w,maxRad:Qe,ease:d,loc:wt,EZ:r,_cleanup:[]},Mt=function(e){return{get:e,enumerable:!0}};return Object.defineProperties(jt,{currentTime:Mt(function(){return Math.round(Ct*1e3)}),duration:Mt(function(){return Math.round(ot*1e3)}),totalTime:Mt(function(){return Math.round(St()*1e3)}),fps:Mt(function(){return ft}),speed:Mt(function(){return dt}),direction:Mt(function(){return ut}),fill:Mt(function(){return pt}),iterations:Mt(function(){return st}),hasEnded:Mt(function(){return _t}),isAlternate:Mt(function(){return ct}),isBackwards:Mt(function(){return pt<0}),isInfinite:Mt(function(){return!st}),isPlaying:Mt(function(){return mt}),isReversed:Mt(function(){return ut<0}),isRollingBack:Mt(function(){return mt&&vt}),state:Mt(function(){return yt?`destroyed`:mt?vt?`rollback`:`playing`:_t?`ended`:`paused`})}),jt};
var P=CinEngine({"p":"cinkcam-","dur":0.5,"it":1,"dir":"normal","speed":1,"fps":0,"fill":1,"L":[{"id":"l14","o":[118.960449,102.737],"b":{"pos":[1.138576,0],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"d":[[0,[{"c":true,"n":[[46.743,5.987,109.213,21.824,21.584,81.216],[70.743,199.487,28.665,123.601,70.743,199.487],[205.743,123.987,205.743,123.987,143.965,52.594]]}],"linear"],[0.158,[{"c":true,"n":[[33.71,-7.05,96.18,8.79,8.55,68.18],[70.743,199.487,28.665,123.601,70.743,199.487],[205.743,123.987,205.743,123.987,143.965,52.594]]}],"linear"]]}},{"id":"l15","o":[130.80542,123.487],"b":{"pos":[1.138576,0],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"d":[[0,[{"c":true,"n":[[61.743,38.987,107.453,51.182,43.333,96.916],[106.461,207.987,75.673,149.553,106.461,207.987],[205.243,149.85,205.243,149.85,160.039,94.875]]}],"linear"],[0.158,[{"c":true,"n":[[43.82,20.25,89.53,32.44,25.41,78.18],[106.461,207.987,75.673,149.553,106.461,207.987],[205.243,149.85,205.243,149.85,160.039,94.875]]}],"linear"]]}},{"id":"l16","o":[298.025429,102.737],"b":{"pos":[0,0],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"d":[[0,[{"c":true,"n":[[370.243,5.987,307.772,21.824,395.402,81.216],[346.243,199.487,388.32,123.601,346.243,199.487],[211.243,123.987,211.243,123.987,273.02,52.594]]}],"linear"],[0.158,[{"c":true,"n":[[394.69,-6.15,332.21,9.68,419.84,69.08],[346.243,199.487,388.32,123.601,346.243,199.487],[211.243,123.987,211.243,123.987,273.02,52.594]]}],"linear"]]}},{"id":"l17","o":[292.751625,124.987],"b":{"pos":[0,0],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"d":[[0,[{"c":true,"n":[[356.743,41.987,311.032,54.182,375.152,99.916],[321.024,207.987,351.813,149.553,321.024,207.987],[222.243,149.85,222.243,149.85,267.446,94.875]]}],"linear"],[0.158,[{"c":true,"n":[[383.63,22.11,337.92,34.31,402.04,80.04],[321.024,207.987,351.813,149.553,321.024,207.987],[222.243,149.85,222.243,149.85,267.446,94.875]]}],"linear"]]}},{"id":"l19","o":[210.993,271.262932],"b":{"pos":[0.188092,0],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"d":[[0,[{"c":true,"n":[[407.243,264.987,407.243,264.987,311.243,394.987],[15.243,264.987,111.243,394.987,15.243,264.987],[31.743,259.487,31.743,259.487,17.156,251.334],[6.743,225.987,12.084,243.588,6.743,225.987],[71.743,199.487,42.108,223.349,110.243,168.487],[193.243,237.987,167.941,169.913,208.918,264.296],[230.743,237.987,217.146,264.745,250.675,182.374],[336.243,188.855,303.743,169.487,383.243,222.987],[415.243,225.487,415.243,225.487,409.607,243.277],[388.743,256.987,403.723,250.08,388.743,256.987]]}],"linear"],[0.1,[{"c":true,"n":[[407.243,264.987,407.243,264.987,341.1,414.51],[15.243,264.987,102.63,420.25,15.243,264.987],[31.743,259.487,31.743,259.487,17.156,251.334],[6.743,225.987,12.084,243.588,6.743,225.987],[71.743,199.487,42.108,223.349,110.243,168.487],[193.243,237.987,167.941,169.913,208.918,264.296],[230.743,237.987,217.146,264.745,250.675,182.374],[336.243,188.855,303.743,169.487,383.243,222.987],[415.243,225.487,415.243,225.487,409.607,243.277],[388.743,256.987,403.723,250.08,388.743,256.987]]}],"linear"],[0.16,[{"c":true,"n":[[407.243,264.987,407.243,264.987,341.1,414.51],[15.243,264.987,98.381,424.499,15.243,264.987],[31.743,259.487,31.743,259.487,17.156,251.334],[6.743,225.987,12.084,243.588,6.743,225.987],[71.743,199.487,42.108,223.349,110.243,168.487],[193.243,237.987,176.08,157.68,208.918,264.296],[230.743,237.987,217.146,264.745,244.85,157.1],[336.243,188.855,303.743,169.487,383.243,222.987],[415.243,225.487,415.243,225.487,409.607,243.277],[388.743,256.987,403.723,250.08,388.743,256.987]]}],"linear"],[0.2,[{"c":true,"n":[[407.243,264.987,407.243,264.987,330.6,423.13],[15.243,264.987,102.09,423.12,15.243,264.987],[31.743,259.487,31.743,259.487,17.156,251.334],[6.743,225.987,12.084,243.588,6.743,225.987],[71.743,199.487,42.108,223.349,110.243,168.487],[193.243,237.987,176.9,148.6,208.918,264.296],[230.743,237.987,217.146,264.745,242.75,147.82],[336.243,188.855,303.743,169.487,383.243,222.987],[415.243,225.487,415.243,225.487,409.607,243.277],[388.743,256.987,403.723,250.08,388.743,256.987]]}],"linear"]]}},{"id":"l22","o":[0,0],"b":{"pos":[137.243,227.987],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"d":[[0,[{"c":true,"n":[[21,0,21,-11.598,21,11.598],[0,21,11.598,21,-11.598,21],[-21,0,-21,11.598,-21,-11.598],[0,-21,-11.598,-21,11.598,-21]]}],"linear"],[0.206,[{"c":true,"n":[[21,0,24.236,-11.129,17.95,10.512],[-0.726,-7.956,10.874,-7.956,-12.326,-7.956],[-21,0,-16.87,6.06,-27.53,-9.57],[0,-21,-11.598,-21,11.598,-21]]}],"linear"]]}},{"id":"l23","o":[0,0],"b":{"pos":[141.743,222.487],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"op":[[0,1,"linear"],[0.204,0,"linear"]]}},{"id":"l24","o":[0,0],"b":{"pos":[286.243,227.987],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"d":[[0,[{"c":true,"n":[[21,0,21,-11.598,21,11.598],[0,21,11.598,21,-11.598,21],[-21,0,-21,11.598,-21,-11.598],[0,-21,-11.598,-21,11.598,-21]]}],"linear"],[0.206,[{"c":true,"n":[[21,0,24.922,-10.894,16.96,11.208],[0.74,-7.49,12.34,-7.49,-10.86,-7.49],[-21,0,-16.18,10.79,-25.73,-10.59],[0,-21,-11.598,-21,11.598,-21]]}],"linear"]]}},{"id":"l25","o":[0,0],"b":{"pos":[281.743,222.487],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"op":[[0,1,"linear"],[0.204,0,"linear"]]}},{"id":"l27","o":[36.219,8.8255],"b":{"pos":[295.991926,101.599773],"rot":0,"scl":[1,1],"op":1,"fill":null,"stk":null,"sw":null},"t":{"op":[[0,1,"linear"],[0.15,1,"linear"]],"d":[[0,[{"c":true,"n":[[69.719,6.018,62.55,19.77,61.97,21.39],[36.91,4.12,40.29,15.8,26.87,10.5],[18.97,16.05,31.79,17.4,10.59,15.17],[2.719,6.018,5.69,7.45,7.07,10.22],[36.94,6.91,22.61,22.06,49.02,16.28]]}],"linear"],[0.152,[{"c":true,"n":[[69.719,6.018,69.61,36.5,61.97,21.39],[36.91,4.12,40.29,15.8,37.05,9.09],[18.97,16.05,31.79,17.4,10.59,15.17],[2.719,6.018,5.69,7.45,0.92,30.68],[37.51,70.85,11.19,71.89,62.72,71.69]]}],"linear"]]}},{"id":"l28","o":[-0.879492,-7.460396],"b":{"pos":[333.590552,121.441693],"rot":0,"scl":[1,1],"op":0,"fill":null,"stk":null,"sw":null},"t":{"op":[[0,0,"linear"],[0.15,1,"linear"]],"pos":[[0,[333.591,121.442],"linear"],[0.148,[334.37,165.33],"linear"]]}}]},svg);svg.player=svg.cinPlayer=P; P.stop(); return P; }

type Point = { x: number; y: number };
type Quad = [Point, Point, Point, Point];

function solveHomography(quad: Quad) {
  const source = [[0, 0], [512, 0], [512, 512], [0, 512]];
  const matrix: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = source[i];
    const { x: u, y: v } = quad[i];
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let column = 0; column < 8; column++) {
    let pivot = column;
    for (let row = column + 1; row < 8; row++) {
      if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) pivot = row;
    }
    [matrix[column], matrix[pivot]] = [matrix[pivot], matrix[column]];
    const divisor = matrix[column][column];
    if (Math.abs(divisor) < 1e-10) return 'matrix(1, 0, 0, 1, 0, 0)';
    for (let j = column; j < 9; j++) matrix[column][j] /= divisor;
    for (let row = 0; row < 8; row++) {
      if (row === column) continue;
      const factor = matrix[row][column];
      for (let j = column; j < 9; j++) matrix[row][j] -= factor * matrix[column][j];
    }
  }
  const [a, b, c, d, e, f, g, h] = matrix.map(row => row[8]);
  return `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`;
}

function landingTransform(host: HTMLElement) {
  const hero = host.parentElement;
  const heading = hero?.querySelector('h1');
  if (!hero || !heading) return 'matrix(1, 0, 0, 1, 0, 0)';
  const heroBounds = hero.getBoundingClientRect();
  const textRange = document.createRange();
  textRange.selectNodeContents(heading);
  const headingBounds = textRange.getBoundingClientRect();
  const visibleSize = Math.min(340, Math.max(240, heroBounds.width * 0.3));
  const scale = visibleSize / (512 * 0.67);
  const x = headingBounds.left - heroBounds.left + headingBounds.width / 2 - 256 * scale;
  const y = headingBounds.top - heroBounds.top - visibleSize - 16 - 256 * scale + visibleSize * 0.69;
  return { x, y, scale };
}

function landingMatrix(host: HTMLElement) {
  const { x, y, scale } = landingTransform(host);
  return `matrix3d(${scale},0,0,0,0,${scale},0,0,0,0,1,0,${x},${y},0,1)`;
}

function poseMatrix(host: HTMLElement, lift = 0, rotationDegrees = 0) {
  const { x, y, scale } = landingTransform(host);
  const angle = rotationDegrees * Math.PI / 180;
  const cosine = Math.cos(angle) * scale;
  const sine = Math.sin(angle) * scale;
  const left = x;
  const top = y - lift;
  const tx = left + 256 * scale - cosine * 256 + sine * 256;
  const ty = top + 256 * scale - sine * 256 - cosine * 256;
  return `matrix3d(${cosine},${sine},0,0,${-sine},${cosine},0,0,0,0,1,0,${tx},${ty},0,1)`;
}

export function mountFoxAnimation(host: HTMLElement, onStage: (stage: 'screen' | 'jump' | 'landed') => void = () => {}) {
  host.innerHTML = foxMarkup;
  const svg = host.querySelector('svg');
  if (!svg) throw new Error('The fox animation SVG is invalid.');
  const { jump: jumpDuration, apexHold, settle: reverseDuration } = HERO_INTRO_TIMING;
  const player = createEngine(svg);
  const totalDuration = jumpDuration + apexHold + reverseDuration;
  let stage: 'idle' | 'delay' | 'jump' | 'hold' | 'reverse' | 'done' = 'idle';
  let timer: ReturnType<typeof setTimeout> | undefined;
  let paused = false;
  let remaining = 0;
  let deadline = 0;
  let startTransform = 'matrix(1, 0, 0, 1, 0, 0)';
  let jump: Animation | undefined;
  let shadow: Animation | undefined;

  function schedule(delay: number, callback: () => void) {
    remaining = delay;
    deadline = performance.now() + delay;
    timer = setTimeout(() => {
      timer = undefined;
      remaining = 0;
      callback();
    }, delay);
  }

  function reverseFace() {
    stage = 'reverse';
    const target = landingMatrix(host);
    const apex = poseMatrix(host, 110, 7);
    host.style.transform = apex;
    jump?.cancel();
    jump = host.animate([
      { transform: apex, easing: 'cubic-bezier(.18,.65,.2,1)' },
      { transform: target },
    ], { duration: reverseDuration, fill: 'forwards' });
    player.set('speed', 0.5 / (reverseDuration / 1000));
    player.rollback();
    schedule(reverseDuration, () => {
      player.pause();
      stage = 'done';
      onStage('landed');
    });
  }

  function reachApex() {
    stage = 'hold';
    schedule(apexHold, reverseFace);
  }

  function jumpUp() {
    stage = 'jump';
    onStage('jump');
    const leaningApex = poseMatrix(host, 110, 7);
    jump = host.animate([
      { transform: startTransform, offset: 0, easing: 'cubic-bezier(.22,.75,.35,1)' },
      { transform: leaningApex, offset: 0.75, easing: 'cubic-bezier(.2,.65,.3,1)' },
      { transform: leaningApex, offset: 1 },
    ], { duration: jumpDuration, fill: 'forwards' });
    player.set('speed', 0.5 / (jumpDuration / 1000));
    player.play();
    const hero = host.parentElement;
    if (hero) {
      shadow = hero.animate([
        { '--watch-shadow-x': '0px', '--watch-shadow-y': '0px', '--watch-shadow-opacity': '0', offset: 0, easing: 'cubic-bezier(.22,.75,.35,1)' } as Keyframe,
        { '--watch-shadow-x': '-30px', '--watch-shadow-y': '30px', '--watch-shadow-opacity': '0.8', offset: jumpDuration / totalDuration } as Keyframe,
        { '--watch-shadow-x': '-30px', '--watch-shadow-y': '30px', '--watch-shadow-opacity': '0.8', offset: (jumpDuration + apexHold) / totalDuration } as Keyframe,
        { '--watch-shadow-x': '0px', '--watch-shadow-y': '0px', '--watch-shadow-opacity': '0', offset: 1 } as Keyframe,
      ], { duration: totalDuration, fill: 'forwards' });
    }
    schedule(jumpDuration, reachApex);
  }

  function start() {
    if (stage === 'idle' || stage === 'done') {
      replay();
      return;
    }
    if (!paused) return;
    paused = false;
    if (stage === 'jump') { jump?.play(); shadow?.play(); player.play(); }
    else if (stage === 'hold') shadow?.play();
    else if (stage === 'reverse') { jump?.play(); shadow?.play(); player.play(); }
    const callback = stage === 'delay' ? jumpUp
      : stage === 'jump' ? reachApex
        : stage === 'hold' ? reverseFace
          : () => { player.pause(); stage = 'done'; onStage('landed'); };
    schedule(remaining, callback);
  }

  function replay() {
    if (timer !== undefined) clearTimeout(timer);
    jump?.cancel();
    shadow?.cancel();
    player.stop();
    paused = false;
    stage = 'delay';
    host.style.visibility = 'visible';
    startTransform = host.style.transform || startTransform;
    onStage('screen');
    schedule(HERO_INTRO_TIMING.foxDelay, jumpUp);
  }

  function settle() {
    if (timer !== undefined) clearTimeout(timer);
    jump?.cancel();
    shadow?.cancel();
    player.stop();
    host.style.transform = landingMatrix(host);
    host.style.visibility = 'visible';
    stage = 'done';
    paused = false;
    onStage('landed');
  }

  return {
    trackScreen(quad: Quad, heroBounds: DOMRect) {
      if (stage !== 'idle' && stage !== 'delay') return;
      const localQuad = quad.map(point => ({ x: point.x - heroBounds.left, y: point.y - heroBounds.top })) as Quad;
      startTransform = solveHomography(localQuad);
      host.style.transform = startTransform;
      host.style.visibility = stage === 'idle' ? 'hidden' : 'visible';
    },
    start,
    settle,
    pause: () => {
      if (stage === 'idle' || stage === 'done' || paused) return;
      if (timer !== undefined) clearTimeout(timer);
      remaining = Math.max(0, deadline - performance.now());
      jump?.pause();
      shadow?.pause();
      player.pause();
      paused = true;
    },
    replay,
    destroy: () => {
      if (timer !== undefined) clearTimeout(timer);
      jump?.cancel();
      shadow?.cancel();
      player.pause();
      host.replaceChildren();
    },
  };
}
