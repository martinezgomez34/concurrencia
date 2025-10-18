package h1.models;

import java.util.concurrent.Semaphore;

public class HiloC extends Thread{
    private ILetter letter;
   
    private Semaphore sem02;

    public HiloC(ILetter letter, Semaphore sem02){
        this.letter = letter;
        this.sem02 = sem02;
    }

    @Override
    public void run(){
        try{
            sem02.acquire();
        }catch(InterruptedException e){
            throw new RuntimeException(e);
        }
        letter.print();
    }
}
