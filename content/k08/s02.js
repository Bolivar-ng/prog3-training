/* Kapitel 08 · Serie S02: synchronized, wait/notify und Threads beenden
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Alle Ausgaben und Exceptions wurden mit javac/java geprüft. */
P3.serie({
  id: 'K08-S02',
  kapitel: 'K08',
  titel: 'synchronized, wait/notify und Beenden',
  beschreibung: 'Welches Objekt ein synchronized sperrt, warum verschiedene Sperrobjekte nichts schützen, das richtige Muster mit wait und notifyAll, fehlerhaften Code verbessern, interrupt und interrupted, threadsichere Collections und ein Gesamtbeispiel.',
  neu: true,
  minutenProFrage: 1.5,
  themen: [
    { id: 'sync', name: 'synchronized' },
    { id: 'wait', name: 'wait und notify' },
    { id: 'ende', name: 'Beenden und Collections' }
  ],
  fragen: [

    { id: 'K08-S02-F01', sec: 'sync', type: 'mc', wichtig: true, t: 'Was bewirkt synchronized?',
      prompt: 'Was garantiert `synchronized (obj) { … }`?',
      options: [
        'Der Block läuft schneller, weil er nicht unterbrochen wird',
        'Kein anderer Thread kann während des Blocks irgendeinen Code ausführen',
        'Nur ein Thread zur Zeit ist in Blöcken mit demselben `obj`',
        'Das Objekt `obj` kann danach nicht mehr verändert werden'
      ],
      answer: 2,
      explain: 'Das Sperrobjekt ist wie ein Toilettenschlüssel: Wer ihn hält, ist allein in **allen** Blöcken, die **dasselbe** Objekt nennen. Andere Threads, die anderen Code (ohne diese Sperre) ausführen, laufen ganz normal weiter. Mit Tempo hat `synchronized` nichts zu tun, eher im Gegenteil.' },

    { id: 'K08-S02-F02', sec: 'sync', type: 'match', wichtig: true, t: 'Wer wird gesperrt?',
      prompt: 'Ordne jeder Schreibweise das Objekt zu, das gesperrt wird.',
      pairs: [
        ['`synchronized (SPERRE) { … }`', 'das Objekt `SPERRE`'],
        ['`public synchronized void buchen()`', 'das Objekt, auf dem `buchen` aufgerufen wird (`this`)'],
        ['`public static synchronized void zaehle()`', 'das Class-Objekt der Klasse'],
        ['`synchronized (new Object()) { … }`', 'jedes Mal ein neues Objekt, also schützt es nichts']
      ],
      explain: 'Bei Methoden steht das Sperrobjekt nicht da, man muss es kennen: Instanzmethode → `this`, statische Methode → Class-Objekt. Ein `new Object()` im Block ist bei jedem Durchlauf ein **anderer** Schlüssel, und niemand muss je warten.' },

    { id: 'K08-S02-F03', sec: 'sync', type: 'mc', wichtig: true, t: 'Instanz und statisch',
      prompt: 'Eine Klasse hat `public synchronized void a()` und `public static synchronized void b()`. Können zwei Threads `a()` und `b()` gleichzeitig ausführen?',
      options: [
        'Nein, `synchronized` gilt für die ganze Klasse',
        'Ja, die beiden Methoden sperren verschiedene Objekte',
        'Nein, statische Methoden sperren auch `this`',
        'Nur wenn `a()` gleichzeitig auf zwei verschiedenen Objekten läuft'
      ],
      answer: 1,
      explain: '`a()` sperrt `this`, `b()` das **Class-Objekt**. Zwei verschiedene Schlüssel → sie blockieren sich nicht. Ändern beide dieselben Daten, ist das gefährlich: Dann braucht man ein **gemeinsames** Sperrobjekt.' },

    { id: 'K08-S02-F04', sec: 'sync', type: 'bug', wichtig: true, t: 'Jeder sein eigenes this',
      prompt: 'Zwei Threads werden mit `new Thread(new Zaehler())` gestartet, jeder mit einem **eigenen** Zaehler-Objekt, und beide gejoint. Trotz `synchronized` kommt oft weniger als 200000 heraus. Markiere die Zeile, die das verursacht.',
      code: `public class Zaehler implements Runnable {
    private static int gesamt = 0;

    public synchronized void erhoehe() {
        gesamt = gesamt + 1;
    }

    public void run() {
        for (int i = 0; i < 100_000; i++)
            erhoehe();
    }
}`,
      required: [4],
      extra: [2, 5],
      model: 'Zeile 4: Eine `synchronized`-Instanzmethode sperrt `this`. Jeder Thread hat aber sein **eigenes** Zaehler-Objekt, also sperrt jeder seinen eigenen Schlüssel, während beide dasselbe **statische** `gesamt` ändern. Lösung: `public static synchronized void erhoehe()` (sperrt das Class-Objekt, das es nur einmal gibt) oder ein gemeinsames `private static final Object SPERRE` mit `synchronized (SPERRE)`.',
      explain: 'Geprüft: zwei eigene Objekte → 193740, 198585 …; ein gemeinsames Objekt für beide Threads → immer 200000. Frage dich bei jedem `synchronized`: **Benutzen wirklich alle Threads dasselbe Objekt?**' },

    { id: 'K08-S02-F05', sec: 'sync', type: 'multi', t: 'Gute Regeln',
      prompt: 'Welche Regeln für `synchronized` sind sinnvoll? (Mehrere Antworten möglich)',
      options: [
        'Den Block so kurz wie möglich halten.',
        'Pro Block nur eine nicht unterbrechbare Aufgabe.',
        'Am besten die ganze `main`-Methode synchronisieren.',
        'Ein möglichst „kleines“ Sperrobjekt wählen, notfalls eine eigene Konstante.',
        'Für jede Stelle ein anderes Sperrobjekt nehmen, damit nichts blockiert.'
      ],
      answer: [0, 1, 3],
      explain: 'Solange ein Thread den Schlüssel hält, müssen alle anderen warten. Lange Blöcke machen das Programm also langsam, im Extremfall läuft nichts mehr parallel. Verschiedene Sperrobjekte für **dieselben Daten** heben den Schutz auf.' },

    { id: 'K08-S02-F06', sec: 'wait', type: 'mc', wichtig: true, t: 'wait ohne synchronized',
      prompt: 'Was passiert beim Aufruf von `warte()`?',
      code: `private final Object sperre = new Object();

public void warte() throws InterruptedException {
    sperre.wait();
}`,
      options: [
        'Compilerfehler: `wait` gibt es nur in Thread',
        'Der Thread schläft, bis jemand `notify()` aufruft',
        'Der Aufruf wird ignoriert, weil niemand wartet',
        'Eine `IllegalMonitorStateException` zur Laufzeit'
      ],
      answer: 3,
      explain: '`wait`, `notify` und `notifyAll` dürfen nur aufgerufen werden, wenn man die Sperre **genau dieses Objekts** hält, also in `synchronized (sperre)`. Sonst: `IllegalMonitorStateException` (geprüft). Kompilieren tut es, denn die Methoden stehen in `Object`.' },

    { id: 'K08-S02-F07', sec: 'wait', type: 'mc', wichtig: true, t: 'while statt if',
      prompt: 'Warum steht vor `wait()` eine `while`-Schleife und kein `if`?\n`while (!fertig) obj.wait();`',
      options: [
        'Weil `wait()` sonst sofort zurückkehrt',
        'Nach dem Aufwachen kann die Bedingung schon wieder falsch sein',
        'Weil `if` innerhalb von `synchronized` nicht erlaubt ist',
        'Damit der Thread regelmäßig selbst wieder nachschaut (aktives Warten)'
      ],
      answer: 1,
      explain: 'Zwischen dem Wecken und dem Moment, in dem der Thread wieder die Sperre bekommt, kann ein anderer Thread schneller gewesen sein und den Zustand wieder geändert haben. Mit `while` wird die Bedingung **nach jedem Aufwachen neu geprüft**. Aktives Warten ist das nicht: Der Thread schläft ja, bis er geweckt wird.' },

    { id: 'K08-S02-F08', sec: 'wait', type: 'mc', t: 't.wait()',
      prompt: 'Der Hauptthread führt `synchronized (t) { t.wait(); }` aus, wobei `t` ein anderer Thread ist. Wer wartet?',
      options: [
        'der Hauptthread',
        'der Thread `t`',
        'beide',
        'niemand, das wirft eine Exception'
      ],
      answer: 0,
      explain: '`wait()` legt **immer den aktuellen Thread** schlafen, also den, der die Zeile ausführt. `t` ist hier nur das Objekt, auf das gewartet wird. Einen anderen Thread schlafen legen geht nicht.' },

    { id: 'K08-S02-F09', sec: 'wait', type: 'fill', wichtig: true, t: 'Das richtige Muster',
      prompt: 'Ein Kunde wartet, bis ein Brot im Regal liegt. Ergänze das Muster.',
      code: `// Kunde                                 // Bäcker
[[0]] (REGAL) {                          synchronized (REGAL) {
    [[1]] (brote == 0)                       brote = brote + 1;
        REGAL.[[2]]();                        REGAL.[[3]]();
    brote = brote - 1;                   }
}`,
      blanks: [
        { options: ['static', 'synchronized', 'final', 'volatile'], answer: 1,
          why: '`wait` geht nur, wenn man die Sperre von REGAL hält, also in `synchronized (REGAL)`.' },
        { options: ['if', 'for', 'while', 'switch'], answer: 2,
          why: '`while`: Nach dem Aufwachen erneut prüfen, ob wirklich ein Brot da ist.' },
        { options: ['sleep', 'join', 'notify', 'wait'], answer: 3,
          why: '`REGAL.wait()` legt den Kunden schlafen und **gibt die Sperre frei**, damit der Bäcker in seinen Block kommt.' },
        { options: ['notifyAll', 'interrupt', 'wait', 'start'], answer: 0,
          why: '`notifyAll()` weckt alle, die auf REGAL warten. Danach prüfen sie ihre `while`-Bedingung neu.' }
      ],
      explain: 'Warten und Melden passieren auf **demselben** Objekt (REGAL), beide in einem `synchronized`-Block darauf.' },

    { id: 'K08-S02-F10', sec: 'wait', type: 'review', wichtig: true, t: 'Review: Kasse mit Wechselgeld',
      prompt: 'Mehrere Threads benutzen dieselbe Kasse: Einige warten mit verschiedenen Beträgen auf Wechselgeld, andere zahlen ein. Welche Befunde treffen zu?',
      code: `public class Kasse {
    private int wechselgeld = 0;

    public void warteAufGeld(int betrag) throws InterruptedException {
        if (wechselgeld < betrag)
            wait();
        wechselgeld -= betrag;
    }

    public void einzahlen(int betrag) {
        wechselgeld += betrag;
        notify();
    }
}`,
      findings: [
        { text: '`wait()` und `notify()` werden außerhalb von `synchronized` aufgerufen.', correct: true, why: 'Beide brauchen die Sperre von `this` → `IllegalMonitorStateException` (geprüft). Lösung: beide Methoden `synchronized` machen.' },
        { text: '`+=` und `-=` auf `wechselgeld` sind ungeschützt (Race Condition).', correct: true, why: 'Lesen–ändern–schreiben; ohne Sperre gehen Einzahlungen oder Entnahmen verloren.' },
        { text: 'Mit `if` wird nach dem Aufwachen nicht neu geprüft.', correct: true, why: 'Vielleicht reicht das Geld noch nicht, oder ein anderer hat es schon genommen. `while` statt `if`.' },
        { text: '`notify()` weckt nur einen Wartenden; besser `notifyAll()`.', correct: true, why: 'Wird einer geweckt, dem das Geld nicht reicht, schläft er weiter, während ein anderer, dem es reichen würde, nie geweckt wird.' },
        { text: '`wait()` muss `this.wait()` heißen, sonst kompiliert es nicht.', correct: false, why: 'Ohne Objekt ist automatisch `this` gemeint, das kompiliert. Der Fehler liegt woanders.' },
        { text: '`InterruptedException` darf hier nicht weitergereicht werden.', correct: false, why: 'Die Methode ist kein `run()`, also darf sie die checked Exception mit `throws` weitergeben.' }
      ],
      explain: 'Verbessert: `public synchronized void warteAufGeld(…) { while (wechselgeld < betrag) wait(); wechselgeld -= betrag; }` und `public synchronized void einzahlen(…) { wechselgeld += betrag; notifyAll(); }`. Geprüft: Ein Warter will 10, es kommen 4 → er schläft weiter; dann 8 → „10 entnommen, Rest 2“.' },

    { id: 'K08-S02-F11', sec: 'wait', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 2, minuten: 3, t: 'Aktives Warten',
      prompt: 'Ein Thread wartet so auf einen anderen:\n`while (!fertig) Thread.sleep(1000);`\nWarum ist das schlecht, und wie macht man es besser?',
      kernpunkte: [
        'Das ist **aktives Warten**: Der Thread wacht ständig auf und prüft umsonst (verschwendet Prozessorzeit) und reagiert bis zu einer Sekunde **zu spät**.',
        'Besser: in `synchronized (obj)` mit `while (!fertig) obj.wait();` warten; wer `fertig` setzt, ruft im selben Objekt `obj.notifyAll()` auf.'
      ],
      model: 'Aktives Warten kostet Rechenzeit und reagiert verspätet. Mit wait/notify schläft der Thread, bis er tatsächlich gebraucht wird, und wird sofort geweckt.',
      explain: 'Zwei Punkte, zwei Kernpunkte: das Problem benennen (mit beiden Nachteilen) und die Lösung mit Code-Idee.' },

    { id: 'K08-S02-F12', sec: 'ende', type: 'mc', wichtig: true, t: 'interrupt beim Schlafen',
      prompt: 'Thread `t` schläft gerade in `Thread.sleep(5000)`. Ein anderer Thread ruft `t.interrupt()` auf. Was passiert?',
      options: [
        '`t` wird sofort beendet, egal was er gerade tut',
        'Nur das Flag wird gesetzt, `t` schläft die 5 Sekunden zu Ende',
        'Nichts, `interrupt` wirkt nur auf rechnende Threads',
        'In `t` fliegt sofort eine `InterruptedException`'
      ],
      answer: 3,
      explain: 'Schläft oder wartet der Thread, endet das sofort mit einer `InterruptedException` (das Flag wird dabei **nicht** gesetzt, geprüft: `isInterrupted()` im catch → false). Rechnet der Thread gerade, wird nur das Flag gesetzt. Beendet wird er in keinem Fall automatisch: Er muss selbst reagieren, z. B. mit `return`.' },

    { id: 'K08-S02-F13', sec: 'ende', type: 'input', wichtig: true, t: 'interrupted zweimal',
      prompt: 'Was wird ausgegeben? (in einer Zeile)',
      code: `Thread.currentThread().interrupt();
System.out.print(Thread.interrupted() + " ");
System.out.print(Thread.interrupted() + " ");
Thread.currentThread().interrupt();
try {
    Thread.sleep(1000);
    System.out.print("geschlafen");
} catch (InterruptedException e) {
    System.out.print("unterbrochen");
}`,
      answers: ['true false unterbrochen'],
      explain: '`Thread.interrupted()` liefert das Flag und **setzt es zurück**: erst true, dann false. Danach wird das Flag erneut gesetzt; ein `sleep` mit gesetztem Flag endet **sofort** mit einer `InterruptedException`.' },

    { id: 'K08-S02-F14', sec: 'ende', type: 'mc', t: 'Warum nicht stop()?',
      prompt: 'Warum soll man einen Thread nicht mit `t.stop()` beenden?',
      options: [
        'Er kann nicht aufräumen, Daten bleiben halb geändert',
        'Weil `stop()` den ganzen Prozess und alle anderen Threads beendet',
        'Weil `stop()` nur für Threads funktioniert, die gerade schlafen',
        'Weil der Thread danach nicht mehr mit `join` abgewartet werden kann'
      ],
      answer: 0,
      explain: '`stop()` bricht den Thread an einer beliebigen Stelle ab, auch mitten in einem kritischen Abschnitt. Seit Java 20 wirft es nur noch eine `UnsupportedOperationException`. Der richtige Weg: `interrupt()`, und der Thread beendet sich selbst sauber.' },

    { id: 'K08-S02-F15', sec: 'ende', type: 'multi', t: 'Threadsichere Collections',
      prompt: 'Mehrere Threads fügen gleichzeitig Elemente ein. Welche Varianten sind threadsicher? (Mehrere Antworten möglich)',
      options: [
        '`new ArrayList<>()`',
        '`Collections.synchronizedList(new ArrayList<>())`',
        '`new HashMap<>()`',
        '`new ConcurrentHashMap<>()`',
        '`Collections.synchronizedSet(new HashSet<>())`'
      ],
      answer: [1, 3, 4],
      explain: 'Die normalen Klassen `ArrayList`, `HashMap`, `HashSet` sind nicht threadsicher; gleichzeitiges Einfügen kann Elemente verlieren oder Exceptions werfen. Die `Collections.synchronized…`-Hüllen und `ConcurrentHashMap` sind es.' },

    { id: 'K08-S02-F16', sec: 'wait', type: 'input', t: 'Gesamtbeispiel Bäckerei',
      prompt: 'Das Regal fasst **ein** Brot. Der Bäcker backt 3 Brote, der Kunde kauft 3. Der Kunde wird **zuerst** gestartet. Welche Ausgabe erscheint (jede Meldung in einer eigenen Zeile)?',
      code: `// Bäcker, 3x:                          // Kunde, 3x:
synchronized (REGAL) {                    synchronized (REGAL) {
    while (brote == 1) REGAL.wait();          while (brote == 0) REGAL.wait();
    brote = 1;                                brote = 0;
    print("Bäcker: Brot " + i + " gebacken"); print("Kunde: Brot " + i + " gekauft");
    REGAL.notifyAll();                        REGAL.notifyAll();
}                                         }

// main:
kunde.start(); baecker.start(); putzer.start();   // putzer schläft in einer Schleife
baecker.join(); kunde.join();
print("Laden schließt");
putzer.interrupt(); putzer.join();                // putzer: catch → "Putzer: Feierabend"
print("Ende");`,
      answers: ['Bäcker: Brot 1 gebacken\nKunde: Brot 1 gekauft\nBäcker: Brot 2 gebacken\nKunde: Brot 2 gekauft\nBäcker: Brot 3 gebacken\nKunde: Brot 3 gekauft\nLaden schließt\nPutzer: Feierabend\nEnde'],
      explain: 'Obwohl der Kunde zuerst startet, kann er nichts kaufen: `brote == 0`, er wartet. Ab dann wechseln sich beide strikt ab, weil das Regal nur ein Brot fasst. Die `join`s sorgen dafür, dass „Laden schließt“ erst nach dem 3. Kauf kommt. `interrupt` weckt den schlafenden Putzer mit einer Exception, er meldet sich ab, `join` wartet darauf, dann „Ende“. Geprüft: 5 Durchläufe, immer dieselbe Ausgabe.' }
  ]
});
