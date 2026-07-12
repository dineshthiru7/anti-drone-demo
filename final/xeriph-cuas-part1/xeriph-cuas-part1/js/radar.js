
const canvas=document.getElementById('radarCanvas');
if(canvas){
const ctx=canvas.getContext('2d');
function resize(){canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight;}
resize();window.addEventListener('resize',resize);
let a=0;
(function draw(){
ctx.clearRect(0,0,canvas.width,canvas.height);
const cx=canvas.width/2,cy=canvas.height/2;
ctx.strokeStyle='#2ea3ff';
for(let r=80;r<400;r+=80){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();}
ctx.save();ctx.translate(cx,cy);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,300,-.2,.2);ctx.fillStyle='rgba(0,255,0,.2)';ctx.fill();ctx.restore();
a+=0.02;
requestAnimationFrame(draw);
})();
}
