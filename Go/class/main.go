package main

import (
	"context"
	"math/rand"
	"time"
)

func Productor(buffer chan int) {
	item := rand.Intn(100)
	buffer <- item
	println("Producer:", item)
	time.Sleep(time.Duration(rand.Intn(1000) + 500) * time.Millisecond)
}

func Consumidor(buffer chan int) {
	for {
		item := <- buffer
		println("c",item)
		time.Sleep(time.Duration(rand.Intn(1000) + 500) * time.Millisecond)
	}
}

func main() {
	ctx, _ := context.WithTimeout(context.Background(), 2*time.Second)
	const N = 5
	rand.NewSource(time.Now().UnixNano())
	buffer := make(chan int, N)
	go Productor(buffer)
	go Consumidor(buffer)

	select{
	case <- ctx.Done():
		println("Done")
	}
	select {}
}
