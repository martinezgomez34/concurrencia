package h1;
import java.util.concurrent.Semaphore;

import h1.models.A;
import h1.models.B;
import h1.models.C;
import h1.models.HiloA;
import h1.models.HiloB;
import h1.models.HiloC;

public class Main{
    public static void main(String[] args) {
        A a = new A();
        B b = new B();
        C c = new C();

        Semaphore sem01 = new Semaphore (0);
        Semaphore sem02 = new Semaphore (0);

        Thread h1 = new HiloA(a, sem01);
        Thread h2 = new HiloB(b, sem01, sem02);
        Thread h3 = new HiloC(c, sem02);
         
        h1.start();
        h2.start();
        h3.start();

        try{
            h1.join();
            h2.join();
            h3.join();
            
        } catch (InterruptedException e){
            throw new RuntimeException(e);
        }
        System.out.print("fin");
    }

}