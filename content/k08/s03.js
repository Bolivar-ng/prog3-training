/* Kapitel 08 · Serie S03: Fallaufgabe Startschuss – auf ein Signal warten (Schritt für Schritt)
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Eigenes Beispiel. Alle Abläufe (verlorenes Signal, Fehlstart ohne Zurücksetzen, Lesen ohne join,
   Abbruch mit interrupt) wurden mit javac/java ausgeführt und geprüft. */
P3.serie({
  id: 'K08-S03',
  kapitel: 'K08',
  titel: 'Fallaufgabe: Startschuss – auf ein Signal warten',
  beschreibung: 'Schritt für Schritt: Läufer warten in eigenen Threads auf den Startschuss, die Startpistole weckt alle mit notifyAll, das Rennen wartet mit join auf die Zeiten. Dazu die typischen Fallen: verlorenes Signal, Fehlstart in Runde 2, Lesen ohne join, Deadlock in main, Abbruch mit interrupt.',
  neu: true,
  minutenProFrage: 2,
  themen: [
    { id: 'idee',   name: 'Die Idee' },
    { id: 'signal', name: 'Die Startpistole' },
    { id: 'lauf',   name: 'Läufer und Rennen' },
    { id: 'falle',  name: 'Fehler finden' }
  ],
  faelle: [{
    id: 'R',
    titel: 'Startschuss',
    text: 'Ein Rennen mit zwei Läufern A und B soll mehrmals hintereinander laufen. Wie im echten Sport gilt: Beide stehen bereit, die Startpistole knallt nach einer kurzen Pause, und **erst beim Knall** dürfen beide loslaufen. Jeder Läufer bekommt dann eine zufällige Zeit. Danach vergleicht das Rennen die Zeiten.\n\nDrei Klassen teilen sich die Arbeit: **Startpistole** (hält den Zustand „geschossen?“ und weckt die Wartenden), **Laeufer** (wartet in einem **eigenen Thread** auf den Schuss und bestimmt dann seine Zeit) und **Rennen** (main: bereit machen, schießen, auf die Zeiten warten, Sieger ausgeben).\n\nDer Code unten ist die **fertige, richtige Lösung**. Die Teilaufgaben bauen ihn Schritt für Schritt auf und zeigen, was ohne jedes einzelne Teil schiefgeht. JavaDoc ist hier zur Übersicht weggelassen.',
    code: `public class Startpistole {
    private boolean geschossen = false;

    public synchronized void warteAufSchuss() throws InterruptedException {
        while (!geschossen)
            wait();
    }

    public void schiessen() throws InterruptedException {
        Thread.sleep(500);                 // „Auf die Plätze, fertig …“
        synchronized (this) {
            geschossen = true;
            notifyAll();                   // alle Wartenden wecken
        }
    }

    public synchronized void zuruecksetzen() {
        geschossen = false;
    }
}

public class Laeufer {
    private static final Random ZUFALL = new Random();
    private final String name;
    private int zeit;
    private Thread thread;

    public Laeufer(String name) { this.name = name; }

    public void bereitMachen(Startpistole pistole) {
        zeit = 0;
        thread = new Thread(() -> {
            try {
                pistole.warteAufSchuss();
                zeit = 10 + ZUFALL.nextInt(5);
            } catch (InterruptedException e) {
                System.out.println(name + " gibt auf");
            }
        }, name);
        thread.start();
    }

    public int getZeit() throws InterruptedException {
        thread.join();                     // erst warten, bis gelaufen
        return zeit;
    }
}

// in Rennen, pro Runde:
pistole.zuruecksetzen();
a.bereitMachen(pistole);
b.bereitMachen(pistole);
pistole.schiessen();
int zeitA = a.getZeit();
int zeitB = b.getZeit();`
  }],
  fragen: [

    { id: 'K08-S03-F01', sec: 'idee', fall: 'R', type: 'mc', wichtig: true, t: 'R1 · Warum ein eigener Thread?',
      prompt: 'Warum wartet jeder Läufer in einem **eigenen** Thread und nicht einfach in main?',
      options: [
        'Weil `wait()` in main grundsätzlich verboten ist',
        'Damit die Zeiten der Läufer zufälliger werden',
        'Sonst schläft main und schießt nie',
        'Weil jeder Läufer seine eigene Startpistole mit eigenem Zustand braucht'
      ],
      answer: 2,
      explain: 'Würde `bereitMachen` direkt `pistole.warteAufSchuss()` aufrufen, legte sich **main** schlafen. Den Schuss soll aber genau main abgeben, und dazu kommt es nie: Das Programm hängt für immer (**Deadlock**). Darum wartet jeder Läufer in einem eigenen Strang, und main kann weitermachen und schießen.' },

    { id: 'K08-S03-F02', sec: 'idee', fall: 'R', type: 'order', wichtig: true, t: 'R2 · Ablauf einer Runde',
      prompt: 'Bringe den Ablauf einer Runde in die richtige Reihenfolge.',
      items: [
        'main setzt die Pistole zurück (`geschossen = false`)',
        'main startet die Läufer-Threads, beide legen sich mit `wait()` schlafen',
        'main wartet 500 ms und setzt dann `geschossen = true`',
        'main ruft `notifyAll()`, beide Läufer werden geweckt',
        'jeder Läufer prüft `while (!geschossen)`: jetzt false, er läuft los',
        'main holt mit `getZeit()` (also `join`) die Zeiten und vergleicht sie'
      ],
      explain: 'Das ist das Grundmuster „auf ein Signal warten“: **Zustand** zurücksetzen → Wartende starten → Zustand ändern und **alle wecken** → Wartende prüfen den Zustand neu → mit `join` auf das Ergebnis warten.' },

    { id: 'K08-S03-F03', sec: 'signal', fall: 'R', type: 'fill', wichtig: true, t: 'R3 · Auf den Schuss warten',
      prompt: 'Ergänze die Methode, in der ein Läufer auf den Schuss wartet.',
      code: `public [[0]] void warteAufSchuss() throws InterruptedException {
    [[1]] (!geschossen)
        [[2]]();
}`,
      blanks: [
        { options: ['static', 'final', 'synchronized', 'private'], answer: 2,
          why: '`wait()` darf man nur aufrufen, wenn man die Sperre des Objekts hält. Eine `synchronized`-Methode sperrt `this`, und `wait()` ohne Objekt meint ebenfalls `this` → passt.' },
        { options: ['while', 'if', 'for', 'do'], answer: 0,
          why: '`while`: Nach jedem Aufwachen wird neu geprüft. Und ist schon geschossen, wird **gar nicht** gewartet.' },
        { options: ['sleep', 'notify', 'join', 'wait'], answer: 3,
          why: '`wait()` legt den **aktuellen** Thread (den Läufer) schlafen und **gibt die Sperre frei**, damit main später in `schiessen` hineinkommt.' }
      ],
      explain: 'Drei Wörter, drei Regeln: in `synchronized`, mit `while`, und `wait()` auf dasselbe Objekt, auf dem später `notifyAll()` kommt.' },

    { id: 'K08-S03-F04', sec: 'signal', fall: 'R', type: 'fill', wichtig: true, t: 'R4 · Schießen',
      prompt: 'Ergänze die Methode, mit der main schießt.',
      code: `public void schiessen() throws InterruptedException {
    Thread.[[0]](500);
    synchronized ([[1]]) {
        geschossen = [[2]];
        [[3]]();
    }
}`,
      blanks: [
        { options: ['wait', 'sleep', 'join', 'yield'], answer: 1,
          why: '`sleep` ist die kurze Pause vor dem Knall. Hier wird auf niemanden gewartet, also kein `wait`.' },
        { options: ['geschossen', 'Thread.currentThread()', 'this', 'new Object()'], answer: 2,
          why: 'Es muss **dasselbe** Objekt sein, auf dem die Läufer warten. Deren Methode ist `synchronized` → `this`. `geschossen` ist ein `boolean` und gar kein Objekt; `new Object()` wäre jedes Mal ein anderer Schlüssel.' },
        { options: ['false', '!geschossen', 'null', 'true'], answer: 3,
          why: 'Erst den **Zustand** ändern, dann wecken. Sonst schlafen die Geweckten wegen `while (!geschossen)` gleich wieder ein.' },
        { options: ['notify', 'notifyAll', 'interrupt', 'wait'], answer: 1,
          why: 'Es warten **zwei** Läufer. `notify()` würde nur einen wecken, der andere schliefe für immer.' }
      ],
      explain: 'Reihenfolge im Block: **Zustand setzen, dann `notifyAll()`**. Beides im selben `synchronized`-Block auf dasselbe Objekt wie beim Warten.' },

    { id: 'K08-S03-F05', sec: 'signal', fall: 'R', type: 'mc', t: 'R5 · sleep außerhalb',
      prompt: 'Warum steht `Thread.sleep(500)` in `schiessen` **vor** dem `synchronized`-Block und nicht darin?',
      options: [
        '`sleep` innerhalb von `synchronized` wirft eine Exception',
        'Damit die Sperre nicht 500 ms lang unnötig blockiert ist',
        'Weil `sleep` die Sperre sonst freigeben würde',
        'Es ist egal, beide Varianten sind gleich gut'
      ],
      answer: 1,
      explain: 'Regel: `synchronized`-Blöcke **kurz** halten, nur das nicht Unterbrechbare hinein. `sleep` in `synchronized` ist erlaubt, gibt die Sperre aber **nicht** frei (anders als `wait`!). Ein Läufer, der etwas später `warteAufSchuss` betritt, müsste dann bis zu 500 ms vor der Tür stehen.' },

    { id: 'K08-S03-F06', sec: 'signal', fall: 'R', type: 'mc', wichtig: true, t: 'R6 · Das verlorene Signal',
      prompt: 'Jemand meint, das `boolean geschossen` sei überflüssig:\n`public synchronized void warteAufSchuss() … { wait(); }`\n`public synchronized void schiessen() { notifyAll(); }`\nWas kann passieren?',
      options: [
        'Nichts, `notifyAll()` weckt ja alle Läufer',
        'Eine `IllegalMonitorStateException`',
        'Die Läufer laufen schon los, bevor die Pistole überhaupt geknallt hat',
        'Ein zu später Läufer wartet ewig'
      ],
      answer: 3,
      explain: 'Ein `notifyAll()` weckt nur, wer **in diesem Moment** schon wartet. Kommt der Läufer-Thread zu spät (er ist ja nur gestartet, nicht sicher schon beim `wait()`), ist das Signal **verloren**, und er wartet für immer (geprüft: nach 1 s noch am Warten). Mit dem Zustand `geschossen` prüft er zuerst: Ist schon geschossen, wartet er gar nicht.' },

    { id: 'K08-S03-F07', sec: 'signal', fall: 'R', type: 'mc', wichtig: true, t: 'R7 · Ohne Zurücksetzen',
      prompt: 'In `Rennen` wird `pistole.zuruecksetzen()` vergessen. Runde 1 läuft korrekt. Was passiert in Runde 2?',
      options: [
        'Die Läufer laufen sofort los, noch vor dem Schuss',
        'Die Läufer warten ewig, weil kein neues Signal kommt',
        'Eine `IllegalThreadStateException` beim Start',
        'Runde 2 läuft genauso korrekt wie Runde 1'
      ],
      answer: 0,
      explain: '`geschossen` steht nach Runde 1 noch auf `true`. In Runde 2 ist `while (!geschossen)` sofort falsch, die Läufer warten **gar nicht** und laufen vor dem Knall: ein **Fehlstart** (geprüft: „A läuft“ erscheint vor „Peng!“). Ein Zustand, der ein Signal speichert, muss für die nächste Runde **zurückgesetzt** werden. Die Exception gibt es nicht: `bereitMachen` erzeugt jedes Mal ein **neues** Thread-Objekt.' },

    { id: 'K08-S03-F08', sec: 'lauf', fall: 'R', type: 'fill', wichtig: true, t: 'R8 · Läufer bereit machen',
      prompt: 'Ergänze `bereitMachen`, sodass der Läufer in einem eigenen Thread wartet und dann seine Zeit bestimmt.',
      code: `public void bereitMachen(Startpistole pistole) {
    zeit = 0;
    thread = new [[0]](() -> {
        try {
            pistole.[[1]]();
            zeit = 10 + ZUFALL.nextInt(5);
        } catch ([[2]] e) {
            System.out.println(name + " gibt auf");
        }
    }, name);
    thread.[[3]]();
}`,
      blanks: [
        { options: ['Runnable', 'Thread', 'Startpistole', 'Object'], answer: 1,
          why: 'Das Lambda ist das **Runnable**, es wird dem Konstruktor von `Thread` übergeben. Der zweite Parameter `name` gibt dem Thread einen Namen.' },
        { options: ['schiessen', 'warteAufSchuss', 'wait', 'zuruecksetzen'], answer: 1,
          why: 'Der Läufer wartet über die Methode der Pistole. Ein direktes `pistole.wait()` ginge hier nicht: Das Lambda hält die Sperre der Pistole nicht.' },
        { options: ['InterruptedException', 'Exception', 'IllegalStateException', 'RuntimeException'], answer: 0,
          why: '`warteAufSchuss` wirft die checked `InterruptedException`. Sie muss **im** Lambda gefangen werden, denn `run()` darf keine checked Exception werfen.' },
        { options: ['run', 'join', 'start', 'interrupt'], answer: 2,
          why: '`start()` erzeugt den neuen Strang. Mit `run()` würde main selbst warten → Deadlock wie in R1.' }
      ],
      explain: 'Das Gerüst ist immer gleich: `new Thread(lambda, name)`, im Lambda die Arbeit plus `try`/`catch (InterruptedException)`, danach `start()`.' },

    { id: 'K08-S03-F09', sec: 'lauf', fall: 'R', type: 'mc', wichtig: true, t: 'R9 · Zeit ohne join',
      prompt: '`getZeit()` wird ohne `join` geschrieben:\n`public int getZeit() { return zeit; }`\nWas liefert sie, wenn main sie direkt nach `schiessen()` aufruft?',
      options: [
        'immer die richtige Zeit, weil schon geschossen wurde',
        'eine `NullPointerException`, weil `zeit` noch fehlt',
        'oft 0, weil der Läufer noch nicht gelaufen ist',
        'eine `IllegalMonitorStateException`'
      ],
      answer: 2,
      explain: 'Nach `notifyAll()` sind die Läufer nur **geweckt**. Bis sie wieder drankommen, die Sperre bekommen und `zeit` setzen, ist main oft schon weiter (geprüft: 20 von 20 Mal wurde 0 gelesen). `thread.join()` wartet, bis der Läufer **fertig** ist. Erst dann ist die Zeit sicher da. `zeit` ist ein `int`, also nie `null`.' },

    { id: 'K08-S03-F10', sec: 'falle', type: 'bug', wichtig: true, t: 'Das Programm hängt',
      prompt: 'Mit dieser Version von `bereitMachen` erscheint nie „Peng!“, das Programm hängt. Markiere die Ursache.',
      code: `public void bereitMachen(Startpistole pistole) {
    zeit = 0;
    try {
        pistole.warteAufSchuss();
        zeit = 10 + ZUFALL.nextInt(5);
    } catch (InterruptedException e) {
        System.out.println(name + " gibt auf");
    }
}`,
      required: [4],
      extra: [3],
      model: 'Zeile 4: `warteAufSchuss()` wird **direkt im Hauptthread** aufgerufen. main legt sich schlafen und kommt nie zu `pistole.schiessen()`, das ihn wecken würde → Deadlock. Richtig: den Block in `new Thread(() -> { … }, name)` packen und mit `start()` starten.',
      explain: 'Faustregel: Wer wartet, darf nicht derselbe sein, der später das Signal gibt.' },

    { id: 'K08-S03-F11', sec: 'falle', type: 'review', wichtig: true, t: 'Review: Startpistole',
      prompt: 'Eine Kommilitonin hat die Startpistole so geschrieben. Mehrere Läufer warten gleichzeitig. Welche Befunde treffen zu?',
      code: `public class Startpistole {
    private boolean geschossen = false;
    private final Object sperre = new Object();

    public synchronized void warteAufSchuss() throws InterruptedException {
        if (!geschossen)
            wait();
    }

    public void schiessen() throws InterruptedException {
        Thread.sleep(500);
        synchronized (sperre) {
            geschossen = true;
            sperre.notify();
        }
    }
}`,
      findings: [
        { text: 'Gewartet wird auf `this`, geweckt auf `sperre`: zwei verschiedene Objekte.', correct: true, why: 'Ein `notify` auf `sperre` weckt niemanden, der auf `this` wartet. Beide Seiten müssen dasselbe Objekt benutzen.' },
        { text: '`sperre.notify()` weckt nur einen Läufer; es warten aber mehrere.', correct: true, why: 'Bei mehreren Wartenden `notifyAll()`.' },
        { text: '`if` statt `while`: nach dem Aufwachen wird nicht neu geprüft.', correct: true, why: 'Mit `while` wird die Bedingung nach jedem Aufwachen neu ausgewertet.' },
        { text: 'Es fehlt eine Methode, die `geschossen` für die nächste Runde zurücksetzt.', correct: true, why: 'Ohne Zurücksetzen gibt es in Runde 2 einen Fehlstart.' },
        { text: '`sperre.notify()` wirft eine `IllegalMonitorStateException`.', correct: false, why: 'Der Aufruf steht in `synchronized (sperre)`, die Sperre wird also gehalten. Das ist erlaubt.' },
        { text: '`Thread.sleep` darf in einer Methode mit `throws InterruptedException` nicht stehen.', correct: false, why: 'Doch: Die checked Exception wird mit `throws` weitergegeben. Nur `run()` darf das nicht.' }
      ],
      explain: 'Vier echte Fehler. Der schwerste ist der erste: Er kompiliert, wirft keine Exception, und trotzdem wacht nie jemand auf.' },

    { id: 'K08-S03-F12', sec: 'lauf', fall: 'R', type: 'multi', t: 'R12 · Mögliche Ausgaben',
      prompt: 'Die Läufer geben nach dem Aufwachen `"A läuft"` bzw. `"B läuft"` aus, `schiessen` gibt vor `notifyAll()` `"Peng!"` aus, main nach beiden `getZeit()` `"Ende"`. Welche Ausgaben (eine Zeile pro Meldung, hier mit / getrennt) sind möglich? (Mehrere Antworten möglich)',
      options: [
        'Peng! / A läuft / B läuft / Ende',
        'Peng! / B läuft / A läuft / Ende',
        'A läuft / Peng! / B läuft / Ende',
        'Peng! / A läuft / Ende / B läuft',
        'Peng! / Ende / A läuft / B läuft'
      ],
      answer: [0, 1],
      explain: 'Fest steht: Kein Läufer läuft vor „Peng!“ (er wartet ja darauf), und „Ende“ kommt erst nach beiden `join`s. **Nicht** fest steht, ob A oder B zuerst drankommt: Welcher Geweckte zuerst die Sperre bekommt, entscheidet die JVM. Darum sind genau die ersten beiden möglich.' },

    { id: 'K08-S03-F13', sec: 'lauf', fall: 'R', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 4, t: 'R13 · Warum das Muster funktioniert',
      prompt: 'Erkläre, warum `while (!geschossen) wait();` zusammen mit `geschossen = true; notifyAll();` dafür sorgt, dass **jeder** Läufer genau beim Schuss losläuft, egal ob er früh oder spät mit dem Warten anfängt.',
      kernpunkte: [
        'Ein **früher** Läufer findet `geschossen == false`, legt sich mit `wait()` schlafen und gibt dabei die Sperre frei.',
        'Beim Schuss wird **zuerst** der Zustand auf `true` gesetzt und **dann** `notifyAll()` aufgerufen: Alle Wartenden wachen auf, prüfen per `while` neu und laufen los.',
        'Ein **später** Läufer (erst nach dem Schuss beim Warten) findet `geschossen == true` und wartet gar nicht: Das Signal ist im Zustand gespeichert und geht nicht verloren.'
      ],
      model: 'Der boolesche Zustand speichert das Signal, `wait`/`notifyAll` sorgen nur fürs Schlafen und Wecken. Ohne Zustand ginge ein Signal an zu späte Läufer verloren, ohne `notifyAll` bliebe ein Läufer liegen.',
      explain: 'Volle Punkte: beide Fälle (früh, spät) und die Rolle des Zustands nennen.' },

    { id: 'K08-S03-F14', sec: 'lauf', fall: 'R', type: 'explain', kind: 'Code schreiben', minuten: 5, t: 'R14 · Rennen abbrechen',
      prompt: 'Ergänze in `Laeufer` eine Methode `aufgeben()`, mit der main einen Läufer, der noch auf den Schuss wartet, sauber beendet. Was gibt der Läufer dann aus, und was liefert danach `getZeit()`?',
      model: 'Die Methode ruft `thread.interrupt()` auf. Der Läufer wartet gerade in `wait()`, also wird sofort eine `InterruptedException` ausgelöst; das `catch` im Lambda gibt „A gibt auf“ aus, danach endet `run()`. `getZeit()` wartet mit `join` auf dieses Ende und liefert **0**, weil die Zeit nie gesetzt wurde (geprüft: „A gibt auf“, „B gibt auf“, Zeiten 0 0).',
      modelCode: `/**
 * bricht das Warten bzw. Laufen dieses Läufers ab
 */
public void aufgeben() {
    thread.interrupt();
}`,
      explain: 'Kein `stop()`: `interrupt()` bittet nur, der Läufer reagiert selbst in seinem `catch`. Weil er gerade wartet, kommt die Bitte sofort als Exception an.' },

    { id: 'K08-S03-F15', sec: 'idee', fall: 'R', type: 'match', t: 'R15 · Wo steckt welches Konzept?',
      prompt: 'Ordne jedem Konzept aus K08 die Stelle im Startschuss-Programm zu.',
      pairs: [
        ['eigener Thread je Läufer', '`new Thread(() -> …, name).start()` in `bereitMachen`'],
        ['gemeinsames Sperrobjekt', '`this` der Startpistole (synchronized-Methode und `synchronized (this)`)'],
        ['Zustand statt verlorenem Signal', '`private boolean geschossen`'],
        ['alle Wartenden wecken', '`notifyAll()` in `schiessen`'],
        ['auf das Ende warten', '`thread.join()` in `getZeit`'],
        ['sauber beenden', '`thread.interrupt()` + `catch (InterruptedException e)`']
      ],
      explain: 'Fast jedes Warte-Problem in Übungen und Klausur ist dieses Muster in neuer Verkleidung: ein Zustand, ein gemeinsames Sperrobjekt, `while`-`wait` auf der einen Seite, Zustand ändern + `notifyAll` auf der anderen, `join` für das Ergebnis.' }
  ]
});
