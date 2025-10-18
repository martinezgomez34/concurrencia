package h1.models;

import java.util.concurrent.Semaphore;

public class HiloA extends Thread {
    private ILetter letter;
    private Semaphore sem01;

    public HiloA(ILetter letter, Semaphore sem01){
        this.letter = letter;
        this.sem01 = sem01;
    }

    @Override
    public void run(){
        try{
            sem01.acquire();
        }catch(InterruptedException e){
            throw new RuntimeException(e);
        }
        letter.print();
        sem01.release();
    }
}
