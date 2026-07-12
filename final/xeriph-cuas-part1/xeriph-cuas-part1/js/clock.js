
const clock=document.getElementById("clock");
function tick(){
 if(clock) clock.textContent=new Date().toLocaleTimeString();
}
tick();
setInterval(tick,1000);
