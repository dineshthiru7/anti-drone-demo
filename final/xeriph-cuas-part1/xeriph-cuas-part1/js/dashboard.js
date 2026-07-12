
console.log("Dashboard initialized");
document.querySelectorAll(".cmd").forEach(btn=>{
 btn.addEventListener("click",()=>console.log(btn.textContent+" command executed"));
});
