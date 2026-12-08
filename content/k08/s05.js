/* Kapitel 08 · Serie S05: Fallaufgabe Kaffeeautomat – Threads, Warten auf Vorrat, Abbrechen, Rückmeldung
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Eigenes Beispiel. Mit javac/java geprüft: Bestellungen warten (WAITING) bei leerem Behälter,
   Auffüllen weckt alle, interrupt beendet alle und meldet „fertig“, mit return statt break keine Meldung,
   ohne setDaemon endet das Programm nicht. */
P3.serie({
  id: 'K08-S05',
  kapitel: 'K08',
  titel: 'Fallaufgabe: Kaffeeautomat – warten, abbrechen, Bescheid geben',
  beschreibung: 'Mehrere Bestellungen laufen nebenläufig und teilen sich einen Bohnenbehälter. Ist er leer, warten sie mit wait und werden beim Auffüllen mit notifyAll geweckt. Ein Knopf bricht alle ab, jede Bestellung meldet ihr Ende über ein Runnable, und eine Uhr läuft als Hintergrund-Thread.',
  neu: true,
  minutenProFrage: 2,
  themen: [
    { id: 'start',  name: 'Nebenläufig starten' },
    { id: 'warten', name: 'Auf Bohnen warten' },
    { id: 'ende',   name: 'Abbrechen und Bescheid geben' },
    { id: 'review', name: 'Code-Review' }
  ],
  faelle: [{
    id: 'K',
    titel: 'Kaffeeautomat',
    text: 'Ein Kaffeeautomat nimmt Bestellungen an (eine Bestellung = mehrere Tassen). Jede Bestellung wird in einem **eigenen Thread** zubereitet, damit der Automat weiter Knöpfe annehmen kann. Alle Bestellungen nehmen ihre Bohnen aus **einem gemeinsamen Bohnenbehälter**: 10 Einheiten pro Tasse. Ist zu wenig drin, **wartet** die Bestellung, bis jemand auffüllt. Der Knopf „Alle abbrechen“ stoppt alle laufenden Bestellungen. Ist eine Bestellung fertig oder abgebrochen, verschwindet sie aus der Anzeige. Die Bestellung selbst kennt die Anzeige aber nicht.\n\nDer Code unten ist die **richtige** Lösung (JavaDoc gekürzt). In der Anzeige-Klasse läuft außerdem eine Uhr als eigener Thread.',
    code: `public class Bohnenbehaelter {
    private int fuellstand = 100;

    public synchronized int getFuellstand() { return fuellstand; }

    public synchronized void entnehmen(int menge) throws ZuWenigBohnenException {
        if (menge > fuellstand)
            throw new ZuWenigBohnenException();
        fuellstand -= menge;
    }

    public synchronized void auffuellen(int menge) {
        if (menge > 0) {
            fuellstand += menge;
            notifyAll();                        // wartende Bestellungen wecken
        }
    }
}

public class Bestellung {
    private static final int PRO_TASSE = 10;
    private final Bohnenbehaelter behaelter;
    // Konstruktor …

    /**
     * bereitet anzahl Tassen zu; fehlen Bohnen, wird gewartet
     * @param anzahl Anzahl der Tassen
     * @param amEnde wird ausgeführt, wenn die Bestellung fertig ist oder abgebrochen wurde
     */
    public void zubereiten(int anzahl, Runnable amEnde) {
        for (int i = 1; i <= anzahl; i++) {
            if (Thread.interrupted())
                break;
            try {
                synchronized (behaelter) {
                    while (behaelter.getFuellstand() < PRO_TASSE)
                        behaelter.wait();
                    behaelter.entnehmen(PRO_TASSE);
                }
                Thread.sleep(2000);             // Kaffee läuft durch
            } catch (ZuWenigBohnenException e) {
                //kann nicht auftreten: Prüfen und Entnehmen im selben synchronized-Block
            } catch (InterruptedException e) {
                break;
            }
        }
        amEnde.run();
    }
}

public class Automat {
    private final List<Thread> laufende = new ArrayList<>();
    private Anzeige anzeige;  // …

    public void neueBestellung(int tassen) {
        Bestellung b = new Bestellung(behaelter);
        anzeige.eintragen(b);
        Thread t = new Thread(() -> b.zubereiten(tassen, () -> anzeige.entfernen(b)));
        laufende.add(t);
        t.start();
    }

    public void alleAbbrechen() {
        for (Thread t : laufende)
            t.interrupt();
        laufende.clear();
    }
}

// in der Anzeige-Klasse:
Thread uhr = new Thread(() -> {
    while (true) {
        uhrzeitAnzeigen(LocalTime.now());
        try { Thread.sleep(1000); } catch (InterruptedException e) { return; }
    }
});
uhr.setDaemon(true);
uhr.start();`
  }],
  fragen: [

    { id: 'K08-S05-F01', sec: 'start', fall: 'K', type: 'mc', wichtig: true, t: 'K1 · Ohne eigenen Thread',
      prompt: '`neueBestellung` würde `b.zubereiten(tassen, …)` **direkt** aufrufen, ohne neuen Thread. Was merkt man am Automaten?',
      options: [
        'Nichts, die Tassen kommen genauso schnell',
        'Er reagiert erst wieder, wenn die Bestellung fertig ist',
        'Eine IllegalThreadStateException',
        'Alle Bestellungen laufen trotzdem parallel, weil zubereiten sleep benutzt'
      ],
      answer: 1,
      explain: 'Dann bereitet der Thread, der den Knopf verarbeitet, den Kaffee selbst zu, Tasse für Tasse mit `sleep`. Solange ist er beschäftigt: kein anderer Knopf, keine Anzeige, und wartet er auf Bohnen, hängt der ganze Automat. Darum: eigener Thread pro Bestellung.' },

    { id: 'K08-S05-F02', sec: 'start', fall: 'K', type: 'bug', wichtig: true, t: 'K2 · Zweimal zubereitet',
      prompt: 'In dieser Version wird jede Bestellung **doppelt** zubereitet, und der Automat ist eine Weile blockiert. Markiere die Ursache.',
      code: `public void neueBestellung(int tassen) {
    Bestellung b = new Bestellung(behaelter);
    b.zubereiten(tassen, () -> anzeige.entfernen(b));
    anzeige.eintragen(b);
    Thread t = new Thread(() -> b.zubereiten(tassen, () -> anzeige.entfernen(b)));
    laufende.add(t);
    t.start();
}`,
      required: [3],
      extra: [4],
      model: 'Zeile 3: Der alte, direkte Aufruf ist stehen geblieben. Er läuft im aufrufenden Thread (blockiert ihn), danach startet der neue Thread die Zubereitung ein zweites Mal. Wer eine Arbeit in einen Thread verschiebt, muss den direkten Aufruf **entfernen**.',
      explain: 'Typischer Fehler beim Umbauen: Die neue Zeile kommt dazu, die alte bleibt stehen. Achte außerdem auf die Reihenfolge: erst in die Anzeige eintragen, dann starten.' },

    { id: 'K08-S05-F03', sec: 'warten', fall: 'K', type: 'mc', wichtig: true, t: 'K3 · So nicht warten',
      prompt: 'Eine erste Version wartete so auf Bohnen. Was ist das Problem?',
      code: `while (behaelter.getFuellstand() < PRO_TASSE) {
    anzeige.zeigeMeldung("bitte Bohnen nachfüllen");
}
behaelter.entnehmen(PRO_TASSE);`,
      options: [
        'Das ist aktives Warten: Prozessor dauernd beschäftigt, ohne Fortschritt',
        'Die Schleife wird nie betreten',
        'getFuellstand darf man grundsätzlich nicht in einer while-Bedingung aufrufen',
        'Kein Problem, die Meldung hilft ja dem Kunden'
      ],
      answer: 0,
      explain: 'Die Schleife fragt ununterbrochen nach und zeichnet dabei immer wieder dieselbe Meldung: **aktives Warten**. Außerdem prüft und entnimmt sie ohne Sperre (prüfen, dann benutzen). Besser: im synchronized-Block mit `wait()` schlafen, bis `auffuellen` weckt.' },

    { id: 'K08-S05-F04', sec: 'warten', fall: 'K', type: 'fill', wichtig: true, t: 'K4 · Warten auf Bohnen',
      prompt: 'Ergänze den Block, mit dem eine Bestellung auf genug Bohnen wartet und dann entnimmt.',
      code: `[[0]] (behaelter) {
    [[1]] (behaelter.getFuellstand() < PRO_TASSE)
        behaelter.[[2]]();
    behaelter.[[3]](PRO_TASSE);
}`,
      blanks: [
        { options: ['synchronized', 'static', 'final', 'try'], answer: 0, why: '`wait()` geht nur, wenn man die Sperre **dieses** Behälters hält.' },
        { options: ['while', 'if', 'for', 'switch'], answer: 0, why: 'Nach dem Aufwachen neu prüfen: Vielleicht hat eine andere Bestellung die Bohnen schon genommen.' },
        { options: ['wait', 'sleep', 'notifyAll', 'join'], answer: 0, why: 'Schlafen **und die Sperre freigeben**, damit `auffuellen` hineinkommt.' },
        { options: ['entnehmen', 'auffuellen', 'getFuellstand', 'notify'], answer: 0, why: 'Erst nach erfolgreichem Warten entnehmen, noch **im selben** Block.' }
      ],
      explain: 'Das Sperrobjekt ist der **Behälter**: Darauf wird gewartet, und `auffuellen` (eine synchronized-Methode, also Sperre `this` = derselbe Behälter) weckt.' },

    { id: 'K08-S05-F05', sec: 'warten', fall: 'K', type: 'mc', wichtig: true, t: 'K5 · Entnehmen im Block',
      prompt: 'Warum steht `behaelter.entnehmen(PRO_TASSE)` **innerhalb** des synchronized-Blocks und nicht erst danach?',
      options: [
        'Weil entnehmen sonst nicht kompiliert',
        'Weil wait() danach die Sperre nicht mehr an den Behälter zurückgeben würde',
        'Wegen der Lesbarkeit, technisch ist es egal',
        'Sonst kann zwischen Prüfen und Entnehmen ein anderer zugreifen'
      ],
      answer: 3,
      explain: 'Prüfen (`getFuellstand() < PRO_TASSE` ist falsch) und Benutzen (`entnehmen`) müssen **ohne Unterbrechung** passieren. Läge das Entnehmen außerhalb, könnte eine andere Bestellung in der Lücke die letzten Bohnen nehmen, dann käme die ZuWenigBohnenException doch. Nur so stimmt der Kommentar „kann nicht auftreten“.' },

    { id: 'K08-S05-F06', sec: 'warten', fall: 'K', type: 'mc', wichtig: true, t: 'K6 · Wo wird geweckt?',
      prompt: 'Wo gehört das `notifyAll()` hin?',
      options: [
        'In Bestellung.zubereiten, direkt nach dem wait()',
        'In Bohnenbehaelter.auffuellen, nach dem Erhöhen',
        'In Automat.neueBestellung, nach t.start()',
        'Nirgends, wait() wacht von selbst auf'
      ],
      answer: 1,
      explain: 'Wecken muss, **wer den Zustand ändert**, auf den gewartet wird: also das Auffüllen. Steht es im Behälter selbst, passiert es **immer**, egal wer auffüllt. Würde man es beim Aufrufer von `auffuellen` schreiben, müsste jeder daran denken.' },

    { id: 'K08-S05-F07', sec: 'warten', fall: 'K', type: 'mc', t: 'K7 · notify oder notifyAll',
      prompt: 'Drei Bestellungen warten auf Bohnen, dann wird viel nachgefüllt. Was passiert mit `notify()` statt `notifyAll()`?',
      options: [
        'Nur eine wird geweckt, zwei schlafen trotz Bohnen weiter',
        'Es macht keinen Unterschied',
        'Alle drei werden geweckt, nur in einer anderen, zufälligen Reihenfolge',
        'notify() wirft eine Exception, wenn mehrere warten'
      ],
      answer: 0,
      explain: '`notify()` weckt **einen** beliebigen Wartenden. Die anderen merken nichts vom Nachfüllen und warten, bis zufällig wieder jemand auffüllt. Geprüft mit notifyAll: Nach dem Auffüllen arbeiten alle drei weiter.' },

    { id: 'K08-S05-F08', sec: 'warten', fall: 'K', type: 'mc', t: 'K8 · sleep außerhalb',
      prompt: 'Warum steht `Thread.sleep(2000)` (Kaffee läuft durch) **hinter** dem synchronized-Block?',
      options: [
        'Weil sleep innerhalb eines synchronized-Blocks vom Compiler verboten wird',
        'Weil sleep die Sperre sonst freigeben würde',
        'Weil sleep die Sperre behält und alle anderen blockieren würde',
        'Damit die Uhr richtig geht'
      ],
      answer: 2,
      explain: 'Anders als `wait()` gibt `sleep()` die Sperre **nicht** frei. Stünde es im Block, könnte während des Durchlaufens keine andere Bestellung Bohnen nehmen und nicht einmal jemand auffüllen. Regel: synchronized-Blöcke so kurz wie möglich.' },

    { id: 'K08-S05-F09', sec: 'ende', fall: 'K', type: 'fill', wichtig: true, t: 'K9 · Alle abbrechen',
      prompt: 'Ergänze `alleAbbrechen`.',
      code: `public void alleAbbrechen() {
    for (Thread t : [[0]])
        t.[[1]]();
    laufende.[[2]]();
}`,
      blanks: [
        { options: ['laufende', 'this', 'Thread.currentThread()', 'behaelter'], answer: 0, why: 'Die Liste, in die `neueBestellung` jeden gestarteten Thread eingetragen hat. Ohne Liste käme man an die Threads nicht mehr heran.' },
        { options: ['interrupt', 'stop', 'join', 'wait'], answer: 0, why: '`interrupt()` bittet um Abbruch; `stop()` ist verboten, `join()` würde nur warten.' },
        { options: ['clear', 'remove', 'notifyAll', 'interrupt'], answer: 0, why: 'Die abgebrochenen Threads braucht niemand mehr: Liste leeren, sonst wächst sie mit jeder Bestellung.' }
      ],
      explain: '`interrupt()` beendet nichts selbst. Es wirkt nur, weil `zubereiten` reagiert: Exception in `sleep`/`wait` → `break`, bzw. `Thread.interrupted()` am Schleifenanfang.' },

    { id: 'K08-S05-F10', sec: 'ende', fall: 'K', type: 'mc', wichtig: true, t: 'K10 · return statt break',
      prompt: 'Im `catch (InterruptedException e)` von `zubereiten` steht `return;` statt `break;`. Was passiert bei „Alle abbrechen“?',
      options: [
        'Nichts anderes, beides beendet die Methode gleich',
        'Die Bestellungen laufen weiter',
        'amEnde wird doppelt ausgeführt, einmal im catch und einmal am Ende',
        'Sie hören auf, verschwinden aber nicht aus der Anzeige'
      ],
      answer: 3,
      explain: '`return` verlässt die **ganze Methode** sofort, die Zeile `amEnde.run()` am Ende wird übersprungen (geprüft: keine Fertig-Meldung). `break` verlässt nur die Schleife, danach läuft `amEnde.run()`. So kommen **beide** Wege (fertig und abgebrochen) am selben Ende an.' },

    { id: 'K08-S05-F11', sec: 'ende', fall: 'K', type: 'multi', t: 'K11 · Warum ein Runnable?',
      prompt: '`zubereiten` bekommt ein `Runnable amEnde`, statt selbst `anzeige.entfernen(this)` aufzurufen. Welche Aussagen stimmen? (Mehrere Antworten möglich)',
      options: [
        'Bestellung braucht keine Abhängigkeit zur Anzeige und ist anderswo wiederverwendbar.',
        'Runnable passt, weil der Auftrag nichts bekommt und nichts zurückgibt.',
        'Was am Ende passiert, entscheidet der Aufrufer (hier der Automat).',
        'Ein Runnable wird automatisch in einem neuen Thread ausgeführt.',
        'Ohne Runnable könnte zubereiten nicht in einem Thread laufen.'
      ],
      answer: [0, 1, 2],
      explain: '`amEnde.run()` ist ein **normaler Methodenaufruf** im Bestellungs-Thread, kein neuer Thread (das macht nur `new Thread(…).start()`). Das Runnable ist hier einfach ein „Auftrag zum Mitnehmen“, damit Bestellung die Oberfläche nicht kennen muss.' },

    { id: 'K08-S05-F12', sec: 'ende', fall: 'K', type: 'mc', wichtig: true, t: 'K12 · Die Uhr ohne Daemon',
      prompt: 'In der Anzeige wird `uhr.setDaemon(true);` vergessen. Was passiert beim Schließen des Fensters?',
      options: [
        'Das Programm endet nicht, der Uhr-Thread läuft unsichtbar weiter',
        'Die Uhr bleibt stehen, das Programm endet normal',
        'Eine InterruptedException in der Uhr',
        'setDaemon ist nur für die richtige Anzeige der Uhrzeit nötig, nicht fürs Beenden'
      ],
      answer: 0,
      explain: 'Ein Programm endet erst, wenn sein letzter **normaler** Thread fertig ist. Die Uhr läuft in `while (true)` und ist nie fertig (geprüft: Programm nach 4 s noch nicht beendet). Ein **Daemon**-Thread zählt nicht mit. Alternative: die Uhr merken und beim Schließen `interrupt()` schicken. `setDaemon` muss **vor** `start()` stehen.' },

    { id: 'K08-S05-F13', sec: 'ende', fall: 'K', type: 'mc', t: 'K13 · Ist die ArrayList hier sicher?',
      prompt: '`laufende` ist eine normale `ArrayList`. `neueBestellung` und `alleAbbrechen` werden nur über Knöpfe aufgerufen. Ist das sicher?',
      options: [
        'Nein, ArrayList ist nie threadsicher, also immer synchronizedList nehmen',
        'Nur, wenn die Liste final ist',
        'Ja: Nur der Knopf-Thread greift darauf zu, es gibt keinen zweiten',
        'Nein, die Bestellungs-Threads ändern die Liste ja mit'
      ],
      answer: 2,
      explain: 'Gefährlich wird eine nicht threadsichere Collection erst, wenn **mehrere Threads gleichzeitig** darauf zugreifen. Die Bestellungs-Threads fassen `laufende` nicht an. Würden sie sich am Ende selbst aus der Liste entfernen, bräuchte man `Collections.synchronizedList`.' },

    { id: 'K08-S05-F14', sec: 'review', type: 'review', wichtig: true, t: 'Review: ein anderer Automat',
      prompt: 'Eine Kommilitonin hat den Automaten so gebaut. Welche Befunde treffen zu?',
      code: `public class Bohnenbehaelter {
    private int fuellstand = 100;
    public int getFuellstand() { return fuellstand; }
    public void entnehmen(int menge) { fuellstand -= menge; }
    public synchronized void auffuellen(int menge) { fuellstand += menge; notify(); }
}

public void zubereiten(int anzahl, Runnable amEnde) {
    for (int i = 1; i <= anzahl; i++) {
        try {
            synchronized (behaelter) {
                if (behaelter.getFuellstand() < PRO_TASSE)
                    behaelter.wait();
            }
            behaelter.entnehmen(PRO_TASSE);
            Thread.sleep(2000);
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
    amEnde.run();
}`,
      findings: [
        { text: 'Der catch gibt nur aus: Nach „Alle abbrechen“ läuft die Bestellung weiter.', correct: true, why: 'Die Bitte wird verschluckt, die for-Schleife macht weiter. Richtig: `break`.' },
        { text: '`entnehmen` steht außerhalb des synchronized-Blocks: Zwischen Prüfen und Entnehmen kann ein anderer die Bohnen nehmen.', correct: true, why: 'Prüfen, dann benutzen ohne Schutz. Der Füllstand kann sogar negativ werden, weil entnehmen nicht mehr prüft.' },
        { text: '`if` statt `while`: nach dem Aufwachen wird nicht neu geprüft.', correct: true, why: 'Eine andere Bestellung kann schneller gewesen sein.' },
        { text: '`notify()` weckt nur eine von mehreren wartenden Bestellungen.', correct: true, why: 'Bei mehreren Wartenden `notifyAll()`.' },
        { text: '`fuellstand -= menge` in entnehmen ist ungeschützt (Race Condition).', correct: true, why: 'Lesen–ändern–schreiben ohne synchronized; zwei Bestellungen gleichzeitig → eine Entnahme geht verloren.' },
        { text: '`behaelter.wait()` wirft eine IllegalMonitorStateException.', correct: false, why: 'Es steht in `synchronized (behaelter)`, die Sperre wird gehalten. Das ist erlaubt.' },
        { text: '`notify()` in auffuellen wirft eine IllegalMonitorStateException.', correct: false, why: '`auffuellen` ist `synchronized`, sperrt also `this` = den Behälter. Erlaubt.' }
      ],
      explain: 'Fünf echte Fehler, und keiner davon fällt beim Kompilieren auf. Prüfschema für jeden Thread-Code: Wird geschützt, was gemeinsam benutzt wird? Wird mit while gewartet? Wird alle geweckt? Reagiert der catch auf die Unterbrechung?' },

    { id: 'K08-S05-F15', sec: 'review', fall: 'K', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'K15 · Ablauf nach dem Abbrechen',
      prompt: 'Eine Bestellung wartet gerade in `behaelter.wait()` auf Bohnen, eine zweite läuft gerade in `Thread.sleep(2000)`. Jemand drückt „Alle abbrechen“. Beschreibe für **beide**, was bis zum Verschwinden aus der Anzeige passiert.',
      kernpunkte: [
        '`alleAbbrechen` ruft für beide Threads `interrupt()` auf. Weil **beide gerade schlafen/warten**, bekommen beide sofort eine **InterruptedException** (das Flag bleibt false).',
        'Die wartende Bestellung verlässt dabei `wait()` und den synchronized-Block (die Sperre wird wieder genommen und beim Verlassen freigegeben). Beide landen im catch und verlassen die Schleife mit **break**.',
        'Nach der Schleife läuft bei beiden **`amEnde.run()`** → `anzeige.entfernen(b)`, die Bestellungen verschwinden; danach ist `zubereiten` und damit der Thread zu Ende.'
      ],
      model: 'interrupt() trifft beide im Schlaf → InterruptedException → catch mit break → Schleife verlassen → amEnde.run() → Anzeige entfernt die Bestellung → run() endet. Egal ob in wait oder sleep: Beide Wege enden am selben Punkt, weil break (nicht return) benutzt wird.',
      explain: 'Volle Punkte: die Exception für beide, break statt return und amEnde am gemeinsamen Ende.' }
  ]
});
