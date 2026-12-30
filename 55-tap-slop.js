/* Forgiving taps: a tap that slides a little still presses the control it started on.
   The idle screen already reacts to the first touch; everywhere else the browser only
   fires a click when the finger lifts on the same element, so a small drift made
   buttons do nothing. This sits on top of the normal click path and only acts when
   the browser did not deliver the tap to the control itself. */
(()=>{
 if(window.KioskForgivingTaps)return;
 window.KioskForgivingTaps=true;

 const SLOP=24;      // px a tap may drift and still count as a press
 const HOLD=800;     // ms; a longer hold is a long press, not a tap
 const SCROLLED=40;  // px the screen may move and still count as a tap
 const GRACE=130;    // ms to give the browser's own click first
 const CONTROLS='button, a[href], summary, [role="button"], article, .browse-row, .kiosk-select-option, .book-open, .dym';
 const NATIVE='#kbd, input, textarea, select, .logo, #logo, #kiosk-idle-layer, [data-native-tap]';

 let active=null,pending=null;
 let clickAt=0,clickTarget=null;

 document.addEventListener('click',e=>{clickAt=Date.now();clickTarget=e.target;},true);

 function locked(){try{return !!(window.KioskCalendarLock&&window.KioskCalendarLock.locked)}catch(_){return true}}
 function controlOf(el){return el&&el.closest?el.closest(CONTROLS):null}
 function isNative(el){return !el||!el.closest||!!el.closest(NATIVE)}

 function scrollSnapshot(node){
  const out=[];
  const se=document.scrollingElement||document.documentElement;
  out.push(se.scrollTop,se.scrollLeft);
  for(let n=node;n&&n!==document.body&&n!==document.documentElement;n=n.parentElement){
   if(n.scrollHeight>n.clientHeight+1)out.push(n.scrollTop);
   if(n.scrollWidth>n.clientWidth+1)out.push(n.scrollLeft);
  }
  return out;
 }
 function scrolled(a,b){
  const n=Math.min(a.length,b.length);
  for(let i=0;i<n;i++)if(Math.abs(a[i]-b[i])>SCROLLED)return true;
  return false;
 }
 function track(g,x,y){
  g.lx=x;g.ly=y;
  if(Math.hypot(x-g.x,y-g.y)>SLOP)g.far=true;
 }

 /* A sliding finger is not always a cancelled tap: Chrome turns the touch into a pan
    and sends pointercancel, with no coordinates, before the last touchmove arrives.
    So the gesture is judged once the finger actually lifts. */
 function finish(g,x,y){
  if(!g||g.far)return;
  if(Date.now()-g.at>HOLD)return;
  if(Math.hypot(x-g.x,y-g.y)>SLOP)return;
  if(scrolled(g.scroll,scrollSnapshot(g.control)))return;
  if(locked())return;
  const downAt=Date.now();
  setTimeout(()=>{
   // the browser already delivered this tap to the control: leave it alone
   if(clickAt>=downAt&&clickTarget&&g.control.contains(clickTarget))return;
   const target=(g.target&&g.target.isConnected)?g.target:g.control;
   if(!target||!target.isConnected)return;
   target.dispatchEvent(new MouseEvent('click',{
    bubbles:true,cancelable:true,view:window,detail:1,
    clientX:x,clientY:y,screenX:x,screenY:y,
    button:0,buttons:0
   }));
  },GRACE);
 }

 document.addEventListener('pointerdown',e=>{
  active=null;pending=null;
  if(e.pointerType==='mouse'||e.isPrimary===false)return;
  if(locked()||isNative(e.target))return;
  const control=controlOf(e.target);
  if(!control)return;
  active={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,at:Date.now(),target:e.target,control,scroll:scrollSnapshot(control)};
 },true);

 document.addEventListener('pointermove',e=>{
  if(!active||e.pointerId!==active.id)return;
  track(active,e.clientX,e.clientY);
 },true);

 document.addEventListener('pointerup',e=>{
  const g=active;active=null;
  if(!g||e.pointerId!==g.id)return;
  finish(g,e.clientX,e.clientY);
 },true);

 document.addEventListener('pointercancel',e=>{
  const g=active;active=null;
  if(!g||e.pointerId!==g.id)return;
  pending=g;
  // no touch coordinates behind this pointer (a mouse or pen cancel): judge it as it stands
  if(e.pointerType!=='touch'){pending=null;finish(g,g.lx,g.ly);return}
  setTimeout(()=>{if(pending===g){pending=null;finish(g,g.lx,g.ly)}},250);
 },true);

 document.addEventListener('touchmove',e=>{
  const t=e.touches&&e.touches[0];
  if(!t)return;
  if(active)track(active,t.clientX,t.clientY);
  if(pending)track(pending,t.clientX,t.clientY);
 },{capture:true,passive:true});

 document.addEventListener('touchend',e=>{
  const g=pending;pending=null;
  const t=e.changedTouches&&e.changedTouches[0];
  if(!g||!t)return;
  finish(g,t.clientX,t.clientY);
 },{capture:true,passive:true});

 document.addEventListener('touchcancel',()=>{pending=null},{capture:true,passive:true});
})();
