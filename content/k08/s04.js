/* Kapitel 08 · Serie S04: Fallaufgabe Anzeigetafel – richtig auf interrupt reagieren
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Eigenes Beispiel. Alle Abläufe wurden mit javac/java ausgeführt und geprüft
   (Uhr läuft weiter, Uhr rast, Flag im catch, Durchsage mit und ohne if, Anzeiger beendet). */
P3.serie({
  id: 'K08-S04',
  kapitel: 'K08',
  titel: 'Fallaufgabe: Anzeigetafel – richtig auf interrupt reagieren',
  beschreibung: 'Eine Bahnhofsuhr, eine verzögerte Durchsage und ein Fahrgastzähler: Wann hört ein Thread nach interrupt() wirklich auf? Wann ist es richtig, das Flag im catch wieder zu setzen, und wann ist es fatal? Dazu prüfen, dann benutzen mit synchronized.',
  neu: true,
  minutenProFrage: 2,
  themen: [
    { id: 'uhr',    name: 'Die Uhr stoppen' },
    { id: 'flag',   name: 'Das Flag weiterreichen' },
    { id: 'zaehl',  name: 'Zähler und Anzeiger' }
  ],
  faelle: [{
    id: 'A',
    titel: 'Anzeigetafel',
    text: 'Eine Anzeigetafel am Bahnsteig zeigt jede Sekunde die Uhrzeit. Nach 7 Sekunden soll eine Durchsage erscheinen, aber nur, wenn sie nicht vorher abgesagt wurde. main stoppt nach 5 Sekunden sowohl die Uhr als auch die Durchsage mit `interrupt()`.\n\nDer Code unten ist die **richtige** Lösung. Die Fragen zeigen, was mit kleinen Änderungen im `catch` passiert. Merke dir die Hilfsmethode `warten`: Sie fängt die InterruptedException und **setzt das Flag wieder**.',
    code: `public class Anzeigetafel {

    private static void uhrLaufenLassen() {
        while (true) {
            System.out.println(LocalTime.now().withNano(0));
            try {
                Thread.sleep(1000);
            } catch (InterruptedException e) {
                return;                                  // Bitte angekommen: aufhören
            }
        }
    }

    /**
     * wartet ms Millisekunden; eine Unterbrechung wird an den Aufrufer weitergereicht
     * @param ms Wartezeit in Millisekunden
     */
    public static void warten(int ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();          // Flag wiederherstellen
        }
    }

    private static Thread durchsageNach(int sekunden, String text) {
        Thread t = new Thread(() -> {
            warten(sekunden * 1000);
            if (!Thread.interrupted())
                System.out.println(text);
        });
        t.start();
        return t;
    }

    public static void main(String[] args) {
        Thread uhr = new Thread(() -> uhrLaufenLassen());
        uhr.start();
        Thread durchsage = durchsageNach(7, "Zug fällt aus");
        warten(5000);
        uhr.interrupt();
        durchsage.interrupt();
    }
}`
  }],
  fragen: [

    { id: 'K08-S04-F01', sec: 'uhr', fall: 'A', type: 'mc', wichtig: true, t: 'A1 · Nur printStackTrace',
      prompt: 'Im catch von `uhrLaufenLassen` steht statt `return;` nur `e.printStackTrace();`. Was passiert nach `uhr.interrupt()`?',
      options: [
        'Die Uhr hört sofort auf, die Exception beendet ja die Schleife',
        'Die Uhr hört nach der nächsten Ausgabe auf',
        'Stacktrace erscheint, die Uhr tickt danach ewig weiter',
        'Das Programm stürzt mit einer RuntimeException ab'
      ],
      answer: 2,
      explain: 'Die Exception wird **gefangen**, ausgegeben und danach geht die `while (true)`-Schleife einfach weiter. Die Bitte aufzuhören ist damit **verschluckt** (geprüft: der Thread lebt danach weiter). Ein catch, der nur ausgibt, ist die klassische Art, ein `interrupt()` zu ignorieren.' },

    { id: 'K08-S04-F02', sec: 'uhr', fall: 'A', type: 'mc', wichtig: true, t: 'A2 · Flag in der eigenen Schleife setzen',
      prompt: 'Jetzt steht im catch von `uhrLaufenLassen`:\n`Thread.currentThread().interrupt();`\nWas passiert nach `uhr.interrupt()`?',
      options: [
        'Die Uhr hört auf, weil das Flag jetzt gesetzt ist',
        'Die Uhr rast ohne Pause weiter und endet nie',
        'Die Uhr tickt weiter wie vorher, jede Sekunde',
        'Eine IllegalMonitorStateException'
      ],
      answer: 1,
      explain: 'Das Flag ist wieder gesetzt, die Schleife läuft weiter, und das **nächste `sleep` endet sofort** mit einer Exception, weil das Flag gesetzt ist. Im catch wird es wieder gesetzt, und so weiter. Die Uhr schläft nie mehr und gibt in Höchstgeschwindigkeit aus (geprüft: rund 200 000 Durchläufe in 0,3 s). Das Flag zu setzen hilft nur, wenn **jemand anderes** danach reagiert, nicht in der eigenen Endlosschleife.' },

    { id: 'K08-S04-F03', sec: 'uhr', fall: 'A', type: 'multi', wichtig: true, t: 'A3 · Welche Varianten stoppen die Uhr?',
      prompt: 'Welche Varianten beenden die Uhr nach `interrupt()` sauber? (Mehrere Antworten möglich)',
      options: [
        'im catch `return;`',
        'try um die ganze while-Schleife, catch dahinter',
        'im catch `break;` (die while-Schleife endet)',
        'im catch `e.printStackTrace();`',
        'im catch `Thread.currentThread().interrupt();`',
        'catch-Block leer lassen'
      ],
      answer: [0, 1, 2],
      explain: 'Entscheidend ist, dass die Schleife **verlassen** wird: mit `return`, mit `break` oder weil die Exception aus dem try **hinausspringt**, das um die ganze Schleife liegt (geprüft). Ausgeben, leer lassen oder das Flag wieder setzen lassen die Schleife weiterlaufen.' },

    { id: 'K08-S04-F04', sec: 'flag', fall: 'A', type: 'mc', t: 'A4 · Das Flag im catch',
      prompt: 'Ein Thread schläft in `Thread.sleep(5000)` und wird unterbrochen. Was liefert `Thread.currentThread().isInterrupted()` **im catch**?',
      options: [
        'true, das Flag wurde ja gesetzt',
        'Das hängt davon ab, wie lange er vor der Unterbrechung schon geschlafen hat',
        'Eine neue InterruptedException',
        'false: Die Nachricht steckt jetzt nur in der Exception'
      ],
      answer: 3,
      explain: 'Wird ein schlafender Thread unterbrochen, bekommt er die Exception, und das Flag ist danach **false** (geprüft). Darum muss man im catch entweder **aufhören** oder das Flag **selbst** wieder setzen, sonst ist die Bitte verloren.' },

    { id: 'K08-S04-F05', sec: 'flag', fall: 'A', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'A5 · Einmal richtig, einmal fatal',
      prompt: 'In `warten` steht im catch `Thread.currentThread().interrupt();`, und das ist richtig. In `uhrLaufenLassen` wäre genau dieselbe Zeile fatal. Erkläre den Unterschied.',
      kernpunkte: [
        'Im catch ist das Flag **false**: Die Information „unterbrochen“ steckt nur noch in der Exception.',
        '`warten` ist eine **Hilfsmethode ohne throws**. Nach dem catch ist sie **zu Ende**, und der **Aufrufer** kann über das wiederhergestellte Flag (`Thread.interrupted()`) noch reagieren → die Bitte wird **weitergereicht**.',
        'In `uhrLaufenLassen` läuft nach dem catch die **eigene Endlosschleife** weiter. Das nächste `sleep` endet sofort wieder → der Thread hört **nie** auf und rast ohne Pause. Dort muss der catch die Schleife **verlassen**.'
      ],
      model: 'Das Flag wiederherzustellen heißt „ich kümmere mich nicht selbst, ich gebe die Bitte weiter“. Das ist richtig, wenn danach jemand anderes nachschaut (der Aufrufer von warten), und falsch, wenn danach die eigene Schleife weiterläuft (die Uhr): Dann trifft die Bitte immer wieder den Thread selbst, ohne dass er reagiert.',
      explain: 'Volle Punkte: das Flag im catch, die Rolle des Aufrufers und die Endlosschleife ohne Pause.' },

    { id: 'K08-S04-F06', sec: 'flag', fall: 'A', type: 'mc', wichtig: true, t: 'A6 · Durchsage ohne if',
      prompt: 'In `durchsageNach` wird das `if (!Thread.interrupted())` weggelassen, es steht nur noch `System.out.println(text);` nach `warten(...)`. main unterbricht nach 5 Sekunden. Was passiert?',
      options: [
        'Die Durchsage erscheint nicht, warten hat ja abgebrochen',
        '„Zug fällt aus“ erscheint sofort nach 5 s statt nach 7 s',
        '„Zug fällt aus“ erscheint wie geplant nach 7 Sekunden',
        'Eine InterruptedException in main'
      ],
      answer: 1,
      explain: '`warten` fängt die Exception, kehrt **sofort** zurück, und die nächste Zeile gibt den Text aus. Die Durchsage kommt also nicht später, sondern **früher**, genau im Moment der Absage (geprüft: nach etwa 500 ms in der Testversion). Erst das `if` sorgt dafür, dass die Absage auch wirkt.' },

    { id: 'K08-S04-F07', sec: 'flag', fall: 'A', type: 'mc', t: 'A7 · warten ohne Flag',
      prompt: 'Jetzt bleibt das `if` stehen, aber in `warten` steht im catch nichts mehr (leer). Was passiert nach der Absage?',
      options: [
        'Keine Durchsage, das if prüft ja das Flag',
        'Eine NullPointerException',
        'Das Programm hängt in warten fest',
        'Die Durchsage erscheint trotzdem'
      ],
      answer: 3,
      explain: 'Der leere catch hat die Bitte **verschluckt**: Das Flag ist false. `Thread.interrupted()` liefert deshalb false, und das `if` lässt die Ausgabe durch (geprüft). Das `if` beim Aufrufer funktioniert also **nur zusammen** mit dem Wiederherstellen in `warten`.' },

    { id: 'K08-S04-F08', sec: 'flag', fall: 'A', type: 'fill', wichtig: true, t: 'A8 · Uhr mit try um die Schleife',
      prompt: 'Schreibe `uhrLaufenLassen` so um, dass das try **um die ganze Schleife** liegt. Ergänze die Lücken.',
      code: `private static void uhrLaufenLassen() {
    [[0]] {
        [[1]] (true) {
            System.out.println(LocalTime.now().withNano(0));
            Thread.[[2]](1000);
        }
    } [[3]] (InterruptedException e) {
        //nichts mehr zu tun: die Methode endet hier
    }
}`,
      blanks: [
        { options: ['try', 'synchronized', 'if', 'do'], answer: 0, why: 'Das try umschließt die ganze Schleife.' },
        { options: ['while', 'if', 'switch', 'for'], answer: 0, why: 'Die Endlosschleife der Uhr.' },
        { options: ['sleep', 'wait', 'join', 'interrupted'], answer: 0, why: 'Eine Sekunde Pause; `wait` bräuchte synchronized und ein notify.' },
        { options: ['catch', 'finally', 'throws', 'else'], answer: 0, why: 'Die InterruptedException springt **aus der Schleife heraus** hierher, danach ist die Methode zu Ende.' }
      ],
      explain: 'Hier darf der catch sogar leer sein: Die Schleife liegt **im** try, und die Exception verlässt sie automatisch. Ein leerer catch ist nur dann falsch, wenn danach weitergearbeitet wird.' },

    { id: 'K08-S04-F09', sec: 'zaehl', type: 'mc', wichtig: true, t: 'Fahrgastzähler ohne Sperre',
      prompt: 'Ein Thread zählt ununterbrochen Fahrgäste (`zahl[0]++`), ein zweiter zeigt den Stand an, aber nur, solange er unter 10 000 liegt. Beide laufen ohne `synchronized`. Was kann passieren?',
      code: `int[] zahl = {5};
Thread zaehler = new Thread(() -> {
    while (!Thread.interrupted())
        zahl[0]++;
});
Thread anzeiger = new Thread(() -> {
    while (!Thread.interrupted()) {
        if (zahl[0] < 10_000) {
            warten(10);
            System.out.println("Fahrgäste: " + zahl[0]);
        }
    }
});`,
      options: [
        'Nur Werte unter 10 000 erscheinen, so steht es im if',
        'Eine ConcurrentModificationException',
        'Ein Wert weit über 10 000 erscheint',
        'Gar nichts, der Anzeiger kommt nie dran'
      ],
      answer: 2,
      explain: 'Das ist **prüfen, dann benutzen**: Der Anzeiger prüft (zum Beispiel 9 000 < 10 000), wartet dann 10 ms, und in der Zeit zählt der andere Thread auf Millionen hoch. Ausgegeben wird der **neue** Wert (geprüft). Die Prüfung von vorhin gilt beim Ausgeben nicht mehr.' },

    { id: 'K08-S04-F10', sec: 'zaehl', type: 'mc', t: 'Mit synchronized',
      prompt: 'Jetzt stehen `zahl[0]++` und der ganze if-Block (prüfen, warten, ausgeben) jeweils in `synchronized (zahl) { … }`. Welche Aussage stimmt?',
      options: [
        'Ausgabe sicher unter 10 000, aber der Zähler steht in den 10 ms still',
        'Das bringt nichts, weil zahl ein Array ist und Arrays als Sperrobjekt nicht taugen',
        'Ausgabe sicher unter 10 000, und beide laufen weiter gleichzeitig',
        'Compilerfehler: synchronized braucht this'
      ],
      answer: 0,
      explain: 'Prüfen und Ausgeben sind jetzt ohne Unterbrechung. Aber `sleep` (in warten) gibt die Sperre **nicht** frei, anders als `wait`: Solange der Anzeiger seine 10 ms wartet, kommt der Zähler nicht in seinen Block. Das ist der Preis für die Sicherheit. Ein Array ist ein Objekt und kann deshalb Sperrobjekt sein.' },

    { id: 'K08-S04-F11', sec: 'zaehl', type: 'multi', t: 'Warum ein Array?',
      prompt: 'Warum steht im Beispiel `int[] zahl = {5};` statt einfach `int zahl = 5;`? (Mehrere Antworten möglich)',
      options: [
        'Lambdas dürfen lokale Variablen nur benutzen, wenn sie effectively final sind; `zahl++` ginge nicht.',
        'Beim Array bleibt der Verweis gleich, nur der Inhalt `zahl[0]` ändert sich.',
        'Ein Array ist ein Objekt und kann als Sperrobjekt für synchronized dienen, ein int nicht.',
        'Arrays sind automatisch threadsicher.',
        'int-Variablen gibt es in Threads nicht.'
      ],
      answer: [0, 1, 2],
      explain: 'Der Array-Trick (oder ein AtomicInteger) umgeht die effectively-final-Regel. Threadsicher wird dadurch aber **nichts**: Das erledigt erst `synchronized`.' },

    { id: 'K08-S04-F12', sec: 'zaehl', type: 'mc', wichtig: true, t: 'Der Anzeiger soll aufhören',
      prompt: 'Der Anzeiger läuft mit `while (!Thread.interrupted())` und steckt fast immer in `warten(10)`, wenn main ihn unterbricht. Warum hört er trotzdem auf?',
      options: [
        'Weil Thread.interrupted() auch bereits gefangene Exceptions anderer Methoden mitzählt',
        'Weil warten die Exception nach main weiterwirft',
        'Weil warten das Flag wiederherstellt, die while-Bedingung sieht es',
        'Er hört nicht auf, er läuft ewig weiter'
      ],
      answer: 2,
      explain: 'Das ist das Zusammenspiel von vorhin: `warten` fängt die Exception, setzt das Flag wieder, kehrt zurück, und die `while`-Bedingung sieht das Flag → Ende (geprüft). Mit einem leeren catch in `warten` lief der Anzeiger in der Testversion einfach weiter.' }
  ]
});
