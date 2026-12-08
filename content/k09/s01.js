/* Kapitel 09 · Serie S01: ExecutorService, Callable und Future
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Alle Ausgaben mit javac/java geprüft: Wiederverwendung im FixedThreadPool, ABC42 mit get,
   RejectedExecutionException nach shutdown, shutdown gegen shutdownNow, ExecutionException,
   isDone, get eines Runnable-Futures (null), Programm endet ohne shutdown nicht,
   cancel(true) bei wieder gesetztem Flag läuft weiter. */
P3.serie({
  id: 'K09-S01',
  kapitel: 'K09',
  titel: 'ExecutorService, Callable und Future',
  beschreibung: 'Thread-Pools erzeugen und wiederverwenden, submit gegen execute, shutdown gegen shutdownNow, Ergebnisse mit Callable und Future abholen, Ausgaben mit get vorhersagen, Abbrechen mit cancel und typische Fehler in Executor-Code finden.',
  neu: true,
  minutenProFrage: 2,
  themen: [
    { id: 'pool',   name: 'Thread-Pools' },
    { id: 'ende',   name: 'Herunterfahren' },
    { id: 'future', name: 'Callable und Future' },
    { id: 'fehler', name: 'Fehler finden' }
  ],
  fragen: [

    { id: 'K09-S01-F01', sec: 'pool', type: 'mc', wichtig: true, t: 'Wozu ein Pool?',
      prompt: 'Was ist der wichtigste Vorteil eines Thread-Pools gegenüber `new Thread(aufgabe).start()` für jede Aufgabe?',
      options: [
        'Die Aufgaben laufen garantiert in der Reihenfolge, in der man sie abgibt',
        'Race Conditions können im Pool grundsätzlich nicht mehr auftreten',
        'Threads werden wiederverwendet, statt für jede Aufgabe neu erzeugt',
        'Man braucht für die Aufgaben kein Runnable mehr'
      ],
      answer: 2,
      explain: 'Einen Thread zu erzeugen kostet Zeit und Speicher. Der Pool hält seine Threads und gibt ihnen eine Aufgabe nach der anderen. Race Conditions bleiben möglich: Greifen zwei Aufgaben auf dieselben Daten zu, muss man weiterhin schützen. Die Reihenfolge ist nur beim SingleThreadExecutor fest.' },

    { id: 'K09-S01-F02', sec: 'pool', type: 'match', t: 'Welcher Pool?',
      prompt: 'Ordne jeder Erzeugungsmethode zu, wie viele Threads der Pool benutzt.',
      pairs: [
        ['`Executors.newCachedThreadPool()`', 'so viele wie gerade nötig, freie werden wiederverwendet'],
        ['`Executors.newFixedThreadPool(4)`', 'genau 4, weitere Aufgaben warten in einer Schlange'],
        ['`Executors.newSingleThreadExecutor()`', 'genau einer, Aufgaben laufen der Reihe nach'],
        ['`Executors.newScheduledThreadPool(2)`', '2 Threads für zeitgesteuerte oder wiederholte Aufgaben']
      ],
      explain: 'Der CachedThreadPool wächst bei Bedarf und entsorgt lange ungenutzte Threads. Der FixedThreadPool hat eine feste Größe. Der Scheduled-Pool kann Aufgaben verzögert oder regelmäßig starten.' },

    { id: 'K09-S01-F03', sec: 'pool', type: 'mc', wichtig: true, t: '10 Aufgaben, 2 Threads',
      prompt: 'Wie viele **verschiedene** Thread-Namen werden höchstens ausgegeben?',
      code: `ExecutorService s = Executors.newFixedThreadPool(2);
for (int i = 0; i < 10; i++)
    s.submit(() -> System.out.println(Thread.currentThread().getName()));
s.shutdown();`,
      options: ['10', '11', '1', '2'],
      answer: 3,
      explain: 'Ein FixedThreadPool mit 2 erzeugt genau zwei Threads (pool-1-thread-1 und pool-1-thread-2), die sich die 10 Aufgaben teilen. Geprüft. Der Hauptthread führt keine der Aufgaben aus.' },

    { id: 'K09-S01-F04', sec: 'pool', type: 'mc', t: 'Single Thread',
      prompt: 'Was wird ausgegeben?',
      code: `ExecutorService s = Executors.newSingleThreadExecutor();
for (String x : List.of("A", "B", "C"))
    s.submit(() -> System.out.print(x));
s.shutdown();`,
      options: [
        'nicht vorhersagbar, jede Reihenfolge möglich',
        'immer ABC',
        'immer CBA',
        'nichts, weil `shutdown()` die Aufgaben sofort abbricht'
      ],
      answer: 1,
      explain: 'Es gibt nur **einen** Thread, der die Aufgaben in der Reihenfolge der Abgabe aus der Schlange nimmt: immer ABC. `shutdown()` lehnt nur **neue** Aufgaben ab, die drei angenommenen werden erledigt.' },

    { id: 'K09-S01-F05', sec: 'pool', type: 'mc', t: 'submit oder execute',
      prompt: 'Worin unterscheiden sich `service.submit(aufgabe)` und `service.execute(aufgabe)`?',
      options: [
        '`execute` wartet, bis die Aufgabe fertig ist, `submit` kehrt dagegen sofort zurück',
        '`submit` liefert ein Future, `execute` nichts',
        '`submit` nimmt nur Callables, `execute` nur Runnables',
        '`execute` startet einen neuen Thread am Pool vorbei'
      ],
      answer: 1,
      explain: 'Beide geben die Aufgabe an den Pool und kehren sofort zurück. Nur `submit` liefert ein **Future**, mit dem man abbrechen (`cancel`) oder ein Ergebnis abholen (`get`) kann. `submit` nimmt sowohl Runnable als auch Callable.' },

    { id: 'K09-S01-F06', sec: 'ende', type: 'mc', wichtig: true, t: 'Das Programm hört nicht auf',
      prompt: 'Die Aufgabe ist längst fertig und „main fertig“ steht auf der Konsole. Trotzdem läuft das Programm weiter. Warum?',
      code: `public static void main(String[] args) {
    ExecutorService s = Executors.newCachedThreadPool();
    s.submit(() -> System.out.println("Aufgabe fertig"));
    System.out.println("main fertig");
}`,
      options: [
        'Die Pool-Threads warten auf weitere Aufgaben: `shutdown()` fehlt',
        'Die Aufgabe hängt in einer Endlosschleife, weil `println` im Pool blockiert',
        '`main` wartet automatisch auf alle Futures, auch auf nie abgeholte',
        'Ein CachedThreadPool startet nach jeder Aufgabe einen Ersatz-Thread'
      ],
      answer: 0,
      explain: 'Die Threads des Pools sind keine Daemons. Sie warten auf die nächste Aufgabe, und solange sie leben, endet das Programm nicht. Geprüft: nach 4 Sekunden immer noch nicht beendet. Lösung: `s.shutdown()` nach dem letzten `submit`.' },

    { id: 'K09-S01-F07', sec: 'ende', type: 'mc', wichtig: true, t: 'Nach dem Herunterfahren',
      prompt: 'Was passiert?',
      code: `ExecutorService s = Executors.newCachedThreadPool();
s.shutdown();
s.submit(() -> System.out.println("X"));`,
      options: [
        'X wird ausgegeben, weil `shutdown()` laufende Aufgaben zu Ende laufen lässt',
        'Nichts, die Aufgabe wird stillschweigend verworfen',
        'Es wird eine RejectedExecutionException geworfen',
        'Der Pool startet neu und gibt X aus'
      ],
      answer: 2,
      explain: 'Nach `shutdown()` nimmt der Service **keine neuen** Aufgaben mehr an. Jedes weitere `submit` oder `execute` wirft eine `RejectedExecutionException` (geprüft). Nur bereits angenommene Aufgaben werden noch erledigt.' },

    { id: 'K09-S01-F08', sec: 'ende', type: 'multi', wichtig: true, t: 'shutdown gegen shutdownNow',
      prompt: 'Ein Pool mit **einem** Thread: Aufgabe A läuft gerade (schläft 300 ms), Aufgabe B wartet in der Schlange. Welche Aussagen stimmen? (Mehrere Antworten möglich)',
      options: [
        'Nach `shutdown()` wird A fertig und danach auch B ausgeführt.',
        'Nach `shutdownNow()` bekommt A ein `interrupt()` und landet im catch der InterruptedException.',
        'Nach `shutdownNow()` wird B nie gestartet und steht in der zurückgegebenen Liste.',
        'Nach `shutdown()` wird B verworfen, nur A läuft noch zu Ende.',
        'Nach `shutdownNow()` wird A garantiert sofort beendet, egal was A tut.'
      ],
      answer: [0, 1, 2],
      explain: 'Geprüft: `shutdown()` ergibt „A fertig, B fertig“. `shutdownNow()` ergibt „A unterbrochen“, B startet nie, die Liste hat ein Element. **Sofort beendet** wird nichts: `shutdownNow` schickt nur `interrupt()`, die Aufgabe muss selbst reagieren.' },

    { id: 'K09-S01-F09', sec: 'future', type: 'input', wichtig: true, t: 'get wartet',
      prompt: 'Was wird ausgegeben? (`s` ist ein laufender Pool)',
      code: `Future<Integer> f = s.submit(() -> {
    Thread.sleep(500);
    System.out.print("B");
    return 42;
});
System.out.print("A");
int x = f.get();
System.out.print("C" + x);`,
      answers: ['ABC42'],
      explain: '`submit` kehrt sofort zurück, die Aufgabe schläft noch: A kommt zuerst. `get()` **blockiert** main, bis die Aufgabe B ausgegeben und 42 geliefert hat. Danach C42. Geprüft.' },

    { id: 'K09-S01-F10', sec: 'future', type: 'mc', wichtig: true, t: 'Runnable oder Callable',
      prompt: 'Welche Aussage über `Callable<V>` stimmt?',
      options: [
        '`call()` kann nur RuntimeExceptions werfen, genau wie `run()`',
        'Ein Callable kann man mit `scheduleAtFixedRate` regelmäßig wiederholen lassen',
        'Ein Callable startet man mit `new Thread(callable).start()`',
        '`call()` liefert einen Wert und darf checked Exceptions werfen'
      ],
      answer: 3,
      explain: '`V call() throws Exception`: Ergebnis und checked Exceptions sind erlaubt, darum braucht `Thread.sleep` im Callable kein try. Der Thread-Konstruktor nimmt nur ein Runnable; ein Callable gibt man mit `submit` an einen ExecutorService. Wiederholt planen kann man nur Runnables.' },

    { id: 'K09-S01-F11', sec: 'future', type: 'fill', t: 'Ergebnis abholen',
      prompt: 'Ergänze die Lücken: Die Wörter eines Textes sollen in einem anderen Thread gezählt werden.',
      code: `[[0]]<Integer> zaehlen = () -> text.split(" ").length;
Future<Integer> ergebnis = service.[[1]](zaehlen);
//… main kann hier etwas anderes tun …
int anzahl = ergebnis.[[2]]();`,
      blanks: [
        { options: ['Callable', 'Runnable', 'Thread', 'Future'], answer: 0, why: 'Das Lambda liefert einen Wert, also ein `Callable<Integer>`. Ein Runnable hätte `void run()`.' },
        { options: ['submit', 'execute', 'start', 'run'], answer: 0, why: 'Nur `submit` liefert das Future. `execute` gibt nichts zurück.' },
        { options: ['get', 'call', 'join', 'isDone'], answer: 0, why: '`get()` wartet, bis das Ergebnis da ist, und liefert es. `isDone()` liefert nur true/false.' }
      ],
      explain: 'Das Muster: Callable bauen, mit `submit` abgeben, Future merken, später mit `get()` abholen.' },

    { id: 'K09-S01-F12', sec: 'future', type: 'mc', t: 'Exception in call()',
      prompt: 'Was passiert beim Aufruf von `f.get()`?',
      code: `Future<Integer> f = s.submit(() -> {
    if (lager.isEmpty())
        throw new IllegalStateException("leer");
    return lager.size();
});
int n = f.get();     // lager ist leer`,
      options: [
        'Die IllegalStateException geht im Pool verloren, und `get()` liefert einfach 0',
        '`get()` wirft eine ExecutionException (Ursache: die IllegalStateException)',
        'Der Pool-Thread stürzt ab, und mit ihm endet sofort das ganze Programm',
        '`get()` wartet ewig, weil von der Aufgabe nie ein Ergebnis kommt'
      ],
      answer: 1,
      explain: 'Die Exception aus `call()` wird im Future aufbewahrt und beim Abholen verpackt geworfen: `ExecutionException`, `getCause()` liefert die IllegalStateException (geprüft). Darum muss man um `get()` `InterruptedException` und `ExecutionException` behandeln.' },

    { id: 'K09-S01-F13', sec: 'future', type: 'input', t: 'isDone',
      prompt: 'Was wird ausgegeben? (in einer Zeile, mit Leerzeichen)',
      code: `Future<String> g = s.submit(() -> { Thread.sleep(300); return "X"; });
System.out.print(g.isDone() + " ");
System.out.print(g.get() + " ");
System.out.print(g.isDone());`,
      answers: ['false X true'],
      explain: 'Direkt nach `submit` schläft die Aufgabe noch: `false`. `get()` wartet und liefert X. Danach ist sie sicher fertig: `true`. Geprüft.' },

    { id: 'K09-S01-F14', sec: 'fehler', type: 'bug', wichtig: true, t: 'Die Pizzeria',
      prompt: 'Die Methode wird für jede Bestellung aufgerufen. Markiere die Zeile mit dem Fehler.',
      code: `public class Pizzeria {
    /**
     * Backt eine Pizza im Hintergrund.
     * @param sorte die gewünschte Sorte
     * @return Abholschein für die fertige Pizza
     */
    public Future<Pizza> bestellen(String sorte) {
        ExecutorService ofen = Executors.newCachedThreadPool();
        return ofen.submit(() -> backen(sorte));
    }
}`,
      required: [8],
      model: 'Bei jedem Aufruf entsteht ein **neuer Pool**, der nie heruntergefahren wird. Die Threads werden nicht wiederverwendet, sie sammeln sich an, und das Programm endet am Schluss nicht. Richtig: ein Pool als Attribut (`private final ExecutorService ofen = Executors.newCachedThreadPool();`) und eine Methode `schliessen()`, die `ofen.shutdown()` aufruft.',
      explain: 'Ein Pool pro Aufruf macht das Wiederverwenden zunichte. Der Pool gehört als Attribut in die Klasse und wird einmal beim Beenden heruntergefahren.' },

    { id: 'K09-S01-F15', sec: 'fehler', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'Der Ticker hört nicht auf',
      prompt: 'Nach `f.cancel(true)` meldet `f.isCancelled()` true, aber die Ausgabe rast weiter. Erkläre genau, warum, und wie man es richtig macht.',
      code: `Runnable ticker = () -> {
    while (true) {
        try {
            System.out.println(LocalTime.now());
            Thread.sleep(1000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
};
Future<?> f = service.submit(ticker);
//… später:
f.cancel(true);`,
      kernpunkte: [
        '`cancel(true)` ruft nur `interrupt()` beim ausführenden Thread auf. Er schläft gerade, also fliegt eine **InterruptedException**, und das Flag ist danach wieder false.',
        'Der catch setzt das Flag **wieder** auf true, die `while(true)`-Schleife läuft weiter. Das nächste `sleep` wirft wegen des gesetzten Flags **sofort** wieder: Die Schleife rast ohne Pause. `isCancelled()` sagt nur, dass ein Abbruch verlangt wurde.',
        'Richtig: im catch die Aufgabe beenden (`return;` oder Schleife verlassen). Noch besser: keine eigene Endlosschleife, sondern `scheduleAtFixedRate(…, 0, 1, TimeUnit.SECONDS)` und zum Stoppen `cancel` bzw. `shutdownNow()`.'
      ],
      model: 'cancel(true) = interrupt(). Die Exception landet im catch, der setzt das Flag wieder, die Schleife läuft weiter und jedes weitere sleep endet sofort mit einer Exception (geprüft: über 100 000 Durchläufe in 0,2 s). Lösung: im catch return, oder die Wiederholung einem ScheduledExecutorService überlassen.',
      explain: 'Das Flag im catch wieder zu setzen ist in einer Hilfsmethode richtig (der Aufrufer soll es erfahren), in der eigenen Endlosschleife aber tödlich.' },

    { id: 'K09-S01-F16', sec: 'fehler', type: 'review', wichtig: true, t: 'Review: der Wetterdienst',
      prompt: 'Ein Kommilitone lässt Messwerte im Hintergrund abrufen. Welche Befunde treffen zu?',
      code: `public class Wetterdienst {
    private final ExecutorService service = Executors.newFixedThreadPool(3);

    public Future<Double> temperatur(String stadt) {
        Callable<Double> abruf = () -> {
            double wert = messstation.lesen(stadt);
            service.shutdown();
            return wert;
        };
        return service.submit(abruf);
    }

    public double temperaturJetzt(String stadt) throws Exception {
        Future<Double> f = temperatur(stadt);
        return f.get();
    }
}`,
      findings: [
        { text: '`shutdown()` in der Aufgabe: Nach dem ersten Abruf nimmt der gemeinsame Pool keine Aufträge mehr an.', correct: true, why: 'Der Pool ist ein Attribut und gehört allen Aufrufen. Der zweite Aufruf von `temperatur` wirft eine RejectedExecutionException. Herunterfahren gehört in eine eigene Methode wie `beenden()`.' },
        { text: '`temperaturJetzt` blockiert den Aufrufer, bis der Messwert da ist.', correct: true, why: '`get()` wartet. Das ist hier gewollt, man muss es aber wissen: Aus der Oberfläche aufgerufen, friert sie ein.' },
        { text: 'Die öffentlichen Methoden haben keine JavaDoc.', correct: true, why: 'Alles, was sichtbarer als private ist, braucht JavaDoc (Zweck, @param, @return, @throws).' },
        { text: 'Ein Pool als Attribut ist falsch, er müsste in jeder Methode neu erzeugt werden.', correct: false, why: 'Umgekehrt: Ein gemeinsamer Pool als Attribut ist genau richtig, so werden die Threads wiederverwendet.' },
        { text: '`Callable<Double>` ist falsch, weil `submit` nur Runnables annimmt.', correct: false, why: '`submit` nimmt Runnable und Callable. Mit Callable bekommt man ein `Future<Double>` mit Ergebnis.' }
      ],
      explain: 'Prüfschema für Executor-Code: Ein Pool für alles? Wird er (an der richtigen Stelle) heruntergefahren? Wer wartet mit `get()`, und darf er warten? Reagiert jede Aufgabe auf einen Abbruch?' },

    { id: 'K09-S01-F17', sec: 'fehler', type: 'explain', wichtig: true, kind: 'Code schreiben', minuten: 6, t: 'Die Pizzeria richtig',
      prompt: 'Schreibe die Klasse `Pizzeria` richtig: `bestellen(String sorte)` soll die Pizza im Hintergrund mit der vorhandenen Methode `Pizza backen(String sorte)` backen und einen Abholschein zurückgeben. Mit `schliessen()` werden keine Bestellungen mehr angenommen, laufende werden aber noch fertig gebacken. JavaDoc nicht vergessen.',
      model: 'Kernpunkte: (1) **ein** Pool als `private final`-Attribut. (2) `bestellen` gibt mit `submit` ein `Future<Pizza>` zurück; das Lambda liefert einen Wert, ist also ein Callable. (3) `schliessen()` ruft `shutdown()` auf, **nicht** `shutdownNow()`, weil laufende Bestellungen fertig werden sollen. (4) JavaDoc für Klasse und öffentliche Methoden, mit @param und @return.',
      modelCode: `/**
 * Eine Pizzeria, die Bestellungen im Hintergrund backt.
 */
public class Pizzeria {
    private final ExecutorService ofen = Executors.newCachedThreadPool();

    /**
     * Gibt eine Bestellung in den Ofen.
     * @param sorte die gewünschte Sorte
     * @return Abholschein, über den man die fertige Pizza bekommt
     */
    public Future<Pizza> bestellen(String sorte) {
        return ofen.submit(() -> backen(sorte));
    }

    /**
     * Nimmt keine Bestellungen mehr an; laufende werden noch fertig gebacken.
     */
    public void schliessen() {
        ofen.shutdown();
    }
}`,
      explain: 'Wer `shutdownNow()` schreibt, bricht laufende Bestellungen ab, das widerspricht der Aufgabe. Wer den Pool in `bestellen` erzeugt, hat den Fehler aus der Pizzeria-Aufgabe wiederholt.' }
  ]
});
