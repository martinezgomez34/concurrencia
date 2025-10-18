package main

import (
	"fmt"
	"time"
)

func main() {
	buffer := make([]int, 0, 5)
	empty := make(chan struct{}, 5)
	full := make(chan struct{}, 5)
	mutex := make(chan struct{}, 1)

	for i := 0; i < 5; i++ {
		empty <- struct{}{}
	}

	mutex <- struct{}{} 

	go func() {
		for i := 1; ; i++ {
			<-empty            
			<-mutex               
			buffer = append(buffer, i)
			fmt.Println("Productor agrego", i, "Buffer:", buffer)
			mutex <- struct{}{}
			full <- struct{}{}    
			time.Sleep(time.Millisecond * 500)
		}
	}()

	go func() {
		for {
			<-full                
			<-mutex              
			item := buffer[0]
			buffer = buffer[1:]
			fmt.Println("Consumidor saco:", item, "Buffer:", buffer)
			mutex <- struct{}{}   
			empty <- struct{}{}   
			time.Sleep(time.Second)
		}
	}()

	time.Sleep(10 * time.Second)
}


/*
package main

import "time"

func demo1(ch1 chan bool) {
	println("Hola")
}

func demo2(ch2 chan bool) {
	println("Hola")
	ch2 <- true
}

func main() {

	
	ch1 := make(chan bool, 5)
	ch2 := make(chan bool, 5)

	go demo1(ch1)
	go demo2(ch2)

	select{
	case <-ch1:
		println("")
	case <-ch2:
		println("")
	case <- time.After(1 * time.Second):
		println("")
	}
	println("done")
}
*/

// time.Sleep(1 * time.Second)

/*
package main

import (
	"sync"
)

func demo(ch chan bool, wg *sync.WaitGroup) {
	defer wg.Done()
	println("Hola")
	
	ch <- true
}

func main() {
	wg := sync.WaitGroup{}
	ch := make(chan bool, 5)
	wg.Add(1)
	
	go demo(ch, &wg)
	wg.Wait()
	println("done")
}

*/