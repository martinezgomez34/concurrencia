const btn = document.getElementById("btn")
btn.addEventListener("click", () =>{
    const worker = new Worker("./src/worker.js")
    worker.postMessage({limite: 500})
    worker.addEventListener("message", (msg)=>{
        let lbl = document.getElementById("lbl")
        lbl.innerText = msg.data.numero
    })
})