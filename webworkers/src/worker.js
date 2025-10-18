
self.onmessage = (msg) => {
    const w = new Worker("./cworker.js")
    w.postMessage({limite: Number.parseInt(msg.data.limite)})
    w.addEventListener("message", ()=>{
        self.postMessage({numero: Number.parseInt(msg.data.numero)})
    })
}