

const sharedworker = new SharedWorker("./src/sharedworker.js")
sharedworker.port.start();

let btn = document.getElementById("btn")
btn.addEventListener("click", ()=>{
    let txt = document.getElementById("txt")
    sharedworker.port.postMessage({msn:txt.value})

})

sharedworker.port.onmessage = (msg) =>{
        let p = document.createElement("P")
        p.innerText = msg.data.msn
        document.getElementById("con").appendChild(p)
}
    