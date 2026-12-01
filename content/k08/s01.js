/* Kapitel 08 · Serie S01: Threads starten, steuern und Race Conditions
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Alle Ausgaben und Compilerfehler wurden mit javac/java geprüft. */
P3.serie({
  id: 'K08-S01',
  kapitel: 'K08',
  titel: 'Threads starten, steuern und Race Conditions',
  beschreibung: 'start gegen run, join und sleep, welcher Thread was ausführt, Ausgaben vorhersagen (oder erkennen, dass sie nicht vorhersagbar sind), Exceptions in run und warum lesen–ändern–schreiben kritisch ist.',
  neu: true,
  minutenProFrage: 1.5,
  themen: [
    { id: 'grund', name: 'Starten und steuern' },
    { id: 'aus',   name: 'Ausgaben vorhersagen' },
    { id: 'race',  name: 'Race Condition' }
  ],
  fragen: [

    { id: 'K08-S01-F01', sec: 'grund', type: 'mc', wichtig: true, t: 'start oder run?',
      prompt: 'Was ist der Unterschied zwischen `t.start()` und `t.run()`?',
      options: [
        '`start()` erzeugt einen neuen Strang, `run()` nicht',
        'Kein Unterschied, `start()` ist nur der ältere Name für dieselbe Methode',
        '`run()` startet einen neuen Thread, `start()` führt nur einen Probelauf aus',
        '`start()` blockiert den Aufrufer, bis `run()` vollständig fertig ist'
      ],
      answer: 0,
      explain: '`start()` legt einen **neuen** Ausführungsstrang an, der dann `run()` ausführt; der Aufrufer läuft sofort weiter. `t.run()` direkt aufgerufen ist ein **gewöhnlicher Methodenaufruf** im aktuellen Thread: Nichts läuft parallel, und der Aufrufer wartet, bis `run()` fertig ist.' },

    { id: 'K08-S01-F02', sec: 'aus', type: 'input', wichtig: true, t: 'run direkt aufgerufen',
      prompt: 'Was wird ausgegeben?',
      code: `Thread t = new Thread(() -> System.out.print("B"));
System.out.print("A");
t.run();
System.out.print("C");`,
      answers: ['ABC'],
      explain: '`t.run()` ist ein normaler Methodenaufruf im Hauptthread. Es wird kein neuer Thread gestartet, also läuft alles der Reihe nach: **immer** ABC.' },

    { id: 'K08-S01-F03', sec: 'aus', type: 'input', wichtig: true, t: 'Mit join',
      prompt: 'Was wird ausgegeben?',
      code: `Thread t = new Thread(() -> System.out.print("B"));
t.start();
t.join();
System.out.print("A");`,
      answers: ['BA'],
      explain: '`join()` lässt den Hauptthread warten, bis `t` **fertig** ist. Also steht B sicher vor A: **immer** BA.' },

    { id: 'K08-S01-F04', sec: 'aus', type: 'mc', wichtig: true, t: 'Ohne join',
      prompt: 'Was wird ausgegeben?',
      code: `Thread t = new Thread(() -> System.out.print("B"));
t.start();
System.out.print("A");`,
      options: [
        'immer AB, weil main bereits läuft und t erst anlaufen muss',
        'AB oder BA, nicht vorhersagbar',
        'immer BA, weil `start()` im Code vor der Ausgabe steht',
        'nur A, weil das Programm mit dem Ende von main aufhört'
      ],
      answer: 1,
      explain: 'Nach `start()` laufen beide Threads, und die JVM entscheidet allein, wer zuerst drankommt. Beide Reihenfolgen sind möglich. **Nur A** ist falsch: Das Programm endet erst, wenn auch `t` fertig ist. In der Klausur genau so antworten: „nicht vorhersagbar, AB oder BA“.' },

    { id: 'K08-S01-F05', sec: 'aus', type: 'input', t: 'Wer führt das aus?',
      prompt: 'Was wird ausgegeben? (in einer Zeile)',
      code: `Thread t = new Thread(
    () -> System.out.print(Thread.currentThread().getName() + " "),
    "Kasse");
t.run();
t.start();
t.join();`,
      answers: ['main Kasse', 'main Kasse '],
      explain: '`currentThread()` liefert den Thread, der die Zeile **gerade ausführt**. Bei `t.run()` ist das der Hauptthread → `main`. Bei `t.start()` führt der neue Thread namens „Kasse“ das Lambda aus → `Kasse`. Das `join` sorgt dafür, dass die Ausgabe vollständig ist.' },

    { id: 'K08-S01-F06', sec: 'aus', type: 'input', t: 'Zwei Threads nacheinander',
      prompt: 'Was wird ausgegeben?',
      code: `Thread a = new Thread(() -> System.out.print("A"));
Thread b = new Thread(() -> System.out.print("B"));
a.start(); a.join();
System.out.print("M");
b.start(); b.join();
System.out.print("E");`,
      answers: ['AMBE'],
      explain: 'Jedes `join` wartet auf das Ende des gerade gestarteten Threads, bevor main weitermacht. So ist die Reihenfolge festgelegt: A, dann M, dann B, dann E.' },

    { id: 'K08-S01-F07', sec: 'grund', type: 'mc', wichtig: true, t: 'throws an run()',
      prompt: 'Was passiert mit dieser Klasse?',
      code: `public class Wecker implements Runnable {
    public void run() throws InterruptedException {
        Thread.sleep(1000);
        System.out.println("Ring!");
    }
}`,
      options: [
        'Sie läuft, die Exception geht an den Aufrufer von `start()`',
        'Compilerfehler: `run()` darf keine checked Exception werfen',
        'Sie läuft, Java wandelt die Exception in eine RuntimeException',
        'Compilerfehler: `sleep` gibt es nur in Thread'
      ],
      answer: 1,
      explain: '`Runnable.run()` deklariert keine Exceptions, und eine überschreibende Methode darf keine neuen checked Exceptions hinzufügen. Es gäbe auch niemanden, der sie fangen könnte: `start()` kehrt ja sofort zurück. Lösung: die `InterruptedException` **in** `run()` mit try/catch fangen.' },

    { id: 'K08-S01-F08', sec: 'grund', type: 'mc', t: 't.sleep(…)',
      prompt: 'Im Hauptthread steht:\n`Thread t = new Thread(aufgabe);`\n`t.start();`\n`t.sleep(2000);`\nWelcher Thread schläft 2 Sekunden?',
      options: [
        'der Thread `t`',
        'beide Threads',
        'keiner, das kompiliert nicht',
        'der Hauptthread'
      ],
      answer: 3,
      explain: '`sleep` ist **statisch** und legt immer den **aktuellen** Thread schlafen, also den, der die Zeile ausführt: hier main. Dass man es über `t` aufruft, ändert nichts (Eclipse warnt dabei). Darum besser immer `Thread.sleep(…)` schreiben.' },

    { id: 'K08-S01-F09', sec: 'grund', type: 'mc', t: 'Zweimal starten',
      prompt: 'Ein Thread ist fertig gelaufen. Was passiert bei einem zweiten `t.start()`?',
      options: [
        '`run()` läuft einfach ein zweites Mal komplett von vorne',
        'Nichts, der zweite Aufruf wird still ignoriert',
        'Es wird eine `IllegalThreadStateException` geworfen',
        'Compilerfehler, weil `t` schon einmal gestartet wurde'
      ],
      answer: 2,
      explain: 'Ein Thread-Objekt kann nur **einmal** gestartet werden (geprüft). Für einen neuen Durchlauf braucht man ein neues `Thread`-Objekt, das kann dasselbe Runnable bekommen.' },

    { id: 'K08-S01-F10', sec: 'grund', type: 'multi', t: 'Aussagen über Threads',
      prompt: 'Welche Aussagen stimmen? (Mehrere Antworten möglich)',
      options: [
        'Jedes Java-Programm hat mindestens einen Thread.',
        'Ist `main` fertig, werden alle anderen Threads sofort beendet.',
        'Ein Thread kann mitten in einer Zeile unterbrochen werden.',
        '`Runnable` ist ein funktionales Interface.',
        'Mit nur einem Prozessorkern kann es keine Race Condition geben.'
      ],
      answer: [0, 2, 3],
      explain: 'Den Hauptthread gibt es immer. Das Programm läuft weiter, bis der **letzte** (Nicht-Hintergrund-)Thread fertig ist, also nicht mit main zu Ende. Auch mit einem Kern wechselt die JVM zwischen den Threads, mitten in einer Zeile: Race Conditions gibt es also trotzdem. `Runnable` hat genau eine abstrakte Methode `run()`.' },

    { id: 'K08-S01-F11', sec: 'grund', type: 'match', t: 'Methoden zuordnen',
      prompt: 'Ordne jeder Methode ihre Wirkung zu.',
      pairs: [
        ['`t.start()`', 'startet `t` als neuen Ausführungsstrang'],
        ['`t.join()`', 'der aktuelle Thread wartet, bis `t` fertig ist'],
        ['`Thread.sleep(500)`', 'der aktuelle Thread pausiert 0,5 Sekunden'],
        ['`Thread.currentThread()`', 'liefert den Thread, der diese Zeile ausführt'],
        ['`t.interrupt()`', 'bittet `t`, seine Arbeit zu beenden']
      ],
      explain: 'Achte bei `join` und `sleep` darauf, **wer** wartet: immer der aktuelle Thread, nicht `t`.' },

    { id: 'K08-S01-F12', sec: 'race', type: 'order', wichtig: true, t: 'So entsteht der Fehler',
      prompt: 'Im Regal stehen 7 Bücher. Der Hauptthread legt eines zurück, ein Käufer nimmt eines. Bringe die Schritte in die Reihenfolge, die am Ende **8** Bücher ergibt.',
      items: [
        'Hauptthread liest die Anzahl: 7',
        'Hauptthread wird unterbrochen',
        'Käufer liest die Anzahl: 7',
        'Käufer rechnet 7 − 1 und schreibt 6',
        'Hauptthread rechnet mit seiner alten 7: 7 + 1 = 8',
        'Hauptthread schreibt 8, der Kauf ist verloren'
      ],
      explain: 'Beide rechnen richtig, aber der Hauptthread rechnet mit einem Wert, der **nicht mehr aktuell** ist. Er überschreibt das Ergebnis des Käufers. Richtig wäre 7.' },

    { id: 'K08-S01-F13', sec: 'race', type: 'mc', wichtig: true, t: 'Gemeinsamer Zähler',
      prompt: 'Zwei Threads führen gleichzeitig dieses Runnable aus. Danach werden beide mit `join` abgewartet. Was wird ausgegeben?',
      code: `static int zaehler = 0;

Runnable r = () -> {
    for (int i = 0; i < 100_000; i++)
        zaehler = zaehler + 1;
};
// zwei Threads mit r starten, beide joinen
System.out.println(zaehler);`,
      options: [
        'meist weniger als 200000, schwankend',
        'immer 200000, weil am Ende beide gejoint werden',
        'immer 100000, weil sich die Threads abwechseln',
        'eine `ConcurrentModificationException` zur Laufzeit'
      ],
      answer: 0,
      explain: 'Lesen, addieren und zurückschreiben sind drei Schritte. Wird ein Thread dazwischen unterbrochen, überschreibt er später die Erhöhungen des anderen. Geprüft: 121890, 162679, selten mal 200000. Genau das macht Race Conditions so tückisch: Ein Testlauf, der zufällig stimmt, beweist nichts.' },

    { id: 'K08-S01-F14', sec: 'race', type: 'multi', wichtig: true, t: 'Was ist kritisch?',
      prompt: 'Mehrere Threads benutzen dasselbe Objekt `konto`. Welche Stellen sind ohne Schutz **kritisch**? (Mehrere Antworten möglich)',
      options: [
        '`konto.setStand(konto.getStand() + betrag);`',
        '`if (konto.getStand() >= betrag) konto.setStand(konto.getStand() - betrag);`',
        '`konto.setVon(a); konto.setBis(b);` (beide gehören zusammen)',
        '`int lokal = 5; lokal++;` in `run()`',
        '`System.out.println(MAX_BETRAG);` mit einer `final`-Konstante'
      ],
      answer: [0, 1, 2],
      explain: 'Kritisch sind die drei klassischen Muster: lesen–ändern–schreiben, prüfen–dann–benutzen (zwischen Prüfung und Abbuchung kann ein anderer abbuchen) und zusammengehörende Attribute nacheinander ändern (ein anderer sieht kurz ein neues `von` mit altem `bis`). Eine **lokale** Variable gehört nur dem eigenen Thread, eine **Konstante** ändert sich nie: beides unkritisch.' },

    { id: 'K08-S01-F15', sec: 'race', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'Warum ist eine Zeile kritisch?',
      prompt: 'Zwei Threads führen gleichzeitig `anzahl = anzahl + 1;` auf demselben Attribut aus. Erkläre, warum das schiefgehen kann, und wie man es verhindert.',
      kernpunkte: [
        'Die eine Zeile besteht aus **drei Schritten**: Wert lesen, addieren, zurückschreiben.',
        'Ein Thread kann **zwischen** diesen Schritten unterbrochen werden; liest der andere in der Lücke denselben alten Wert, überschreibt einer das Ergebnis des anderen → eine Erhöhung geht verloren (**Race Condition**).',
        'Lösung: die Zeile in einen `synchronized`-Block auf ein **gemeinsames** Sperrobjekt setzen.'
      ],
      model: 'Die Zeile ist nicht ein Schritt, sondern lesen–rechnen–schreiben. Wird Thread 1 nach dem Lesen unterbrochen und Thread 2 erhöht inzwischen, schreibt Thread 1 danach seinen veralteten Wert zurück, und die Erhöhung von Thread 2 ist weg. Abhilfe: `synchronized (SPERRE) { anzahl = anzahl + 1; }` an allen Stellen mit demselben Objekt.',
      explain: 'Volle Punkte gibt es nur mit Begriff (Race Condition), dem Warum (drei Schritte, Unterbrechung dazwischen) und der Lösung.' }
  ]
});
