package h1.models;

import java.util.concurrent.Semaphore;

public class HiloB extends Thread{
    private ILetter letter;
    private Semaphore sem01;
    private Semaphore sem02;

    public HiloB(ILetter letter, Semaphore sem01, Semaphore sem02){
        this.letter = letter;
        this.sem01 = sem01;
        this.sem02 = sem02;
    }

    @Override
    public void run(){
        try{
            sem01.acquire();
        }catch(InterruptedException e){
            throw new RuntimeException(e);
        }
        letter.print();
        sem02.release();
    }
}
