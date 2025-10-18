self.onmessage = (msg)=>{
    console.log("Llegando");
    importScripts("./holamundo.js")
    let num = Math.random() * Number.parseInt(msg.data.limite)
    self.postMessage({numero:num})
}