
let ports = []
self.onconnect = (e)=>{
    let port = e.ports[0]

    ports.push(port)

    port.onmessage = (msg)=>{
        ports.forEach (port => port.postMessage({msn:msg.data.msn}))
    }
}